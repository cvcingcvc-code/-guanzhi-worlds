"""Create a wider stopped-down texture for surfaces occluded by foreground objects.

Only camera visibility changes. Secondary rays still see the hero and its cast shadows.
"""
import argparse,json,sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'scripts'))
from studio import bpy,capture,reopen,sha
from restore import verify,catalog
from batches import bucket

HIDE={
    'J133':['boat','willow','lantern','wares','arcade','coping'],
    'J134':['boat','willow','lantern','wares'],
    'J91':['boat','willow','lantern','wares','arcade'],
    'J92':['boat','willow','lantern','wares'],
    'J56':['boat','willow','lantern','wares','arcade'],
    'J70':['boat','willow','lantern','wares'],
    'J82':['boat','willow','lantern','wares'],
    'J72':['tea','wares','willow'],
    'J80':['tea','wares','willow'],
    'J83':['tea','wares','willow'],
    'S85':['geese','winter'],
    'S55':['winter','lantern'],
    'S82':['lantern','ice']
}


def main(name,out,scale,width,samples,layer,open_arch,open_censer,open_rail,restore_coping,gallery_edge,lintel):
    path=ROOT/'checkpoints'/(name+'.blend')
    src,=catalog()[name]
    verify(path,src)
    sc=reopen(path)
    sc.frame_set(84)
    cam=sc.camera
    lens=cam.data.lens
    # Break lens animation on the temporary copy, never on the archived project.
    cam.data=cam.data.copy()
    cam.data.animation_data_clear()
    cam.data.lens=lens*scale
    # The cup is under a metre from the camera. Keep the distant bridge out of focus
    # in both projections by preserving the entrance pupil's physical diameter.
    if name=='J83' and layer=='behind':
        assert cam.data.dof.use_dof
        cam.data.dof.aperture_fstop*=scale
    else:cam.data.dof.use_dof=False
    if layer=='ground' and name!='S85':raise ValueError('Only the axis contains the animated flock')
    omitted=['*'] if layer=='sky' else HIDE[name] if layer=='behind' else ['geese'] if layer=='ground' else []
    if restore_coping:
        if name!='J133' or open_arch or layer!='behind':raise ValueError('Use the J133 bridge layer')
        omitted=[n for n in omitted if n!='coping']
    if open_arch:
        if name not in ('J82','J91','J92','J133','J134') or layer!='behind':raise ValueError('Requires the behind layer of the bridge view')
        omitted=omitted+['bridge']
    if open_censer:
        if name!='S82' or layer!='behind':raise ValueError('Use the clean layer of S82')
        omitted=omitted+['censer']
    if open_rail:
        if not open_censer:raise ValueError('Compare against the paving pass')
        omitted=omitted+['balustrade']
    crop=None
    if lintel and not gallery_edge:raise ValueError('Need an oblique view')
    if gallery_edge:
        from mathutils import Vector
        if name!='J133' or layer!='full' or scale!=1. or width!=1216:raise ValueError('Use the complete east gallery at 1216')
        pose={'left':(-1,.62,.45),'right':(1,-.81,-.86)}[gallery_edge]
        travel=(.5162,.1826,.59584)
        offset=Vector([a*b for a,b in zip(pose,travel)])
        m=cam.matrix_world.copy()
        target=m@Vector((0.,0.,-cam.data.dof.focus_distance))
        eye=m@offset
        cam.animation_data_clear()
        cam.constraints.clear()
        cam.parent=None
        cam.location=eye
        cam.rotation_mode='XYZ'
        cam.rotation_euler=(target-eye).to_track_quat('-Z','Y').to_euler()
        crop=(960,0,256,304) if lintel else (960,304,256,380)
    changed=[]
    for ob in sc.objects:
        if ob.get('air_effect') or ob.get('weather'):
            ob.hide_render=True
        elif layer=='sky' and ob.type not in ('CAMERA','EMPTY','LIGHT'):
            # A separate environment at infinity. Hide all solids, including distant hills,
            # which are still drawn using real geometry and the ordinary light maps.
            if not ob.hide_render:
                ob.hide_render=True
                changed.append(ob.name)
        elif ob.type=='MESH' and ob.users_collection:
            label=bucket(name,dict(name=ob.name,group=ob.users_collection[0].name))
            if label in omitted and ob.visible_camera:
                ob.visible_camera=False
                changed.append(ob.name)
    if omitted and not changed:raise ValueError('No occluders matched')
    if 'aux_scene' in sc:
        aux=bpy.data.scenes[sc['aux_scene']]
        for ob in aux.objects:
            if ob.get('weather'):ob.hide_render=True
        aux.render.resolution_percentage=100
        aux.render.resolution_x=width
        aux.render.resolution_y=width*9//16
        aux.render.use_motion_blur=False
        del sc['aux_scene']
    sc.render.threads_mode='FIXED'
    sc.render.threads=4
    sc.cycles.device='CPU'
    sc.cycles.samples=samples
    sc.cycles.max_bounces=3
    sc.render.resolution_percentage=100
    sc.render.resolution_x=width
    sc.render.resolution_y=width*9//16
    sc.render.use_motion_blur=False
    bpy.context.view_layer.update()
    if abs(cam.data.lens-lens*scale)>1.e-4 or sc.camera!=cam:raise ValueError('Lost lens')
    out.mkdir(exist_ok=False,parents=True)
    record=dict(scene=sc.name,input_sha256=sha(path),blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),
                source=name,argv=sys.argv[1:],source_mm=lens,scale=scale,mode=layer,hidden=omitted,objects=changed,
                particles=False,dof=cam.data.dof.use_dof,blur=False,post=sc.render.use_compositing,
                focus_m=cam.data.dof.focus_distance,aperture=cam.data.dof.aperture_fstop)
    if crop:
        x,y,w,h=crop
        r=sc.render
        r.use_border=r.use_crop_to_border=True
        r.border_min_x=x/width
        r.border_max_x=(x+w)/width
        r.border_min_y=1.-(y+h)/r.resolution_y
        r.border_max_y=1.-y/r.resolution_y
        record.update(crop_xywh=crop,film_size=[width,r.resolution_y],origin='top left',
                      pose=pose,travel=travel,eye=list(eye),target=list(target))
    (out/'run.json').write_text(json.dumps(record,indent=2,ensure_ascii=False)+'\n')
    with (out/'frames.jsonl').open('x') as fp:capture(sc,out,'radiance',fp,crop=crop)
    logged=json.loads((out/'frames.jsonl').read_text())
    if abs(logged['lens']-lens*scale)>.0001:raise ValueError('Animated projection changed')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('name',choices=HIDE)
    parser.add_argument('out',type=Path)
    parser.add_argument('--scale',default=.8,type=float)
    parser.add_argument('--width',default=1024,type=int)
    parser.add_argument('--samples',default=12,type=int)
    parser.add_argument('--layer',choices=['full','behind','ground','sky'],default='behind')
    parser.add_argument('--restore-coping',action='store_true',help='Keep the stone coping in the bridge pass')
    parser.add_argument('--open-arch',action='store_true',help='Also recover the quay behind the near stone arch')
    parser.add_argument('--open-censer',action='store_true',help='Look through the braziers to the snowy paving')
    parser.add_argument('--open-rail',action='store_true',help='Also expose the stone steps behind the balustrade')
    parser.add_argument('--gallery-edge',choices=['left','right'],help='Render an oblique reference tile for the east gallery')
    parser.add_argument('--lintel',action='store_true',help='Render the upper tile at the same oblique pose')
    args=parser.parse_args()
    if args.width%16 or not .6<=args.scale<=1.:parser.error('Require a 16:9 width and .6 to 1 focal scale')
    main(**vars(args))
