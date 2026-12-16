"""Linxiao Gate. Reveals and voussoirs follow the S05 tunnel axes."""
from meshkit import V, Mesh, Z, Y, X, pi, cos, sin, bpy, group
from random import Random
from terrace import Screen
from carpentry import BAY, bay, ties
from joinery import doors, studs
from tablet import tablet
from palette import finish

def pieces(g,fn,loc,scale):
    before=set(g.objects)
    fn()
    objs=sorted(set(g.objects)-before,key=lambda o:o.name)
    for obj in objs:
        start=obj.location.copy()
        obj.scale=scale
        for j,p in enumerate(loc):
            copy=obj if j==0 else obj.copy()
            if j>0: g.objects.link(copy)
            copy.location=V(p)+V(scale)*start

def gate(g,m,x,r,h):
    stone,timber,metal=Mesh(),Mesh(),Mesh()
    rng=Random(3829+int(x))
    def block(u,v,z,w,d,H,mat):
        stone.block((u+x,-166.5-v,z),(w,d,H),m[mat])
    def voussoir(a,b,r0,r1,y,d,key):
        base=len(stone.v)
        for v in [y,y+d]:
            for c,w in [(a,r0),(b,r0),(b,r1),(a,r1)]:
                stone.v.append((x-w*cos(c),-166.5-v,h+w*sin(c)))
        for face in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
            stone.face(tuple(base+k for k in face),m[key])
    for s in (-1,1):
        for j in range(9):
            block(s*(r+.037),-.35,h*(j+.5)/9,.602,1.57,h/9-.01,rng.choice(['alabaster','stone','lion']))
            block(s*(r+.409),.165,h*(j+.5)/9,.121,.278,h/9-.006,'ashlar')
            block(s*(r-.179),.456,h*(j+.5)/9,.086,.082,h/9-.009,'stone')
        for hg,width,t,D in [(.224,.901,.442,.248),(.51,.844,.128,.224),
                            (h-.126,.745,.152,.113),(h-.03,.797,.043,.177)]:
            block(s*(r+.063),.248,hg,width,.496+D,t,'alabaster')
    for j in range(31):
        a,b=pi*(j+.018)/31,pi*(j+.982)/31
        voussoir(a,b,r-.266,r+.341,-.82,1.257 if j!=15 else 1.35,rng.choice(['stone','alabaster','lion']))
        voussoir(a,b,r+.341,r+.487,.056,.246,'ashlar')
        voussoir(a,b,r-.242,r-.123,.375,.121,'stone')
        if j in range(8,23):
            voussoir(a,b,r+.45,r+.513,.004,.267,'snow')
    for side in (-1,1):
        if x:
            def local(u,v,z):
                return V((x+side*u,-165.474-v,z))
            width=r-.183
            for i in range(12):
                u=width*(i+.5)/12
                top=h+(r*r-u*u)**.5
                timber.block(local(u,0,top/2),(width/12-.007,.217,top),m['lacquer'])
            for u in (.067,width-.094):
                timber.block(local(u,.141,2.481),(.13,.115,4.931),m['door'])
            for j in range(9):
                z=.484+j*.572
                for k in range(7):
                    u=.194+k*(width-.414)/6
                    if z>h+(r*r-u*u)**.5-.25 or (j==3 and k==0): continue
                    c=local(u,.128,z)
                    metal.rod(c,c-Y*.022,.079,m['bronze'],12)
                    metal.ball(c-Y*.021,(.064,.063,.064),m['gold'],10,6)
            studs(metal,m,local(.343,.196,2.261))
            timber.block(local(width/2,.161,.208),(width,.116,.277),m['bronze'])
        else:
            # Open leaves in the deep centre passage.
            for j in range(2):
                py=-163.717+7.17*j
                timber.block((x+side*(r-.207),py,2.802),(.216,3.139,5.592),m['door'])
                for a in range(8):
                    for b in range(7):
                        metal.ball((x+side*(r-.325),py-1.312+.436*b,.58+a*.606),.072,m['gold'],7,4)
            for j in range(16):
                timber.block((x+side*(r-.079),-165.817+j*1.29,.372),(.181,1.275,.739),m['ashlar'])
    for mesh,name,b in [(stone,'券脸与拱脚',.011),(timber,'门板',.009),(metal,'铺首与门钉',0)]:
        mesh.finish('临霄门 · '+name,g,b)

def linxiao(m):
    g=group('17 · 临霄门与城台')
    spans=[(-13,2.74,3.75),(0,3.38,4.06),(13,2.74,3.75)]
    cursor=-33
    plinth=Mesh()
    for x,r,h in spans+[(33.375,0,0)]:
        end=x-r-.375
        n=max(1,round((end-cursor)/2.34))
        for j in range(n):
            dx=(end-cursor)/n
            for z,t,b,mat in [(.266,.531,.411,'ashlar'),(.603,.142,.451,'lion'),(.703,.057,.414,'snow')]:
                plinth.block((cursor+(j+.5)*dx,-166.574,z),(dx-.015,b,t),m[mat])
        if r>0: gate(g,m,x,r,h)
        cursor=x+r+.375
    for j in range(31):
        for t,h,w,key in [(.135,8.126,.612,'ashlar'),(.187,8.274,.745,'alabaster'),(.229,8.47,.836,'stone')]:
            plinth.block(((j-15)*66/31,-166.617,h),(66/31-.015,w,t),m[key])
    plinth.block((0,-166.672,8.64),(66.46,1.243,.215),m['stone'])
    plinth.finish('临霄门 · 勒脚与城砖',g,.01)
    rail=Screen(g,m,False)
    rail.rail((-32.875,-167.078,8.739),(32.875,-167.078,8.739),2.19)
    rail.finish('临霄门')
    # Remove just the S05 front rail, leaving arch backing and side galleries.
    import bmesh
    obj=bpy.data.objects['券石与雉堞']
    bm=bmesh.new()
    bm.from_mesh(obj.data)
    drop=[]
    for v in bm.verts:
        q=v.co+obj.location
        if q.z>=8.64 and -166.81<q.y<-166.31 and abs(q.x)<33.29: drop.append(v)
    bmesh.ops.delete(bm,geom=drop,context='VERTS')
    bm.to_mesh(obj.data)
    bm.free()
    r=15.15/26.92
    h=8.68+10.03*r
    span=38/7
    pieces(g,lambda:bay(g,m,y=0,z=0,tag='临霄门',right=False,detail=False),
           [(i*span,-163.69,h) for i in range(-3,3)],(span/BAY,r,r))
    pieces(g,lambda:bay(g,m,y=0,z=0,tag='临霄门 · 东',detail=False),[(3*span,-163.69,h)],(span/BAY,r,r))
    pieces(g,lambda:ties(g,m,7*BAY,y=0,z=0),[(0,-163.69,h)],(span/BAY,r,r))
    a=(38-5*r)/7
    for label,places,col in [('心',[-1,0,1],(.292,.164,.067)),('次',[-3,-2,2,3],(.083,.099,.111))]:
        local=dict(m,paper=finish('门楼 · '+label,col,.72,0,.13))
        pieces(g,lambda:doors(g,local,window=label=='次',detail=False,tag='临霄门 · '+label),
               [(i*a,-162.41+15.81*r,8.68-8.1*r) for i in places],(a/BAY,r,r))
    old=bpy.data.objects['阙门 · 匾额留位']
    old.hide_render=old.hide_viewport=True
    tablet(g,m,'臨霄門',0,-162.562,15.992,.698)
