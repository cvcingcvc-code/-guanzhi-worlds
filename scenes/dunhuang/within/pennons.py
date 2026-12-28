"""Cloud brocade and four long silk banners moving in the same breeze as the cranes."""
from math import sin,cos,pi
import numpy as np
from .colour import V,X,Y,Z,path,Mesh
from .birds import frames
from .court import rosette
from .music import disk
from ..stage import group


def silk(sc,m,g,where,scale,col,phase):
    k=Mesh()
    # A short crosspiece hangs from two eyelets on the underside of the eave.
    k.rod(-X*.421,X*.421,.028,m['ink'],7)
    k.rod(-X*.418+Z*.012,X*.418+Z*.012,.016,m['gold'],7)
    for s in (-1,1):
        k.rod(X*(s*.232),X*(s*.232)+Z*.168+Y*.082,.012,m['gold'],7)
        k.rod(X*(s*.232)+Z*.168+Y*.082,X*(s*.232)+Z*.123+Y*.957,.037,m['wine'],7)
        k.rod(X*(s*.232)+Z*.143+Y*.082,X*(s*.232)+Z*.101+Y*.957,.015,m['gold'],7)
        k.ball(s*.417*X,.045,m['gold'],9,5)
    obj=k.finish('画檐 · 悬环',g,center=False)
    obj.location=where
    obj.scale=(scale,)*3
    k=Mesh()
    rows=[]
    for i in range(29):
        t=i/28.
        rows.append([X*w+Z*(-1.227*t-.33*t**6*(1.-abs(w)/.323))
                     for w in (-.322,-.294,-.249,-.221,0.,.221,.249,.294,.322)])
    for j,c in enumerate(('wine','gold','ink',col,col,'ink','gold','wine')):
        k.strip([row[j:j+2] for row in rows],m[c],True)
    c=V((0.,-.017,-.632))
    for i,(r,tone) in enumerate(((.211,'gold'),(.192,'plum'),(.169,'jade'))):
        disk(k,c-Y*(.002*i),X,Z,r,m[tone],23)
    rosette(k,c-Y*.011,X,Z,.146,m)
    for sign in (-1,1):
        x=sign*.215
        path(k,[c+X*(sign*abs(i)*.047)+Z*(-.34+.035*i) for i in range(-4,5)],
             .019,m['sun'],.64)
        h=1.084+.147*sign
        for w,y,body in ((.084,0.,col),(.052,-.005,'gold')):
            strips=[]
            for i in range(19):
                t=i/18.
                p=V((x+.143*t*sin(6.661*t+1.447*sign),y+.067*sin(7.8*t)*t,-1.24-t*h))
                a=(X*cos(t*3.04)+Y*sin(t*3.04))*w*(1.-.966*t**5)
                strips.append([p-a,p+a])
            k.strip(strips,m[body],True)
    ob=k.finish('华幡 · 随云',g,center=False)
    ob.location=where
    ob.scale=(scale,)*3
    ob['dh_motion']=1
    base=ob.shape_key_add(name='垂',from_mix=False)
    arr=np.empty(3*len(base.data),'f')
    base.data.foreach_get('co',arr)
    co=arr.reshape(-1,3)
    t=np.maximum(-co[:,2]/2.47,0.)
    co[:,0]+=.235*t**2
    co[:,1]-=.235*t
    base.data.foreach_set('co',co.ravel())
    for name,angle in (('舒',0.),('卷',pi*.5)):
        p=co.copy()
        a=angle-5.323*t+.191*co[:,0]
        p[:,0]+=.461*t**1.32*np.sin(a)
        p[:,1]+=.147*t*np.cos(a)+.386*t*co[:,0]*np.sin(a+.56)
        p[:,2]+=.082*t**2*np.sin(a+.218)
        key=ob.shape_key_add(name=name,from_mix=False)
        key.slider_min=-1
        key.data.foreach_set('co',p.ravel())
        for f in frames(sc,3):
            u=(f-1)/24.
            key.value=cos(2.124*u-.422*sin(.97*u+phase)+phase-angle)
            key.keyframe_insert('value',frame=f)


def hang(sc,m):
    g=group('流云 · 四幡')
    for s in (-1.,1.):
        silk(sc,m,g,(s*4.314,9.212,10.172),.946,'red',s*.677)
        silk(sc,m,g,(s*11.426,6.327,7.925),.837,'coral',s*1.74-.561)
