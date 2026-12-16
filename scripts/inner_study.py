"""Give the orbitable study its own inner elevation. Preserve the original eight tracks and all filming masters."""
import argparse,json,sys
from pathlib import Path
from studio import ROOT,sha,capture,reopen,bpy
from restore import catalog,verify
from meshkit import Mesh,V,aim,lamp,attach,cos,sin,TAU
from carpentry import BAY


def inner(sc,version):
    parent=sc.objects['03 · 隔扇']
    group=parent.users_collection[0]
    assert parent.matrix_world.translation.length<.00001
    mats=bpy.data.materials
    frame,lines,panels=Mesh(),Mesh(),Mesh()
    def p(x,d,z):return V((x,-15.81+d,8.1+z))
    def timber(x,d,z,w,b,h,m='朱髹'):
        frame.block(p(x,d,z),(w,b,h),mats[m])

    def window(x,low,top,width,rows):
        if version>=17:
            low,top,width=(2.518,5.558,span-.206) if rows==12 else (6.292,7.019,span-.159)
        mid=(low+top)/2
        h=top-low
        panels.block(p(x,.106,mid),(width,.027,h),mats['窗纱'])
        for j in range(4):
            u=x+width*(j/3-.5)
            lines.block(p(u,.133,mid),(.026,.037,h),mats['绛木'])
        for i in range(rows+1):
            v=low+h*i/rows
            lines.block(p(x,.134,v),(width,.036,.024),mats['绛木'])

        if version>=17:
            # The front and back meet the same cells. Four mitres form the octagonal light.
            dx,dz=width/3,h/rows
            for j in range(3):
                for k in range(rows):
                    for u,v in ((0,0),(1,0),(0,1),(1,1)):
                        xx=x+dx*(j+u-1.5)
                        zz=low+(k+v)*dz
                        lines.rod(p(xx+(1-2*u)*.23*dx,.132,zz),
                                  p(xx,.132,zz+(1-2*v)*.23*dz),.012,mats['wood'],5)
            for sign in (-1,1):
                timber(x+sign*width/2,.144,mid,.035,.049,h,'wood')
    # Back of the intact outer board is at .093. Its step ends at .198.
    span=(BAY-.44)/6
    for s in [-1,1]:timber(s*(BAY/2-.10),.137,3.935,.199,.099,7.273,'wood')
    timber(0,.138,.366,BAY-.28,.104,.233)
    for i in range(6):
        x=span*(i-2.5)
        for s in [-1,1]:
            timber(x+s*(span/2-.052),.133,3.222,.086,.087,5.535)
            timber(x+s*(span/2-.052),.136,6.645,.086,.093,.85)
        for z,t in [(.56,.17),(1.71,.119),(1.976,.12),(2.462,.103),(5.617,.131),(5.922,.141)]:
            timber(x,.135,z,span-.156,.075,t)
        for a,b in [(.64,1.66),(1.759,1.924),(2.031,2.42),(5.674,5.87)]:
            panels.block(p(x,.112,(a+b)*.5),(span-.164,.052,b-a),mats['door'])
            if version>=18 and b-a>.25:
                width=span-.226
                for sign in [-1,1]:
                    timber(x+sign*width/2,.149,(a+b)/2,.036,.032,b-a-.077,'丹砂')
                    timber(x,.149,(a+b)/2+sign*((b-a)/2-.042),width+.032,.032,.038,'丹砂')
                panels.block(p(x,.137,(a+b)*.5),(width-.057,.021,b-a-.132),mats['wood'])
                for sign in [-1,1]:
                    lines.block(p(x+sign*(width/2-.039),.15,(a+b)/2),(.014,.009,b-a-.159),mats['泥金'])
                    lines.block(p(x,.15,(a+b)/2+sign*((b-a)/2-.08)),(width-.064,.009,.014),mats['泥金'])
        if version>=18:
            for sign in [-1,1]:
                timber(x+sign*(span/2-.075),.176,3.225,.019,.016,5.47,'丹砂')
        window(x,2.511,5.556,span-.18,12)
        window(x,6.27,7.063,span-.18,3)
    timber(0,.143,6.122,BAY-.31,.102,.331,'wood')
    timber(0,.134,7.353,BAY,.088,.625,'绛木')
    if version>=18:
        for z,b,mat in [(7.1,.119,'石绿'),(7.208,.088,'石青'),(7.264,.018,'泥金'),(6.275,.04,'绛木')]:
            timber(0,.175,z,BAY-.016,.042,b,mat)
    hardware=Mesh()
    if version>=19:
        # The keepers sit on the central leaves. The bolt crosses the meeting stile.
        for sign in [-1,1]:
            x=sign*.27
            hardware.block(p(x,.155,2.216),(.277,.022,.201),mats['bronze'])
            hardware.block(p(x,.17,2.216),(.234,.024,.158),mats['gold'])
            for i in [-1,1]:
                for j in [-1,1]:
                    pt=p(x+i*.091,.18,2.216+j*.052)
                    hardware.rod(pt,pt+V((0,.013,0)),.012,mats['鎏金'],8)
            for z in [.917,2.693,5.397]:
                for x0 in [span-.043,2*span-.043,3*span-.043]:
                    x1=sign*x0
                    hardware.block(p(x1,.18,z),(.149,.015,.084),mats['bronze'])
                    hardware.rod(p(x1,.184,z-.057),p(x1,.184,z+.057),.013,mats['gold'],8)
                    for j in [-1,1]:
                        hardware.ball(p(x1+j*.054,.189,z),(.01,.008,.01),mats['鎏金'])
        for x in [-.257,.192,.343]:
            hardware.block(p(x,.19,2.22),(.041,.048,.134),mats['bronze'])
            hardware.block(p(x,.214,2.22),(.022,.005,.096),mats['gold'])
        hardware.block(p(.104,.19,2.22),(1.098,.025,.047),mats['gold'])
        hardware.rod(p(.497,.198,2.22),p(.497,.198,2.29),.019,mats['bronze'],10)
        hardware.ball(p(.497,.198,2.299),(.029,.028,.029),mats['鎏金'])
        for x in [-.302,.302]:
            y=.186
            hardware.rod(p(x,.168,1.865),p(x,y,1.865),.047,mats['gold'],12)
            loop=[p(x+.064*cos(j*TAU/24),y,1.811+.064*sin(j*TAU/24)) for j in range(25)]
            hardware.tube(loop,.011,mats['鎏金'],7)
    if version>=20:
        # Inside the lintel a small cloud-shaped fillet, with a plain rail along each side.
        timber(0,.187,7.441,BAY-.177,.041,.345,'石青')
        timber(0,.209,7.441,BAY-.222,.014,.246,'green')
        for sign in [-1,1]:
            lines.block(p(0,.219,7.441+sign*.137),(BAY-.257,.016,.018),mats['泥金'])
            lines.block(p(sign*1.74,.219,7.441),(2.075,.013,.018),mats['泥金'])
            for start in [.16,2.34]:
                curve=[(.00,.00),(.11,.04),(.17,.098),(.25,.104),(.315,.055),
                       (.36,.06),(.425,.01),(.46,.005),(.50,.00)]
                lines.tube([p(sign*(start+xx),.224,7.44+zz) for xx,zz in curve],.012,mats['泥金'],5)
                lines.tube([p(sign*(start+xx),.224,7.44-zz*.78) for xx,zz in curve],.010,mats['泥金'],5)
        medallion=[]
        for j in range(49):
            theta=j*TAU/48
            r=.103+.018*cos(6*theta)
            medallion.append(p(r*cos(theta),.225,7.443+r*sin(theta)))
        lines.tube(medallion,.016,mats['泥金'],6)
        hardware.rod(p(0,.217,7.44),p(0,.243,7.44),.044,mats['鎏金'],14)
        for z in [5.994,6.244]:lines.block(p(0,.195,z),(BAY-.35,.019,.022),mats['绛木'])
        for xx in [-1.523,-.508,.508,1.523]:
            hardware.rod(p(xx,.192,6.12),p(xx,.255,6.12),.093,mats['绛木'],8)
            hardware.rod(p(xx,.255,6.12),p(xx,.273,6.12),.071,mats['gold'],8)
            hardware.rod(p(xx,.273,6.12),p(xx,.29,6.12),.046,mats['石青'],8)
    added=[]
    for obj in [frame.finish('内檐 · 边梃与抹头',group,.004),
                lines.finish('内檐 · 棂心',group),panels.finish('内檐 · 裙板与绢窗',group),
                hardware.finish('内檐 · 门闩与合页',group,.0014)]:
        if obj is None:continue
        obj.parent=parent
        added.append(obj.name)
    bpy.context.view_layer.update()
    return added


