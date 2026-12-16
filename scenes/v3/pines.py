"""Snowbound Chinese pines for the outer courts. Asymmetric pads of needles borne on crooked boughs."""
from random import Random
from math import pi, sin, cos
from meshkit import bpy, X, Y, Z, Mesh, V, TAU, group
from pigments import Surface
from palette import finish

def needles():
    leaves=[]
    for i,rgb in enumerate([(.011,.025,.018),(.023,.058,.046),(.037,.074,.036)]):
        mat=finish('松针 · '+str(i+1),rgb,.829)
        a=Surface(mat)
        patches=a.field(2.53,711,4,(.778,1,1.445))
        body=a.ramp(patches,[(.198,tuple(v*.496 for v in rgb)),(.771,tuple(v*1.547 for v in rgb))],-654,472)
        hairs=a.field(47.483,136,3,(1,1,.612))
        a.complete(body,hairs,patches,.763,.038,.541)
        leaves.append(mat)
    return leaves

def pine(g,leaves,seed,trim):
    rng=Random(seed)
    brown=bpy.data.materials['榆树皮']
    snow=bpy.data.materials['snow']
    wood,needle,powder=Mesh(),Mesh(),Mesh()
    fine=Random(seed+7219)
    def tuft(p,r,w):
        if trim:r*=.872
        ob=rng.choice(leaves)
        a=TAU*rng.random()
        u=V((cos(a),sin(a),rng.uniform(-.18,.23)))
        v=V((-sin(a),cos(a),rng.uniform(-.16,.12)))
        pts=[]
        for i in range(9):
            t=i*TAU/9
            pts.append((cos(t)*u+.717*sin(t)*v)*rng.uniform(.771,1.128)*r)
        rows=[]
        for cut,h in ((.007,-.32),(.883,-.185),(1.056,.046),(.717,.243),(.193,.357),(.01,.385)):
            rows.append([p+q*cut+Z*r*(h+rng.uniform(-.103,.097)) for q in pts])
        needle.strip(rows,ob,True,True)
        if trim:
            # Slender tapered tips, offset from the pad above and below.
            for i in range(45):
                t=TAU*fine.random()
                radial=cos(t)*u+.728*sin(t)*v
                tangent=radial.cross(Z).normalized()
                p0=p+radial*r*fine.uniform(.426,.879)+Z*r*fine.uniform(-.24,.182)
                p1=p0+r*(radial*fine.uniform(.186,.624)+Z*fine.uniform(-.235,.437))
                width=r*fine.uniform(.009,.043)
                first=len(needle.v)
                needle.v.extend(tuple(q) for q in [p0-width*tangent,p0+width*tangent,p1,p0+width*Z])
                needle.face((first,first+1,first+2),fine.choice(leaves))
                needle.face((first+1,first+3,first+2),ob)
        if w>rng.random():
            pad=[]
            for scale,height in ((.897,.074),(.852,.217),(.534,.412),(.002,.482)):
                pad.append([p+q*scale+Z*(r*(height+rng.uniform(-.063,.063))+.031) for q in pts])
            powder.strip(pad,snow,True,True)
        # Tufts have a ragged edge at the silhouette and a darker underside.
        for i in range(12):
            t=rng.random()*TAU
            radial=cos(t)*u+.742*sin(t)*v
            side=radial.cross(Z).normalized()
            bottom=p+r*(radial*rng.uniform(.55,.97)-Z*.118)
            top=bottom+r*(radial*rng.uniform(.36,.61)+Z*rng.uniform(-.143,.426))
            offset=len(needle.v)
            needle.v.extend(tuple(q) for q in (bottom-r*.194*side,bottom+r*.188*side,bottom+r*.325*Z,top))
            for j in range(3):
                needle.face((offset+j,offset+(j+1)%3,offset+3),ob,True)
    trunk=[V((0,0,-.124)),V((.16,.052,.741)),V((.066,.174,1.603)),V((.44,.05,2.682))]
    heading=rng.random()*TAU
    for j in range(9):
        heading+=rng.uniform(-1.47,1.878)
        trunk.append(trunk[-1]+V((.437*cos(heading),.518*sin(heading),rng.uniform(.76,1.236))))
    wood.tube(trunk,[.497,.421,.376,.328,.273,.239,.19,.164,.134,.099,.085,.068,.035],brown,12)
    for k in range(8):
        t=TAU*k/8
        out=X*cos(t)+Y*sin(t)
        wood.tube([trunk[1],out*.339+Z*.199,out*.917-Z*.02],[.162,.205,.081],brown,7)
    angle=TAU*rng.random()
    for j in range(16):
        k=min(11,3+int(j*.567))
        angle+=rng.uniform(1.381,3.182)
        ray=X*cos(angle)+Y*sin(angle)
        side=ray.cross(Z)
        reach=rng.uniform(2.23,3.883)*(1-j*.041)
        base=trunk[k]
        bend=base+ray*(reach*.38)+Z*rng.uniform(-.28,.552)
        turn=bend+ray*reach*.352+side*rng.uniform(-.33,.248)+Z*rng.uniform(-.267,.195)
        tip=turn+ray*reach*.32+Z*rng.uniform(.351,.812)
        stem=.142-j*.0056
        wood.tube([base,bend,turn,tip],[stem,stem*.725,stem*.52,stem*.16],brown,8)
        if j%3:
            powder.tube([bend.lerp(base,.36)+Z*stem,bend+Z*stem*.734,turn+Z*stem*.486],
                        [.012,stem*.681,.024],snow,6)
        alpha=rng.uniform(.55,.962)
        for v in (-1,1,0):
            origin=turn if v!=0 else tip
            p=origin+side*(v*reach*rng.uniform(.226,.443))+ray*rng.uniform(-.281,.292)+Z*rng.uniform(.008,.413)
            wood.tube([origin,p,(p+Z*.329)],[.049,.032,.018],brown,6)
            for s in range(4):
                a=s*TAU/4
                q=p+(X*cos(a)+Y*sin(a))*rng.uniform(.245,.645)+Z*rng.uniform(.209,.647)
                wood.rod(p+Z*.195,q,.016,brown,4)
                tuft(q,rng.uniform(.422,.807),alpha)
    return [part.finish(f'古松 · {seed} · {tag}',g,center=False) for tag,part in
            [('虬枝',wood),('伞冠',needle),('碎雪',powder)]]

