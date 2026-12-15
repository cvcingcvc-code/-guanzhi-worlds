"""Check original and new obstructions in the reverse-angle still on reopened Blender files."""
import json
from pathlib import Path
import argparse
from studio import bpy,reopen,sha
from restore import verify,catalog
from present import save
import bmesh


def inspect(path):
    sc=reopen(path.resolve())
    sc.frame_set(84)
    cam=sc.camera
    if cam.name!='J-porcelain' or cam.type!='CAMERA':raise ValueError('Unexpected camera')
    r=sc.render
    r.resolution_x=1920
    r.resolution_y=1080
    r.resolution_percentage=100
    if r.pixel_aspect_x!=r.pixel_aspect_y:raise ValueError('Non-square sensor pixel')
    a,_,c,d=cam.data.view_frame(scene=sc)
    eye=cam.matrix_world.translation
    dg=bpy.context.evaluated_depsgraph_get()

    def hit(x,y):
        ray=cam.matrix_world.to_quaternion()@(d+(a-d)*((x+.5)/1920)+(c-d)*((y+.5)/1080))
        ray.normalize()
        pt=eye
        for _ in range(24):
            valid,p,_,f,o,_=sc.ray_cast(dg,pt,ray)
            if not valid:return None
            if o.hide_render or o.get('weather') or o.get('air_effect') or not o.visible_camera:
                pt=p+.0005*ray
                continue
            mat=o.data.materials[o.data.polygons[f].material_index].name if 0<=f<len(o.data.polygons) else None
            return dict(object=o.name,face=f,material=mat,distance_m=round((p-eye).length,5))
        raise ValueError('Too many transparent layers')

    samples={f'{x},{y}':hit(x,y) for x,y in [(177,2),(177,8),(180,13),(142,148),(260,179),
        (124,116),(206,159),(320,351),(457,551),(420,545),(409,574),(243,608),(319,44)]}
    solids={}
    for ob in sc.objects:
        if not ob.name.endswith((' · 翘檐望板',' · 滴水封檐板')):continue
        bm=bmesh.new()
        try:
            bm.from_mesh(ob.data)
            if not all(e.is_manifold and e.is_contiguous for e in bm.edges):
                raise ValueError('Open or inconsistently wound '+ob.name)
            volume=bm.calc_volume(signed=True)
            if volume<=0:raise ValueError('Non-positive volume '+ob.name)
            solids[ob.name]=dict(faces=len(bm.faces),signed_volume_m3=round(volume,7))
        finally:bm.free()
    return dict(scene=sc.name,sha256=sha(path),pose=dict(frame=84,lens=cam.data.lens,eye=list(eye),
           rotation=list(cam.rotation_euler),sensor=cam.data.sensor_width,shift=[cam.data.shift_x,cam.data.shift_y]),
           rays=samples,closed_assemblies=solids)


def review(src,out):
    old=Path('checkpoints/J132H.blend')
    verify(old,catalog()['J132H'][0])
    if src.parent.name=='checkpoints':verify(src,catalog()['J139P'][0])
    a,b=inspect(old),inspect(src)
    if a['pose']!=b['pose'] or len(b['closed_assemblies'])!=4:
        raise ValueError('Unexpected source')
    for key in ['177,2','177,8']:
        if (a['rays'][key]['object']!='东6 · 清水脊与飞椽' or
                b['rays'][key]['object']!='东6 · 粉墙与封火山墙'):
            raise ValueError('Check exposed ridge')
    for key,plot in [('142,148',8),('243,608',7),('260,179',8),('457,551',7)]:
        front=key in ('142,148','243,608')
        expected=f'东{plot} · 南望 · 滴水封檐板' if front else '东6 · 粉墙与封火山墙'
        if a['rays'][key]['object']!=f'东{plot} · 屋瓦与长脊' or b['rays'][key]['object']!=expected:
            raise ValueError('Eave edge moved at '+key)
    for key,old_hit in a['rays'].items():
        print(key,old_hit and old_hit['object'],'->',b['rays'][key] and b['rays'][key]['object'])
    save(out,dict(before=a,after=b,origin='1920x1080, pixel centres from upper left. First opaque mesh.',
                  note='Volume checks only test closure and winding. They do not rule out intersections.'))


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('src',type=Path)
    cli.add_argument('out',type=Path)
    args=cli.parse_args()
    review(args.src,args.out)
