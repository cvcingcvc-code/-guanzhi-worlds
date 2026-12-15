"""A keyed, cloud-shaped fired cap on the projecting southeast hip."""
from math import sin,cos,pi
from meshkit import Mesh,V,Z,group,TAU,bpy
from roof import Pitch
from procession import curve


def install(ridge,m,detail=False):
    import bmesh
    p=Pitch()
    t=-.224
    o=p.pt(p.w-t,t,.268+.444*(1-t/2.7)**2)
    # Remove only the old short terminal, little rosette and two horns. The four
    # long glazed courses pass through the socket even at the original endpoint.
    bm=bmesh.new()
    bm.from_mesh(ridge.data)
    candidates={v for v in bm.verts if (ridge.matrix_world@v.co-o).length<.64}
    isolated=[]
    while candidates:
        seed=candidates.pop()
        todo=[seed]
        group_set={seed}
        beyond=False
        while todo:
            v=todo.pop()
            for e in v.link_edges:
                b=e.other_vert(v)
                if b in group_set:continue
                if b not in candidates:
                    beyond=True
                    continue
                candidates.remove(b)
                group_set.add(b)
                todo.append(b)
        if not beyond:isolated.extend(group_set)
    if len(isolated)!=24+8*5+20+2*24:
        raise ValueError(('Expected only the four legacy rim features',len(isolated)))
    bmesh.ops.delete(bm,geom=isolated,context='VERTS')
    bm.to_mesh(ridge.data)
    bm.free()
    ridge.data.update()
    g=group('48 · 戗脊 · 回云封头')
    forward=V((1,-1,0)).normalized()
    x=(forward+Z*.47).normalized()
    y=Z.cross(forward)
    up=x.cross(y)
    def at(a,b,c):return o+x*a+y*b+up*c
    body,lace=Mesh(),Mesh()
    def bulb(rows,key):
        first=len(body.v)
        body.strip([[at(v,r*cos(j*TAU/48),h+b*sin(j*TAU/48)) for j in range(48)]
                    for v,h,r,b in curve(rows,3)],m[key],True,True)
        body.face(tuple(reversed(range(first,first+48))),m[key])
        last=len(body.v)
        body.face(tuple(range(last-48,last)),m[key])
    def bead(points,key='topaz',n=12):
        pts=curve(points,5)
        if detail:
            pts=[(a,b,min(c,.29)+max(0,c-.29)*.707,d*(.76 if c>.30 else 1))
                 for a,b,c,d in pts]
        lace.tube([at(a,b,c) for a,b,c,d in pts],[max(.0009,d) for a,b,c,d in pts],m[key],n)
    bulb([(-.177,-.027,.221,.286),(-.131,-.021,.32,.405),(-.074,-.018,.352,.437),
          (.033,-.012,.358,.439),(.136,-.023,.34,.411),(.217,-.058,.304,.338),
          (.252,-.097,.24,.256),(.266,-.11,.073,.098)],'ochre')
    for slope,key,d in [(-.082,'topaz',.019),(.086,'honey',.015)]:
        pts=[at(slope,.352*cos(TAU*j/73),-.021+.437*sin(TAU*j/73)) for j in range(74)]
        lace.tube(pts,d,m[key],12)
    # A raised scroll grows out of the cap. It returns into the body at the base.
    for side in [-1,1]:
        bead([(-.081,.166*side,.247,.055),(.082,.159*side,.258,.103),
              (.209,.126*side,.344,.078),(.241,.105*side,.47,.052),
              (.196,.082*side,.557,.032),(.139,.066*side,.568,.019),
              (.109,.064*side,.525,.003)],'honey',18)
        bead([(-.093,.212*side,.291,.011),(.061,.242*side,.273,.025),
              (.188,.191*side,.353,.017),(.236,.149*side,.459,.009),
              (.208,.12*side,.54,.004)])
        bead([(.118,.17*side,.287,.024),(.269,.169*side,.321,.062),
              (.331,.12*side,.38,.021),(.336,.092*side,.439,.002)],'topaz',15)
        # Coiled lobes follow the side of the ceramic vessel, facing the camera.
        for z0,pull in ((-.102,1),(.108,-1)):
            controls=[]
            for i in range(16):
                phase=-.49+i*.408
                r=.115-.0054*i
                a=(.006 if detail else .073)+pull*r*cos(phase)*(.52 if detail else 1.)
                zz=z0+r*sin(phase)
                wall=((.358 if detail else .35)-.22*max(0.,a-.075))*max(0.,1-((zz+.02)/.437)**2)**.5
                controls.append((a,side*wall,zz,.004+(.007 if detail else .013)*sin(i/15*pi)))
            bead(controls,'topaz',10)
        bead([(.111,.258*side,.204,.011),(.192,.273*side,.092,.021),
              (.204,.31*side,-.041,.019),(.174,.28*side,-.221,.02),(.065,.227*side,-.354,.005)],'honey')
    for j in range(10):
        a=j*TAU/10
        bead([(.254,.033*cos(a),-.1+.041*sin(a),.014),
              (.276,.121*cos(a),-.1+.127*sin(a),.036),
              (.258,.184*cos(a),-.1+.196*sin(a),.017),
              (.243,.225*cos(a),-.1+.218*sin(a),.002)],'topaz')
    lace.ball(at(.265,0,-.1),.049,m['honey'],24,14)
    ob=body.finish('压座 · 闭口筒',g)
    ob['replaced_vertices']=len(isolated)
    edge=lace.finish('压座 · 卷云与翻瓣',g)
    if detail:
        from rime import cover
        bpy.context.view_layer.update()
        cover(ob,g,1.13,[edge])
