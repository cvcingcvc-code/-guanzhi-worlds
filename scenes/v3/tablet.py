"""Convert a small inscription to standalone solids. No runtime font dependency."""
from pathlib import Path
from meshkit import Mesh, bpy, V, X, Y, Z, pi, sin, cos, TAU, attach
from carpentry import boss
FONT='/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc'

def tablet(g,m,text='承霽殿',x=0,y=-15.78,z=21.17,scale=1):
    frame,details=Mesh(),Mesh()
    origin=V((x,y,z))
    def p(u,v,h):
        return origin+V((u,-v,h))*scale
    for L,T,H,v,mat in [(5.256,.33,2.37,0,'wine'),(5.182,.136,2.294,.158,'brass'),
                         (5.07,.161,2.155,.189,'ochre'),(4.813,.162,1.957,.231,'inlay'),
                         (4.721,.16,1.866,.26,'lapis'),(4.583,.085,1.743,.318,'shade')]:
        frame.block(p(0,v,0),V((L,T,H))*scale,m[mat])
    for s in (-1,1):
        for j in range(-11,12):
            details.ball(p(j*.204,.273,s*1.029),.044*scale,m['inlay'],8,5)
        for j in range(-5,6):
            details.ball(p(s*2.47,.276,j*.206),.044*scale,m['inlay'],8,5)
        boss(details,p(s*2.462,.282,0),.134*scale,m['inlay'])
        for t in (-1,1):
            path=[(1.676,.779),(2.194,.779),(2.194,.278),(2.112,.278),(2.112,.689),(1.862,.689),
                  (1.862,.517),(2.028,.517),(2.028,.605),(1.951,.605)]
            details.tube([p(s*u,.361,t*h) for u,h in path],.022*scale,m['brass'],6)
    frame.finish(text+' · 漆匾',g,.018*scale)
    details.finish(text+' · 金回纹',g)
    font=bpy.data.fonts.load(FONT)
    for j,ch in enumerate(text):
        curve=bpy.data.curves.new('銘','FONT')
        curve.body=ch
        curve.font=font
        curve.extrude=.011
        curve.bevel_depth=.0016
        curve.bevel_resolution=2
        curve.resolution_u=5
        curve.materials.append(m['inlay'])
        model=attach('題 · '+ch,curve,g)
        bpy.context.view_layer.update()
        mesh=bpy.data.meshes.new_from_object(model.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        if len(mesh.vertices)<100:
            raise ValueError(ch)
        bpy.data.objects.remove(model,do_unlink=True)
        bpy.data.curves.remove(curve)
        ob=attach(text+' · '+ch,mesh,g)
        bpy.context.view_layer.update()
        offset=sum((V(a) for a in ob.bound_box),V())/8
        for v in mesh.vertices:
            v.co=(v.co-offset)*3.59*scale
        ob.rotation_euler.x=pi/2
        ob.location=p((1-j)*1.266,.391,0)
    bpy.data.fonts.remove(font)
