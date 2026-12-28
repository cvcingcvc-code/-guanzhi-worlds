"""Two red-crowned cranes in counterpoint, from extended legs to flexing primaries."""
from math import sin,cos,pi
import numpy as np
from .colour import X,Y,Z,Mesh,V,TWO,path,bez,ease
from .birds import body,leaf,frames
from ..stage import group


def fan(k,m,s):
    """The wing is swept back at the elbow and forward again at the carpus."""
    def span(u,v):
        x=.173-.57*u+.866*u*u-.318*u**4
        chord=.451-.1*u-.219*u**5
        return V((x-(1-v)*chord,u*s,.082*sin(pi*u)+.028*cos(v*4.+1.)-.065*(1-v)))
    rows=[[span(i/13.,j/5.) for j in range(6)] for i in range(14)]
    k.strip(rows,m['ivory'],smooth=True)
    for q in (0,-1):
        path(k,[r[q] for r in rows],.007,m['ink'],.358)
    # Fan long black primaries outward before shingling the pale coverts above.
    for j in range(13):
        t=(j+.5)/13.
        q=span(.04+.923*t,.47-t*.15)-.031*Z
        sweep=ease((t-.39)/.66)
        angle=.079+.921*sweep
        d=V((-cos(angle),s*sin(angle),-.081+.072*sweep))
        w=V((sin(angle),s*cos(angle),0.))
        length=.302+.138*t+.077*cos(6.29*t+.62)
        leaf(k,q,d*length,w*(.066-.016*t),.027*s,
             m['blue' if j<3 else 'black'],m['ink'],m['earth'],m['deep'])
    for j in range(11):
        t=(j+.39)/11.
        q=span(t*.945,.57)
        d=V((-.259+.086*t,s*(.037+.135*t),-.098))
        leaf(k,q,d,V((.025,s*.061,0)),.013*s,m['white'],m['brown'],None,m['rose'])
    path(k,[r[-2]+Z*.004 for r in rows],.0046,m['gold'],.881,3)


def wing(g,m,root,s):
    k=Mesh()
    fan(k,m,s)
    ob=k.finish('鹤羽 · '+('左' if s==1 else '右'),g,center=False)
    ob.parent=root
    ob.location=(.033,.043*s,.062)
    ob['dh_motion']=1
    basis=ob.shape_key_add(name='平伸',from_mix=False)
    pos=np.empty(3*len(basis.data),np.float32)
    basis.data.foreach_get('co',pos)
    a=pos.reshape(-1,3)
    x,y,z=a.T
    u=np.maximum(s*y,0.)
    lever=np.maximum(0.,u-.373)
    curl=lever**1.43
    keys=[]
    # A bowed wrist lags the shoulder. A second bend relieves the trailing edge.
    for j,label in enumerate(('下弯','上举','收羽','翻羽')):
        pts=a.copy()
        if j<2:
            pts[:,2]+=(-1 if j==0 else 1)*.604*curl
            pts[:,1]-=s*.154*curl
        elif j==2:
            pts[:,0]-=.206*u**1.31
            pts[:,1]-=s*.167*curl
        else:
            pts[:,2]+=np.minimum(0.,x+.111)*.398*u
        key=ob.shape_key_add(name=label,from_mix=False)
        key.data.foreach_set('co',pts.ravel())
        key.slider_min=-1.
        keys.append(key)
    return ob,keys


