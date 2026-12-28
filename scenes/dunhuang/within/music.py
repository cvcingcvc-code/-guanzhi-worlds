"""A painted dance floor and live ensemble in the raised pool pavilion."""
from math import sin,cos,pi,atan2
import bpy
from .colour import V,Mesh,X,Y,Z,TWO,path,thread,bez,ease
from ..stage import group,attach,camera,track
from .court import rosette

CENTRE=V((0,2.29,1.292))


def disk(k,p,u,v,r,col,count=88):
    start=len(k.v)
    k.v.extend(tuple(p+r*(cos(TWO*i/count)*u+sin(TWO*i/count)*v)) for i in range(count))
    k.face(tuple(range(start,start+count)),col)


def roundel(k,m,p,u,v,r,*,trim=False):
    n=u.cross(v).normalized()
    for i,(s,c) in enumerate(((1.,'plum'),(.991,'gold'),(.974,'red'),(.942,'plum'),
                              (.933,'jade'),(.887,'sun'),(.866,'blue'),(.71,'earth'),
                              (.693,'gold'),(.668,'red'),(.654,'clay'))):
        disk(k,p+n*(.00066*i),u,v,r*s,m[c])
    for j in range(32):
        a=TWO*j/32.
        d=cos(a)*u+sin(a)*v
        ortho=-sin(a)*u+cos(a)*v
        q=p+n*.0065
        k.ball(q+d*(.909*r),(.014*r,)*3,m['white'],7,4)
        if not j%2:
            rosette(k,q+d*(r*.785),d,ortho,.077*r,m)
        else:
            k.strip([[q+d*.75*r,q+(d*.791+ortho*.062)*r],
                     [q+(d*.791-ortho*.062)*r,q+d*.838*r]],m['green'])
    for i in range(14):
        a=TWO*i/14
        d=cos(a)*u+sin(a)*v
        ortho=-sin(a)*u+cos(a)*v
        for layer in range(2):
            q=p+n*(.009+.003*layer)
            length=(.636-.182*layer)*r
            rows=[]
            for j in range(9):
                t=j/8
                centre=q+length*d*(.146+.854*t)
                side=length*.143*ortho*(sin(t*pi)**.766+.004)
                rows.append([centre-side,centre,centre+side])
            k.strip([row[:2] for row in rows],m['pink' if layer else 'red'])
            k.strip([row[1:] for row in rows],m['rose' if layer else 'coral'])
            path(k,[row[0] for row in rows]+[row[-1] for row in rows[-2::-1]],.006*r,m['sun'],.36)
    disk(k,p+n*.0145,u,v,r*.251,m['ivory'],48)
    disk(k,p+n*.0155,u,v,r*.236,m['jade'],48)
    rosette(k,p+n*.0164,u,v,r*.192,m)


def carpet(g,m):
    k=Mesh()
    # The central blossom lies underneath the feet, the gilt yarn sits below the heel.
    p=CENTRE-Z*.017
    k.turn(p,[(2.14,-.024),(2.157,-.007),(2.149,.001)],m['plum'],80)
    start=len(k.v)
    roundel(k,m,p,X,Y,2.154)
    # Woven threads are flat. Even the centres of embroidered flowers cannot
    # stand proud of a supporting heel. Keep distinct layers for the contour.
    for j in range(start,len(k.v)):
        x,y,z=k.v[j]
        k.v[j]=(x,y,p.z+.012+.036*(z-p.z))
    for s in (-1,1):
        q=CENTRE+X*s*3.254
        for i,(width,length,col) in enumerate(((1.647,4.955,'wine'),(1.602,4.89,'gold'),
                                               (1.552,4.85,'dark'),(1.472,4.731,'earth'),
                                               (1.328,4.632,'red'))):
            k.block(q-Z*(.028-.0013*i),(width,length,.02),m[col])
        for j in range(24):
            for sign in (-1.,1.):
                k.ball(q+Y*((j-11.5)*.186)+X*.693*sign-Z*.01,.023,m['sun'],6,4)
        for j in range(3):
            disk(k,q+Y*((j-1.)*1.51)-Z*.008,X,Y,.638,m['amber'],32)
            disk(k,q+Y*((j-1.)*1.51)-Z*.007,X,Y,.581,m['wine'],32)
    k.finish('红氍毹 · 蟠莲心',g)


