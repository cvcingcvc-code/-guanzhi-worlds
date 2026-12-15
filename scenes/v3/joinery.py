"""Ornamental joinery in the recess behind the outer columns. Local metres."""
from carpentry import BAY, HALL, boss, swan
from meshkit import bpy, Mesh, V, X, Y, Z, cos, sin, pi, TAU
import bmesh

def band(mesh,p,r,thick,mat,n=24):
    mesh.tube([p+(X*cos(i*TAU/n)+Z*sin(i*TAU/n))*r for i in range(n+1)],thick,mat,7,caps=False)

def studs(mesh,m,p):
    # Animal-mask escutcheon. Two curled brows, whiskers and a hinged ring.
    for radius,dy,material in [(.201,0,'wine'),(.184,.018,'brass'),(.169,.032,'bronze'),(.144,.049,'gold')]:
        mesh.rod(p-Y*dy,p-Y*(dy+.023),radius,m[material],32)
    band(mesh,p-Y*.062,.148,.011,m['inlay'])
    q=p-Y*.083
    mesh.ball(q,(.122,.051,.121),m['brass'],16,10)
    for s in (-1,1):
        def a(x,h,d=.046):
            return q+X*(s*x)+Z*h-Y*d
        def stroke(path,r,mat):
            mesh.tube([a(*xz) for xz in path],r,m[mat],8)
        stroke([(.006,.043),(.038,.08),(.089,.088),(.127,.132,.015)], [.019,.031,.022,.005],'gold')
        stroke([(.086,.021),(.105,.068),(.142,.061,.025),(.132,.026),(.112,.028)],.012,'inlay')
        mesh.ball(a(.059,.023,.051),(.042,.016,.033),m['bronze'])
        mesh.ball(a(.054,.023,.062),(.023,.018,.023),m['inlay'])
        mesh.ball(a(.054,.023,.076),.011,m['bronze'])
        stroke([(.012,.073),(.016,.011,.065),(.039,-.031,.081),(.026,-.046,.079)],.019,'inlay')
        for j in range(3):
            stroke([(.016,-.053-j*.016,.049),(.065,-.033-j*.021,.066),(.094,-.013-j*.024,.052),
                    (.126,-.024-j*.032,.043)],[.008,.012,.011,.003],'inlay')
        mesh.rod(a(.067,-.062),a(.047,-.115),(.017,.004),m['white'])
    mesh.ball(q-Y*.09-Z*.068,(.049,.041,.032),m['bronze'])
    band(mesh,q-Y*.101-Z*.166,.105,.019,m['inlay'],32)
    mesh.ball(q-Y*.101-Z*.27,(.034,.023,.021),m['gold'])

def clerestory(frame,silk,lines,m,p,x,lo,hi,width,cols,full):
    height=hi-lo
    mid=(hi+lo)/2
    silk.block(p(x,.154,mid),(width,.035,height),m['paper'])
    unit=width/cols
    steps=max(1,round(height/unit))
    step=height/steps
    for i in range(cols+1):
        u=x+i*unit-width/2
        lines.block(p(u,.187,mid),(.028,.052,height),m['wine'])
    for j in range(steps+1):
        h=lo+j*step
        lines.block(p(x,.186,h),(width,.049,.023),m['wine'])
        if j==steps:
            break
        for i in range(cols):
            u=x+i*unit-width/2
            # Chamfered corners build an octagon around each centre.
            for a,b in [(0,0),(1,0),(0,1),(1,1)]:
                a1=(.23 if a==0 else .77)
                b1=(.23 if b==0 else .77)
                lines.rod(p(u+unit*a,.185,h+step*b1),p(u+unit*a1,.185,h+step*b),.013,m['wood'],5)
            if full and (j+i)%2==0:
                lines.rod(p(u,.201,h),p(u,.226,h),.023,m['brass'],8)
    for sign in (-1,1):
        frame.block(p(x+sign*width/2,.203,mid),(.04,.067,height),m['lacquer'])
        if full:
            frame.block(p(x+sign*(width/2+.015),.24,mid),(.012,.015,height),m['gold'])