def crane(g,m):
    k=Mesh()
    body(k,[(-.554,.009,.011,.014),(-.32,.092,.014,.079),(-.149,.154,0.,.131),
            (.061,.172,.016,.153),(.183,.124,.05,.096),(.248,.049,.078,.042)],m['white'])
    for s in (-1,1):
        for j in range(4):
            q=V((-.196,s*(.026+.024*j),.071-j*.014))
            leaf(k,q,V((-.397+.036*j,.031*s,.077)),V((.014,.044*s,0.)),.009*s,
                 m['ivory'],m['ink'],m['amber'])
        foot=V((-.886+.056*s,.081*s,-.07+s*.029))
        calf=V((-.503,.063*s,-.084))
        path(k,[(-.162,.061*s,-.034),calf,foot],.013,m['ink'],.064,6)
        k.ball(calf,.019,m['earth'])
        for i in range(3):
            p=foot+V((-.163+.031*i,(i-1)*.042,.03*i-.054))
            path(k,[foot,foot.lerp(p,.61)-Z*.007,p],.0081,m['dark'],.615,5)
    neck=bez([(.157,0,.028),(.325,0,.054),(.398,0,.211),(.606,0,.238)],12)
    neck+=bez([neck[-1],(.721,0,.248),(.71,0,.317),(.846,0,.289)],9)[1:]
    k.tube(neck,[.033+.076*(1-i/(len(neck)-1.))**3 for i in range(len(neck))],m['black'],10)
    path(k,[p+Z*(.027+.04*(1-j/len(neck))**3) for j,p in enumerate(neck)],.022,m['white'],.172,7)
    k.ball((.859,0,.278),(.092,.059,.063),m['black'],13,8)
    k.ball((.851,0,.322),(.063,.049,.028),m['red'],12,7)
    k.tube([(.927,0,.273),(1.034,0,.259),(1.167,0,.241)],[.026,.017,.002],m['gold'],8)
    path(k,[(.925,-.018,.27),(1.022,-.016,.251),(1.165,-.002,.239)],.005,m['wine'],.512)
    for s in (-1,1):
        k.ball((.893,.052*s,.288),(.021,.008,.019),m['gold'],9,5)
        k.ball((.898,.057*s,.289),(.013,.007,.012),m['ink'],9,5)
        k.ball((.904,.064*s,.294),(.004,)*3,m['white'],6,4)
    root=k.finish('丹顶 · 引颈',g,center=False)
    root['dh_motion']=1
    return root,[wing(g,m,root,s) for s in (-1,1)]


def pass_over(sc,m):
    g=group('丹顶 · 云间相和')
    for j in (0,1,2):
        root,wings=crane(g,m)
        root.scale=(1.25-.114*j,)*3
        for f in frames(sc,2):
            t=(f-1.)/24
            delay=t-(0.,1.367,2.132)[j]
            u=(delay-2.5)*.697
            flap=1.173*j+6.34*t+.448*sin(1.512*t+j)
            glide=1.-.814*ease((cos(1.349*delay+.637*j)-.366)/.586)
            bank=.22*cos(.84*delay)-.15+.096*j
            x=-17.77+4.91*delay-.28*j
            y=-15.24+1.142*delay+1.525*sin(u)+j*3.855
            z=4.893+.857*delay+.885*sin(.63*delay)+.53*j-.101*cos(flap)*glide
            # Lead bird climbs from just above the water. The following pair
            # settle into a descending glide past the far side of the dais.
            ascend=max(0.,min(1.,(t-2.091)/1.611))
            descend=max(0.,min(1.,(t-5.131)/1.76))
            z-=1.839*(1.-ease(ascend)) if j==0 else 2.732*ease(descend)
            incline=(-.539*ascend*(1.-ascend) if j==0
                     else 1.095*descend*(1.-descend))
            root.location=(x,y,z)
            root.rotation_euler=(bank,-.136+incline+.046*sin(flap)*glide+.047*sin(.4*t),
                                 .223+.193*cos(u))
            root.keyframe_insert('location',frame=f)
            root.keyframe_insert('rotation_euler',frame=f)
            for s,(ob,keys) in zip((-1,1),wings):
                pitch=.184+.87*glide*sin(flap)+.128*cos(.913*delay)
                ob.rotation_euler=(s*pitch,.071+.096*glide*cos(flap),s*(.068+.116*sin(flap-.61)))
                ob.keyframe_insert('rotation_euler',frame=f)
                up=cos(flap-.396)*glide
                vals=(max(0.,up),max(0.,-up),max(0.,cos(flap-.946))*glide,.67*cos(flap)*glide)
                for key,val in zip(keys,vals):
                    key.value=val
                    key.keyframe_insert('value',frame=f)