def seat(sc,g,preview):
    """One translation for the complete original rig, its garments and independent cords."""
    from .. import revel
    before=set(sc.objects)
    rig=revel.build(sc,preview=preview)
    roots=[ob for ob in sc.objects if ob not in before and not ob.parent]
    assert rig in roots
    placement=attach('湖心 · 踏莲',None,g)
    placement.location=CENTRE
    placement.empty_display_size=.11
    for ob in roots:
        ob.parent=placement
    # Detect a lost 4.5 action slot before saving or rendering a detached costume.
    previous=sc.frame_current
    for f in (1,53,min(177,sc.frame_end)):
        sc.frame_set(f)
        actual=rig.pose.bones['Head'].matrix.translation
        goal=revel.dance.locate(f)[0]['Head'].translation
        if (actual-goal).length>.0011:
            raise RuntimeError(f'Failed dance pose at {f}, verify the action slot')
    sc.frame_set(previous)
    return placement


def contact(sc,m,g):
    """Small ochre marks at actual toe and heel support, sampled from the rig."""
    from ..revel.dance import locate
    poses=[locate(f)[0] for f in range(1,sc.frame_end+1)]
    for i,side in enumerate(('L','R')):
        k=Mesh()
        disk(k,V(),X*.076,Y*.158,1.,m['earth'],27)
        disk(k,Z*.00037,X*.058,Y*.136,1.,m['brown'],27)
        disk(k,Z*.00071,X*.042,Y*.094,1.,m['wine'],27)
        shadow=k.finish('足影 · '+side,g,center=False)
        shadow['dh_motion']=1
        for j,pose in enumerate(poses):
            foot=pose['Foot.'+side]
            pivot=foot.translation
            heel=foot@V((0,.135,0.))
            spread=heel-pivot
            weight=.041+.959*ease(1.-max(0.,pivot.z)/.087)
            flat=ease(1.-max(0.,heel.z)/.121)
            p=pivot+spread*(.149+.281*flat)
            shadow.location=CENTRE+V((p.x,p.y,-.00092-.00088*i))
            shadow.rotation_euler.z=atan2(-spread.x,spread.y)
            shadow.scale=(weight*(.547+.453*flat),)*3
            for key in ('location','rotation_euler','scale'):
                shadow.keyframe_insert(key,frame=j+1)


def solo(sc,g):
    from ..revel.dance import locate
    def rail(t):
        turn=-.139+.374*ease(t)-.198*sin(TWO*t)
        a=ease((t-.034)*2.936)-.738*ease((t-.793)*4.783)
        b=ease((t-.244)*5.26)-ease((t-.435)*8.72)
        dist=10.652-5.463*a-2.516*b
        focus=locate(1.+287.*t)[0]['Head'].translation
        target=CENTRE+V((-.069+.116*ease(t*3.),0.,.756+.168*a))
        target=target.lerp(CENTRE+focus-Z*.163,.78*b)
        eye=CENTRE+V((sin(turn)*dist,-dist*cos(turn),3.25-1.842*a+.161*b+.128*cos(TWO*t)))
        return eye,target,.021*sin(6.28*t-.197)
    cam=camera(sc,g,'乐舞 · 近看反弹',*rail(0.)[:2],41.)
    track(sc,cam,rail,step=3)


def place(sc,m,preview):
    from . import players
    g=group('乐舞 · 水上春台')
    carpet(g,m)
    players.ensemble(sc,m)
    seat(sc,g,preview)
    contact(sc,m,g)
    return g
