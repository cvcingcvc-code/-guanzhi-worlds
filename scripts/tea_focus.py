"""Check the reopened lens against the moving bow, the lid and the actual steam node inputs."""
from pathlib import Path
import json,sys,argparse
from studio import bpy,ROOT,sha,reopen
from restore import catalog,verify
from mathutils import Vector as V
from bpy_extras.object_utils import world_to_camera_view
sys.path.insert(0,str(ROOT/'scenes'))
from jiangnan.teaglide import ease
from arch_light import sweep


def check(project,out):
    meta,=catalog()[project.stem]
    verify(project,meta)
    sc=reopen(project.resolve())
    c=sc.camera
    settings=json.loads(sc['settings'])
    tea=settings['tea']
    if c.name!='J-after' or not c.data.dof.use_dof or c.data.dof.focus_object is not None:
        raise ValueError('Expected animated focus distance')
    if sc.frame_start!=1 or sc.frame_end!=168 or sc.render.fps/sc.render.fps_base!=24:
        raise ValueError('Expected 168 frames at 24 fps')
    start,end=tea.get('pull',[86,147])
    data=bpy.data.materials['白气 · 水汽'].node_tree
    shift,=[n for n in data.nodes if n.label=='对流 · 水汽']
    phase,=[n for n in data.nodes if n.label=='上行 · 相位']
    cup=V(tea['cup'])
    start_m=V(tea['pot'])
    lamp=sc.objects['船灯 · 引泊']
    axis=V((0,0,-1))
    water=sc.objects['一盏新茶 · 白气']
    records=[]
    for f in range(1,169):
        sc.frame_set(f)
        bpy.context.view_layer.update()
        def point(v):
            p=world_to_camera_view(sc,c,v)
            return [round(p.x,6),round(1.-p.y,6)]
        def distance(v):return (v-c.matrix_world.translation).dot(c.matrix_world.to_3x3()@axis)
        light=lamp.matrix_world.translation
        a,b=map(distance,(start_m,light))
        if not .1<a<b:raise ValueError((f,a,b))
        weight=ease((f-start)/(end-start))
        d=1./((1.-weight)/a+weight/b)
        m=c.data.dof.focus_distance
        if abs(m-d)>3.e-5:raise ValueError(('focus',f,m,d))
        rise=tea['convection_m_s']*(f-1)/24.
        s=shift.inputs[1].default_value
        delta=phase.inputs[1].default_value
        if (max(abs(s[2]+rise*tea['noise_z']),abs(delta+rise*tea['phase_rad_m']))>1.e-5 or
                (water.matrix_world.translation-cup).length>1.e-5):
            raise ValueError(('steam',f,list(s),delta))
        # Geometric defocus approximation, in pixels of a 1280-wide Cycles frame.
        # Assumes a circular entrance pupil, neglecting pixel filtering and the octagonal iris.
        coefficient=1280*c.data.lens**2/(1000*c.data.sensor_width*c.data.dof.aperture_fstop)
        def circle(z):return round(coefficient*abs(1./m-1./z),4)
        records.append(dict(frame=f,lid=point(start_m),lamp=point(light),tea=point(cup),
            focus_m=round(m,7),dioptres=round(1./m,6),d_lid_m=round(a,7),d_lamp_m=round(b,7),
            lid_blur_px=circle(a),lamp_blur_px=circle(b),steam_offset=[round(v,7) for v in s],steam_phase=round(delta,6)))
    aperture=sc.objects['船尾 · 对岸漫反光']
    swept=sweep(sc,aperture)
    if swept['contact_count']:raise ValueError('Check bridge clearance')
    peaks=[abs(a['dioptres']-b['dioptres']) for a,b in zip(records,records[1:])]
    soft=[r['frame'] for r in records if min(r['lid_blur_px'],r['lamp_blur_px'])>2.]
    report=dict(project=sha(project),name=project.name,columns='Normalized camera from top left. Occlusion is excluded.',
        approximation='Defocus diameter in pixels at width 1280 for a circular pupil. Does not model bokeh, pixel filters or the eight blades.',
        max_dioptres_step=max(peaks),both_over_2px=soft,pull=[start,end],frames=records,emitter=swept)
    out.parent.mkdir(parents=True,exist_ok=True)
    with out.open('x') as fp:print(json.dumps(report,ensure_ascii=False),file=fp)
    print('both over 2 px',soft,'peak dioptre step',max(peaks),'lamp sweep',swept['contact_count'])


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    for name in ['project','out']:cli.add_argument(name,type=Path)
    check(**vars(cli.parse_args()))