def arrange(sc,trim=False):
    # Vary height around the existing foundation, keeping column feet at grade.
    halls={'夹庑':[(58,43,2.2,.9,1.12),(53,137,1.7,1.29,.83),(61,211,1.84,.86,1.09)],
           '角亭':[(91,44,3.6,1.178,.918),(105,162,5,.927,1.167),(71,282,5.8,1.11,.859)],
           '侧院':[(119,-58,1.6,.972,.839),(66,94,1.84,.92,1.173),(62,174,2,1.14,.925),
                  (142,35,2.7,1.057,1.086),(147,252,1.93,.813,1.134)],
           '东西别殿':[(125,-108,2.5,.961,1.116),(137,-9,1.6,1.052,.892),
                  (130,85,4.34,.853,1.074),(142,189,3.5,.84,.947)],
           '后殿':[(0,393,7,1.17,1.17)],'轴殿':[(0,225,4.5,1.1,1.1)]}
    for o in sc.objects:
        prefix=o.name.split(' · ')[0]
        if prefix not in halls or o.type!='MESH':continue
        x,y,z=o.location
        _,_,grade,left,right=min(halls[prefix],key=lambda t:(abs(x)-t[0])**2+(y-t[1])**2)
        scale=right if x>=0 else left
        o.scale.z*=scale
        o.location.z=grade+(z-grade)*scale
    g=group('29 · 松风')
    pigment=needles()
    templates=[pine(g,pigment,seed,trim) for seed in (961,248,665)]
    rng=Random(448)
    spots=[(-45.871,-171.42,1.287),(47.65,-181.97,.923),(51.121,-177.657,.762),
           (39.74,-106.671,1.337),(-58.26,-96.565,1.464),(-47.453,-118.916,.77),
           (54.24,-48.687,.897),(-57.73,-46.5,1.403)]
    for x,y,variance,scale in [(41,28,8,1.498),(24,48,8,1.249),(-35,52,7,1.113),(-26,69,5,1.762),
          (33,95,17,1.734),(-103,12,15,1.671),(29,126,16,1.977),(-29,143,19,1.743),
          (118,31,14,1.433),(-83,62,6,1.128),(-67,16,7,1.449),(-103,-97,13,1.344),
          (103,-69,14,1.764),(-43,191,8,1.796),(40,210,9,1.539),(96,215,18,1.978),
          (55,317,14,1.847),(-59,319,9,2.15),(-111,178,9,1.92)]:
        for j in range(rng.randint(2,5)):
            spots.append((x+rng.uniform(-3.528,4.751),y+rng.uniform(-variance*.5,variance*.5),
                          scale*rng.uniform(.753,1.226)))
    if trim:
        spots[0]=(-38.837,-180.42,.817)
        spots[1]=(48.661,-168.987,1.073)
        spots[2]=(51.977,-173.489,.705)
        spots[3]=(43.351,-119.37,1.363)
        spots[4]=(-57.594,-96.47,1.082)
        spots[5]=(-36.438,-129.068,.73)
        spots[7]=(-57.243,-51.638,1.075)
        roofs=[]
        bpy.context.view_layer.update()
        for ob in sc.objects:
            if '屋坡' in ob.name and not ob.hide_render:
                pts=[ob.matrix_world@V(v) for v in ob.bound_box]
                roofs.append((min(q.x for q in pts),max(q.x for q in pts),
                              min(q.y for q in pts),max(q.y for q in pts)))
        def free(x,y,h):
            if any(abs(y-ay)<2.66 for ay in (-156,-204,55,151,270,355,493)):return False
            reach=min(4.81,2.768*h)
            if abs(x)<37 and y>18:return False
            return not any(l-reach<x<r+reach and bottom-reach<y<top+reach for l,r,bottom,top in roofs)
        spots=[(x,y,h) for x,y,h in spots if free(x,y,h)]
        # Fill garden pockets beyond the old palace axis, leaving the silhouette clear.
        for p in ((-39.76,79.1,1.49),(44.15,119.51,1.628),(-76.73,127.571,1.716),
                  (47.917,66.19,1.827),(-69.291,23.338,1.139),(-52.34,65.9,1.315)):
            if free(*p):spots.append(p)
        sc['pine_count']=len(spots)
    for j,(x,y,h) in enumerate(spots):
        rot=rng.random()*TAU
        for part in templates[j%len(templates)]:
            ob=part if j<3 else part.copy()
            if j>=3:g.objects.link(ob)
            ob.location=(x,y,-.041)
            ob.scale=(h,h,h)
            ob.rotation_euler.z=rot
    for m in bpy.data.materials:
        if m.name.startswith('山影 '):
            # Pale snow patches separate the relief behind the last row of roofs.
            bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
            bs.inputs['Emission Color'].default_value=(.117,.164,.241,1)
            bs.inputs['Emission Strength'].default_value=.271