def run(version,out,save=False,front=False):
    source=ROOT/'checkpoints/Mingjian.blend'
    info,=catalog()['Mingjian']
    verify(source,info)
    out=out.resolve()
    out.mkdir(exist_ok=False,parents=True)
    sc=reopen(source)
    sc.frame_set(7)
    added=inner(sc,version) if version else []
    note=dict(sha256=sha(source),source=source.stem,version=version,added=added,
              blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),args=sys.argv[1:])
    if save:
        if version!=20:raise ValueError('Only publish the finished elevation')
        from bay_study import trace
        sc.name='雪落京华 · 承霁明间内外'
        sc.render.filepath='//MingjianInner.png'
        path=out/'MingjianInner.blend'
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
        sc=reopen(path)
        assert (sc.frame_start,sc.frame_end,sc.render.fps)==(1,48,24)
        assert sum(ob.type=='EMPTY' for ob in sc.objects)==8 and len(added)==4
        assert all(sc.objects[name].parent==sc.objects['03 · 隔扇'] for name in added)
        assert not bpy.utils.blend_paths(absolute=True,packed=False,local=True)
        note.update(input_sha256=sha(source),sha256=sha(path),bytes=path.stat().st_size,
                    reopened=True,external_files=0,camera_track=trace(sc),scene=sc.name)
        sc.frame_set(7)
    if front:
        sc.render.resolution_percentage=100
        sc.render.resolution_x,sc.render.resolution_y=496,720
        sc.cycles.samples=9
        sc.cycles.max_bounces=3
        with (out/'front.jsonl').open('x') as f:
            for k in (7,42):
                sc.frame_set(k)
                capture(sc,out,'front-%02d'%k,f)
            sc.frame_set(7)
    parent=sc.objects['03 · 隔扇']
    for obj in sc.objects:
        if obj.type=='MESH':obj.hide_render=obj.parent!=parent
    target=(0,-15.79,11.956)
    lamp(parent.users_collection[0],'回看内檐',(-6,-8,17),(1,.873,.733),1850,5.4,target)
    sc.camera=attach('内侧检视',bpy.data.cameras.new('内侧检视'),parent.users_collection[0])
    sc.camera.data.type='ORTHO'
    sc.camera.location=(7.2,7.9,15.88)
    aim(sc.camera,target)
    sc.camera.data.ortho_scale=8.52
    sc.render.resolution_percentage=100
    sc.render.resolution_x,sc.render.resolution_y=484,568
    sc.cycles.samples=9
    sc.cycles.max_bounces=3
    bpy.context.view_layer.update()
    note.update(key='back',ortho_scale=sc.camera.data.ortho_scale)
    (out/'run.json').write_text(json.dumps(note,ensure_ascii=False,indent=2)+'\n')
    with (out/'frames.jsonl').open('x') as f:capture(sc,out,'back',f)


if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('version',type=int,choices=[0,16,17,18,19,20])
    ap.add_argument('out',type=Path)
    ap.add_argument('--save',action='store_true')
    ap.add_argument('--front',action='store_true')
    run(**vars(ap.parse_args()))
