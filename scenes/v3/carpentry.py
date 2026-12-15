"""South elevation. Measured outwards from the column axes and down from the eave."""
import bmesh
from meshkit import Mesh, V, X, Y, Z, TAU, pi, cos, sin, bpy, group

BAY=68/11
HALL='02 · 承霁殿 · '

def expose(span,upper=False):
    # S05 trim consists entirely of box islands. Shorten intersecting beams on
    # either side of the test bay and leave the original ends in place.
    ob=bpy.data.objects[HALL+'梁枋与出挑']
    bpy.context.view_layer.update()
    bm=bmesh.new()
    bm.from_mesh(ob.data)
    bm.verts.ensure_lookup_table()
    gone=[]
    for start in range(0,len(bm.verts),8):
        vs=[bm.verts[start+j] for j in range(8)]
        center=sum([v.co for v in vs],V())/8+ob.location
        if upper and center.y < -14.7 and center.z>21 and abs(center.x)<31.02:
            gone.extend(vs)
            continue
        if center.y> -17 or center.z>18.13 or abs(center.x)>span/2+.075:
            continue
        if abs(vs[0].co.x-vs[1].co.x)>span:
            if span<67:
                faces=set(f for v in vs for f in v.link_faces)
                copies=bmesh.ops.duplicate(bm,geom=[*vs,*faces])['geom']
                for v in vs:
                    if v.co.x>0: v.co.x=-span/2
                for v in copies:
                    if isinstance(v,bmesh.types.BMVert) and v.co.x<0: v.co.x=span/2
                bm.verts.ensure_lookup_table()
                continue
        gone.extend(vs)
    bmesh.ops.delete(bm,geom=gone,context='VERTS')
    bm.to_mesh(ob.data)
    bm.free()
    # Pull the filled-in soffit upwards to create room for the dougong.
    me=bpy.data.objects[HALL+'殿身']
    for v in me.data.vertices:
        q=v.co+me.location
        if abs(q.z-16.98)<.02 or (upper and abs(q.z-23.133)<.02):
            v.co.z+=.66
    me.data.update()

def profile(mesh,outline,axis,thickness,mat):
    count=len(outline)
    a=len(mesh.v)
    for side in (-1,1):
        mesh.v.extend([tuple(q+axis*thickness*.5*side) for q in outline])
    mesh.face(tuple(a+i for i in reversed(range(count))),mat)
    mesh.face(tuple(a+count+i for i in range(count)),mat)
    for j in range(count):
        k=(j+1)%count
        mesh.face((a+j,a+k,a+k+count,a+j+count),mat)

def boss(mesh,center,r,mat,petals=8):
    for i in range(petals):
        a=TAU*i/petals
        d=X*cos(a)+Z*sin(a)
        cross=Z*cos(a)-X*sin(a)
        mesh.tube([center+r*d*t for t in (.21,.53,.74,.99)],
                  [r*t for t in (.055,.172,.147,.012)],mat,5)
    mesh.rod(center+Y*r*.22,center-Y*.22*r,r*.232,mat,10)

def swan(mesh,q,width,r,mat,mirror=False):
    # Scrolled cloud motif, with a trailing line along the lintel.
    direct=-1 if mirror else 1
    for j in range(2):
        def point(t):
            a=(1-t)*TAU*1.17+pi*(j+.11)
            return q+direct*X*(width*(.11+.077*t*cos(a)))+Z*r*(.601*t*sin(a)+(.31-.62*j))
        pts=[point(i/24) for i in range(1,25)]
        pts+=[q+X*direct*width*(.197+.783*i/24)+Z*r*((.34-.68*j)*cos(pi*i/16)+.34*sin(pi*i/12)) for i in range(25)]
        mesh.tube(pts,[r*(.036+.052*sin(pi*k/(len(pts)-1))) for k in range(len(pts))],mat,5)

