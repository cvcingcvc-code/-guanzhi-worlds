"""Identify the surface in the centre of a logged pinhole pixel. Lens blur and post are excluded."""
import argparse,json
from pathlib import Path
from studio import bpy,sha,reopen
from meshkit import V


def trace(asset,folder,pixels,frame,through_steam=False):
    manifest=json.loads((folder/'run.json').read_text())
    if sha(asset) not in (manifest.get('input_sha256'),manifest.get('sha256')):
        raise ValueError('Use a matching production asset')
    rows=[json.loads(s) for s in (folder/'frames.jsonl').read_text().splitlines()]
    image,=[r for r in rows if r['frame']==frame]
    if sha(folder/image['image'])!=image['sha256']:raise ValueError('Mismatched image receipt')
    sc=reopen(asset.resolve())
    sc.frame_set(frame)
    if through_steam:
        vapour=sc.objects['一盏新茶 · 白气']
        if not (sc.camera.name=='J-after' and vapour.get('air_effect') and
                vapour.active_material.name=='白气 · 水汽' and vapour.display_type=='WIRE'):
            raise ValueError('Expected the volumetric steam container in the tea camera')
        vapour.hide_set(True)
    result=cast(sc,image,sha(asset),pixels)
    if through_steam:
        result.update(omitted=[vapour.name],note='Ray tests skip the transparent steam boundary. Rendered frames retain scattering.')
    return result


def cast(sc,image,signature,pixels):
    frame=sc.frame_current
    if frame!=image['frame']:raise ValueError('Changed frame')
    w,h=image['size']
    sc.render.resolution_x,sc.render.resolution_y=w,h
    sc.render.resolution_percentage=100
    bpy.context.view_layer.update()
    camera=sc.camera
    if camera.name!=image['camera'] or list(camera.rotation_euler)!=image['rotation'] or list(camera.location)!=image['eye']:
        raise ValueError('Changed pose')
    if camera.data.type!='PERSP' or camera.data.lens!=image['lens']:raise ValueError('Need matched perspective')
    corners=camera.data.view_frame(scene=sc)
    xmin,ymin,zmin=map(min,zip(*corners))
    xmax,ymax,zmax=map(max,zip(*corners))
    origin=camera.matrix_world.translation
    dg=bpy.context.evaluated_depsgraph_get()
    readings=[]
    for x,y in pixels:
        if not (0<=x<w and 0<=y<h):raise ValueError('Out of range')
        d=V((xmin+(x+.5)/w*(xmax-xmin),ymax-(y+.5)/h*(ymax-ymin),zmin))
        direction=(camera.matrix_world.to_3x3()@d).normalized()
        hit,where,normal,index,ob,basis=sc.ray_cast(dg,origin,direction,distance=camera.data.clip_end)
        info=dict(xy=[x,y],hit=hit)
        if hit:
            info.update(position=list(where),distance=(where-origin).length,
                        normal=list(normal),object=ob.name,index=index,
                        hidden_render=ob.hide_render)
            if ob.type=='MESH' and 0<=index<len(ob.data.polygons):
                slot=ob.data.polygons[index].material_index
                if slot<len(ob.material_slots) and ob.material_slots[slot].material:
                    info['material']=ob.material_slots[slot].material.name
        print(x,y,info.get('object','sky'),info.get('material',''),round(info.get('distance',0),2))
        readings.append(info)
    result=dict(scene=sc.name,asset=signature,image=image['sha256'],frame=frame,size=[w,h],
                method='perspective centre rays, viewport dependency graph, no DOF or compositor',points=readings)
    return result


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('asset',type=Path)
    p.add_argument('folder',type=Path)
    p.add_argument('out',type=Path)
    p.add_argument('frame',type=int)
    p.add_argument('--through-steam',action='store_true',help='Ignore the tea vapour bounding box when locating solids')
    p.add_argument('--repick',type=Path,help='Ray-cast the pixel coordinates recorded for an earlier render')
    p.add_argument('--matched-source',type=Path,help='For a new asset, validate the complete prior camera against these prior source records')
    p.add_argument('points',nargs='*',help='x,y in final image from upper left')
    a=p.parse_args()
    if bool(a.repick)==bool(a.points):p.error('Provide coordinates or --repick')
    if a.matched_source and not a.repick:p.error('--matched-source requires --repick')
    if a.repick:
        ref=json.loads(a.repick.read_text())
        if ref['frame']!=a.frame:raise ValueError('Use the same reference frame')
        if a.matched_source:
            def pose(folder):
                meta=json.loads((folder/'run.json').read_text())
                row,=[r for r in map(json.loads,(folder/'frames.jsonl').read_text().splitlines()) if r['frame']==a.frame]
                return meta,row
            hdr,previous=pose(a.matched_source)
            if (ref['asset'],ref['scene'],ref['image'],ref['size'])!=(hdr['input_sha256'],hdr['scene'],previous['sha256'],previous['size']):
                raise ValueError('Different reference project or source image')
            _,current=pose(a.folder)
            for key in ('camera','eye','rotation','lens','shift','size'):
                if previous[key]!=current[key]:raise ValueError('Changed camera '+key)
        pixels=[p['xy'] for p in ref['points']]
    else:pixels=[map(int,t.split(',')) for t in a.points]
    result=trace(a.asset,a.folder,pixels,a.frame,a.through_steam or bool(a.repick and ref.get('omitted')))
    if a.repick and not a.matched_source and any(result[k]!=ref[k] for k in ['scene','size','asset']):
        raise ValueError('Use the same original project, scene and pixel dimensions')
    with a.out.open('x') as fp:print(json.dumps(result,indent=2,ensure_ascii=False),file=fp)