def doors(g,m,xc=0,w=BAY,window=False,detail=True,tag='承霁'):
    frame,lines,panels,metal=Mesh(),Mesh(),Mesh(),Mesh()
    def p(x,v,h):
        return V((xc+x,-15.81-v,8.1+h))
    def block(x,v,h,L,D,H,mat):
        frame.block(p(x,v,h),(L,D,H),m[mat])
    block(0,0,3.87,w,.186,7.64,'wine')
    block(0,.182,.152,w,.76,.29,'ashlar')
    block(0,.18,.294,w,.56,.123,'lacquer')
    block(0,.205,.42,w,.419,.147,'wine')
    for s in (-1,1):
        block(s*(w/2-.092),.14,3.934,.182,.431,7.26,'wood')
    n=6
    span=(w-.44)/n
    for i in range(n):
        x=span*(i-(n-1)*.5)
        block(x,.124,3.229,span-.018,.085,5.55,'door')
        for sign in (-1,1):
            u=x+sign*(span*.5-.046)
            block(u,.215,3.22,.078,.11,5.52,'lacquer')
            block(u+sign*.023,.271,3.22,.024,.035,5.52,'cinnabar')
        for h,t in [(.574,.166),(1.711,.106),(1.969,.099),(2.472,.106),(5.612,.125),(5.91,.129)]:
            block(x,.207,h,span-.065,.113,t,'lacquer')
        for lo,hi in [(.665,1.656),(1.772,1.913),(2.024,2.409),(5.69,5.837)]:
            mid=(lo+hi)/2
            width=span-.196
            block(x,.183,mid,width,.073,hi-lo,'wood')
            for sign in (-1,1):
                block(x+sign*(width*.5-.028),.234,mid,.039,.05,hi-lo,'cinnabar')
                block(x,.234,mid+sign*((hi-lo)/2-.019),width,.05,.038,'cinnabar')
            if hi-lo>.29 and detail:
                for s in (-1,1):
                    for t in (-1,1):
                        a=p(x+s*(width/2-.076),.223,mid+t*((hi-lo)/2-.074))
                        lines.tube([a-s*X*u-t*Z*v for u,v in [(0,.094),(0,0),(.129,0),(.129,.054),(.075,.054),(.075,.109)]],
                                   .008,m['gold'],6)
                if lo<1:
                    boss(metal,p(x,.243,mid),.121,m['gold'])
                    band(metal,p(x,.234,mid),.155,.009,m['gold'])
                elif not window and i in (2,3):
                    studs(metal,m,p(x*.55,.258,mid))
                else:
                    for k in range(-1,2):
                        metal.ball(p(x+.145*k,.235,mid),(.038,.026,.038),m['brass'])
        clerestory(frame,panels,lines,m,p,x,2.518,5.558,span-.206,3,detail)
        clerestory(frame,panels,lines,m,p,x,6.292,7.019,span-.159,3,False)
        for sign in (-1,1):
            block(x+sign*(span*.5-.051),.216,6.64,.081,.156,.81,'lacquer')
    block(0,.167,6.123,w-.086,.31,.344,'wood')
    for j in range(4):
        x=(j-1.5)*1.015
        metal.rod(p(x,.294,6.111),p(x,.469,6.111),(.146,.118),m['lacquer'],8)
        metal.rod(p(x,.47,6.111),p(x,.485,6.111),.101,m['brass'],8)
        boss(metal,p(x,.496,6.111),.077,m['lapis'])
    block(0,.227,7.187,w,.5,.349,'jade')
    for mesh,name,b in [(frame,'六扇边梃',.006),(lines,'八角锦棂',0),(panels,'绢心',0),(metal,'兽面衔环与门簪',0)]:
        mesh.finish(tag+' · '+name,g,b)

def sockets(g,m,xs):
    # Replace matched S05 shaft assemblies, retaining the return elevations.
    obj=bpy.data.objects[HALL+'收分柱与柱础']
    bm=bmesh.new()
    bm.from_mesh(obj.data)
    gone=[]
    for v in bm.verts:
        q=v.co+obj.location
        if abs(q.y+17.9)<.86 and any(abs(q.x-x)<.86 for x in xs):
            gone.append(v)
    bmesh.ops.delete(bm,geom=gone,context='VERTS')
    bm.to_mesh(obj.data)
    bm.free()
    posts,feet,trim=Mesh(),Mesh(),Mesh()
    for x in xs:
        p=V((x,-17.9,8.1))
        feet.block(p+Z*.076,(1.52,1.52,.152),m['ashlar'])
        feet.turn(p,[(.739,.139),(.762,.178),(.764,.235),(.724,.271),(.665,.287),(.644,.312),(.635,.339),
                     (.672,.366),(.719,.416),(.739,.479),(.728,.517),(.708,.545),(.65,.577),(.63,.617),
                     (.62,.641),(.40,.643)],m['stone'],40)
        for i in range(24):
            a=TAU*i/24
            out=X*cos(a)+Y*sin(a)
            feet.tube([p+out*r+Z*h for r,h in [(.65,.326),(.711,.415),(.71,.49),(.682,.565)]],
                      [.012,.044,.055,.009],m['stone'],8)
        posts.turn(p,[(.557,.611),(.559,.83),(.553,1.34),(.532,3.78),(.495,6.15),(.466,7.59)],m['lacquer'],40)
        for r,h,t,mat in [(.574,.689,.089,'bronze'),(.567,.773,.063,'gold'),(.561,.826,.031,'bronze'),
                          (.501,6.998,.061,'gold'),(.52,7.108,.176,'jade'),(.544,7.213,.053,'brass')]:
            trim.turn(p,[(r-.065,h-t/2),(r,h-t/2),(r+.006,h),(r,h+t/2),(r-.075,h+t/2)],m[mat],36)
    for mesh,name in [(posts,'收分髹柱'),(feet,'莲瓣覆盆础'),(trim,'柱箍')]:
        mesh.finish('承霁 · '+name,g)