def bay(g,m,xc=0,w=BAY,y=-17.9,z=18.13,tag='承霁',right=True,detail=True):
    frame,brackets,paint,rafters=Mesh(),Mesh(),Mesh(),Mesh()
    def p(s,v,h):
        return V((xc+s,y-v,z+h))
    def block(mesh,x,v,h,l,d,t,mat):
        mesh.block(p(x,v,h),(l,d,t),m[mat])
    # The architrave spans the columns. Its front face carries mineral colours.
    for h,t,d,mat in [(-2.755,.091,.922,'wine'),(-2.689,.053,.96,'brass'),
                       (-2.38,.581,.886,'lapis'),(-2.064,.061,.952,'jade'),
                       (-1.99,.107,1.132,'cinnabar'),(-1.917,.041,1.158,'brass')]:
        block(frame,0,0,h,w,d,t,mat)
    for h,mat,t in [(-2.621,'jade',.041),(-2.571,'white',.014),(-2.181,'white',.014),(-2.133,'jade',.041)]:
        block(frame,0,.45,h,w,.036,t,mat)
    for sign in (-1,1):
        x=sign*w/2
        # Stepped spandrel, notched around the tapered shafts.
        path=[p(x-sign*u,0,h) for u,h in [(.36,-2.78),(1.46,-2.78),(1.42,-2.96),(1.279,-2.99),
              (1.239,-3.11),(1.04,-3.1),(.931,-3.13),(.773,-3.256),(.68,-3.425),(.64,-3.609),(.369,-3.612)]]
        profile(frame,path,Y*sign,.352,m['jade'])
        paint.tube([q-Y*.185 for q in path[1:]],.022,m['brass'],7)
        boss(paint,p(x-sign*.766,.196,-2.988),.128,m['brass'])
        block(frame,x-sign*.39,.46,-2.378,.763,.039,.475,'jade')
        if detail:
            swan(paint,p(x-sign*.61,.499,-2.38),1.32,.153,m['brass'],sign==1)
            swan(paint,p(sign*.268,.472,-2.38),1.314,.17,m['white'],sign<0)
        block(frame,x-sign*.111,.493,-2.378,.206,.048,.638,'lapis')
        for t in (.062,.181):
            block(frame,x-sign*t,.524,-2.38,.021,.022,.558,'brass')
    for r,mat in [(.233,'brass'),(.203,'jade')]:
        paint.rod(p(0,.444,-2.38),p(0,.478 if mat=='brass' else .492,-2.38),r,m[mat],24)
    boss(paint,p(0,.507,-2.38),.163,m['brass'])
    # A flared bearing block. Separate courses allow reading load transfer.
    def dou(x,v,h,length,depth,height):
        rows=[]
        for rise,frac in [(0,.65),(.4,1),(1,1)]:
            rows.append([p(x+i*length*frac/2,v+j*depth*frac/2,h+rise*height)
                         for i,j in [(-1,1),(1,1),(1,-1),(-1,-1)]])
        brackets.strip(rows,m['jade'],True)
        i=len(brackets.v)
        brackets.face(tuple(range(i-4,i)),m['lapis'])
        brackets.face(tuple(range(i-9,i-13,-1)),m['cinnabar'])
        block(brackets,x,v,h+.56*height,length+.016,depth+.015,.024,'white')
    for idx in range(4 if right else 3):
        x=w*(idx/3-.5)
        head=idx==0 or idx==3
        dou(x,0,-1.902,.68 if head else .518,.63,.252)
        for level in range(3):
            h=-1.67+.362*level
            v=.18+level*.655
            # Angled projecting arm and a transverse, turned-up gong.
            f=v+.637
            outline=[p(x,b,a+h) for b,a in [(-.348,.214),(f-.055,.214),(f+.165,.016),
                    (f+.165,-.075),(f+.029,-.082),(f-.079,-.019),(-.348,-.019)]]
            profile(brackets,outline,X,.296 if head else .241,m['lapis' if level!=1 else 'jade'])
            block(brackets,x,f+.175,h-.016,.202,.042,.106,'cinnabar')
            block(brackets,x,f+.199,h+.009,.159,.016,.021,'brass')
            l=.498+.142*level+(.074 if head else 0)
            coords=[(-l,.227),(-l,.142),(-l+.091,.057),(-l+.189,.02),(-l+.26,-.052)]
            coords+= [(-a,b) for a,b in coords[::-1]]
            profile(brackets,[p(x+u,v,h+a) for u,a in coords],-Y,.237,m['jade' if level!=1 else 'lapis'])
            block(brackets,x,v+.122,h+.162,l*2-.035,.019,.029,'white')
            for sign in (-1,1):
                xx=x+sign*(l-.105)
                dou(xx,v,h+.209,.235,.275,.143)
                block(brackets,xx,v+.124,h+.101,.152,.027,.078,'cinnabar')
                if detail:
                    paint.rod(p(xx,v+.136,h+.104),p(xx,v+.157,h+.104),.032,m['brass'],8)
            dou(x,f,h+.207,.383,.324,.158)
            if level<2:
                block(brackets,x,.19,h+.273,.32,.72,.153,'jade')
    for v,h,d,t,mat in [(2.116,-.517,.491,.192,'lapis'),(2.14,-.623,.527,.05,'brass'),
                         (1.511,-.61,.35,.228,'green'),(.809,-.854,.34,.22,'cinnabar')]:
        block(frame,0,v,h,w,d,t,mat)
    for i in range(20):
        x=w*((i+.5)/20-.5)
        if abs(x+xc)>5.5*w-3.31:
            continue
        rafters.rod(p(x,1.84,-.369),p(x,3.81,-.464),.119,m['jade'],10)
        rafters.rod(p(x,3.81,-.464),p(x,3.85,-.464),.114,m['lapis'],12)
        rafters.rod(p(x,3.85,-.464),p(x,3.864,-.464),.072,m['brass'],12)
        if detail:
            boss(paint,p(x,3.867,-.464),.062,m['lapis'],6)
    for mesh,name,b in [(frame,'额枋与雀替',.009),(brackets,'柱头平身科',.005),
                        (paint,'旋云与团花',0),(rafters,'飞椽',0)]:
        mesh.finish(tag+' · '+name,g,b)

def ties(g,m,w=BAY,y=-17.9,z=18.13):
    mesh=Mesh()
    for level in range(3):
        v=.18+level*.655
        h=-1.67+.362*level+.352
        for dz,t,d,paint in [(.104,.216,.208,'green'),(.035,.023,.222,'gold'),(.192,.044,.229,'wood')]:
            mesh.block((0,y-v,z+h+dz),(w,d,t),m[paint])
    mesh.finish('承霁 · 拽枋',g,.006)
