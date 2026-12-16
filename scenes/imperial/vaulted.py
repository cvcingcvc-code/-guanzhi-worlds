"""Profiled roof shells, eave bands and ridge ornaments, in metres."""
from meshkit import *

def canopy(g,m,p,width,depth,rise,title,detail=1,skirt=False,gable=False):
    w,d=width/2,depth/2
    x0,y0,h=p
    scale=min(1.1,max(.18,d/17))
    rise_edge=min(2.04,rise*.235)
    gable=gable and not skirt
    top=.6 if skirt else .52 if gable else 0
    def point(i,t,u,v=0):
        x=w-(1-t)*d
        y=t*d
        if i%2==0:
            x=u*max(w-.48*d if gable else w-d,x)
            y=y*(-1 if i==0 else 1)
        else:
            x=x*(1 if i==1 else -1)
            y=u*y
        z=rise*max(0,1-t)**1.61+rise_edge*(abs(x)/w)**5*(abs(y)/d)**3
        return V((x+x0,y+y0,z+h+v))
    timber=Mesh()
    face=Mesh()
    ridge=Mesh()
    tiles=Mesh()
    sides=[]
    steps=[5,10,18][detail]
    n=[10,20,40][detail]
    for i in range(4):
        t0=top if i%2 or skirt else 0
        def row(t,v=0):
            line=[point(i,t,2*j/n-1,v) for j in range(n+1)]
            return line if i in [2,3] else line[::-1]
        face.strip([row(t0+(1-t0)*k/steps) for k in range(steps+1)],m['powder'],smooth=True)
        sides.extend([i]*(len(face.f)-len(sides)))
        timber.strip([row(t0+(1-t0)*k/steps,-.42*scale)[::-1] for k in range(steps+1)],m['soffit'],smooth=True)
        timber.strip([row(1,-.46*scale),row(1,-.095*scale)],m['wood'])
        for off,rad,mat in [(-.45,.095,'green'),(-.24,.079,'wood'),(-.108,.11,'tile'),(.0,.061,'snow')]:
            timber.tube(row(1,off*scale),rad*scale,m[mat],7)
        if gable and i%2:
            for side in [-1,1]:
                r=[point(i,t0,side*j/steps) for j in range(steps+1)]
                t=[point(i,.52*j/steps,side) for j in range(steps+1)]
                timber.strip([r,t],m['wood'])
                timber.tube(r,.107*scale,m['green'],7)
                for j in range(1,steps,2):
                    timber.rod(r[j],t[j],.053*scale,m['green'],5)
                ridge.tube(t,.165*scale,m['tile'])
        if detail>=1:
            count=round((width if i%2==0 else depth)/max(.23,.325*scale))
            interval=1 if detail==2 else 2
            for j in range(1,count,interval):
                u=2*j/count-1
                a=point(i,.979,u,-.156*scale)
                b=point(i,1,u,-.156*scale)
                axis=V((0,-1,0)) if i==0 else (X if i==1 else Y if i==2 else -X)
                tiles.rod(a,b+.081*axis*scale,.121*scale,m['tile'],7)
                if detail==2:
                    tiles.rod(b+.082*axis*scale,b+.125*axis*scale,.074*scale,m['gold'],7)
                    base=b-.34*scale*Z
                    tiles.rod(base-axis*scale*1.28,base,.095*scale,m['green'],6)
                    # Occasional exposed ridges near the drip edge in the test pass.
                    run=.02+.012*cos(7*u)+.009*sin(41*u+i)
                    tiles.rod(b+Z*.135*scale,point(i,1-run,u,-.005),.045*scale,m['tile'],6)
    if not skirt:
        mid=w-(.48 if gable else 1)*d
        mid=max(.01,mid)
        for v,r,material in [(.14,.315,'tile'),(.52,.17,'tile'),(.689,.129,'snow')]:
            a=V((x0,y0,h+rise+v*scale))
            ridge.rod(a-mid*X,a+mid*X,r*scale,m[material],10)
        for side in (-1,1):
            a=V((x0+side*mid,y0,h+rise))
            def edge(dx,dz):
                return a+(side*X*dx+Z*dz)*scale
            ridge.tube([edge(-.65,.34),edge(.03,.47),edge(.22,1.12),edge(.12,1.69),edge(-.20,2.15),edge(-.66,2.34)],
                       [i*scale for i in (.38,.55,.47,.34,.18,.026)],m['tile'],10)
            ridge.tube([edge(-.16,.44),edge(-.56,1),edge(-.68,1.63)],[.37*scale,.25*scale,.028*scale],m['tile'],8)
            ridge.tube([edge(.15,.78),edge(.65,1.17),edge(.73,1.64)],[.28*scale,.17*scale,.034*scale],m['gold'],7)
    for i in [1,3]:
        for sign in [-1,1]:
            def corner(t):
                return point(i,t,sign,scale*(.17+.45*max(0,(t-.85)/.15)**2.6))
            line=[corner(top+(1-top)*j/steps) for j in range(steps+1)]
            ridge.tube(line,.194*scale,m['tile'],8)
            ridge.tube([q+.166*scale*Z for q in line],.111*scale,m['snow'],7)
            if detail>0:
                f=V((1 if i==1 else -1,sign,0)).normalized()
                for j in range(6 if detail==2 else 4):
                    u=.963-j*(.039 if not skirt else .032)
                    r=scale*(.28 if j==0 else .188)
                    a=corner(u)+Z*r*1.6
                    ridge.ball(a,(r,r,r*1.17),m['tile'],7,4)
                    ridge.rod(a+f*.66*r,a+f*r+Z*2.14*r,(r*.66,r*.27),m['tile'],6)
                    ridge.rod(a-f*r*.6,a-f*r*1.62+Z*r*1.28,(r*.55,r*.052),m['gold'],5)
    roof=face.finish(title+' · 屋坡',g)
    # U follows the eave, V measures inwards from the drip line, both in metres.
    me=roof.data
    uv=me.uv_layers.new(name='Tiles')
    for poly,side in zip(me.polygons,sides):
        for index in poly.loop_indices:
            x,y,z=face.v[me.loops[index].vertex_index]
            uv.data[index].uv=(y-y0,w-abs(x-x0)) if side%2 else (x-x0,d-abs(y-y0))
    timber.finish(title+' · 翼角与封檐',g)
    tiles.finish(title+' · 瓦当与椽端',g)
    ridge.finish(title+' · 脊线与吻兽轮廓',g)
