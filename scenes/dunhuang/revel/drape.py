"""Shoulder silks following the dancer. Wind travels from left to right."""
from math import pi
import numpy as np
from scipy.ndimage import gaussian_filter1d
from .paint import (V,Clay, blend,TAU,INK,LAPIS,TEAL,JADE,
                    PEARL,SUN,GOLD,BROWN,RUST,CORAL,shape_keys)
from ..flight.silk import cubic,ease,unit

# Start at a fitted sleeve, loop out into a larger phrase, narrow at the ends.
# The anchors are in the shoulder frames, knots in world metres.
SILKS = {
    'R':('金霞', V((.0,-.052,-.072)),
      [(-.283,-.188,1.045),(-.365,-.31,.961),(-.55,-.368,.807),(-.722,-.296,.739),
       (-.84,-.232,.768),(-.941,-.175,.89),(-1.118,-.127,.937),
       (-1.216,-.093,.839),(-1.151,.076,.619),(-.961,.32,.485),
       (-.753,.406,.442),(-.642,.394,.491),(-.578,.302,.583)],
      .101,1.09,(BROWN,RUST,GOLD,SUN,PEARL)),
    'L':('青鸾', V((.0,-.051,-.074)),
      [(.287,-.145,1.112),(.389,-.226,1.007),(.61,-.252,.916),(.866,-.208,.961),
       (1.015,-.146,1.149),(.989,-.093,1.312),(.838,.003,1.326),
       (.78,.132,1.157),(.89,.306,.932),(1.128,.42,.823),
       (1.285,.36,.915),(1.451,.201,1.077),(1.588,.024,1.118),(1.653,-.128,1.017),
       (1.602,-.197,.841),(1.446,-.238,.703),(1.456,-.29,.609)],
      .135,.88,(LAPIS,TEAL,'469d81','88ba9b','dfb866'))
}


def centres(tracks,side,n):
    title,attach,positions,width,speed,colors=SILKS[side]
    t=np.linspace(0.,1.,n)
    anchors=np.array([np.array(track['Upper.'+side]@attach) for _,track in tracks])
    rest=cubic([anchors.mean(axis=0)]+positions,t)
    length=np.linalg.norm(np.diff(rest,axis=0),axis=1)
    frames=np.array([f for f,_ in tracks])
    for j,(f,pose) in enumerate(tracks):
        lag=9.*t+10.*t*t
        pin=anchors[j]
        recoil=np.stack([np.interp(f-lag,frames,v) for v in anchors.T],axis=1)
        delay=TAU*(f-1)/111.
        phase=speed*delay*1.47-t*7.85
        wave=phase*2.34+1.17*t
        influence=ease(t/.24)*(.47+.69*t)
        moved=rest+(recoil-rest[0])*(1.-ease(t/.416))[:,None]
        moved[:,0]+=influence*(.057+.073*np.cos(phase+.28)+.017*np.sin(wave-.16))
        moved[:,1]+=influence*(.074*np.sin(phase*.96-.7)+.022*np.sin(wave+1.37))
        moved[:,2]+=influence*(.113*np.sin(phase)+.027*np.cos(wave))
        # Preserve the rest lengths, with a small allowance near the attachment.
        tangent=unit(np.diff(moved,axis=0))
        fixed=np.vstack((pin, pin+np.cumsum(tangent*length[:,None],axis=0)))
        points=.9*fixed+.1*moved
        smooth=gaussian_filter1d(points,1.67,axis=0,mode='nearest')
        weight=ease(t/.032)*(1.-ease((t-.967)/.033))
        yield f,points+(smooth-points)*weight[:,None]


def ribbons(tracks,side,columns,n):
    title,attach,positions,width,speed,colors=SILKS[side]
    t=np.linspace(0.,1.,n)
    side_coordinate=np.array(columns)[None,:]
    for f,pts in centres(tracks,side,n):
        direction=unit(np.gradient(pts,axis=0))
        transverse=unit(np.cross(direction,[0.,1.,0.]))
        back=unit(np.cross(transverse,direction))
        phase=TAU*speed*(f-1)/111.
        tilt=.63*np.sin(10.*t-1.4*phase)+.58*np.cos(17.3*t-2.05*phase)
        tilt*=.25+.75*ease(t/.28)
        axis=transverse*np.cos(tilt[:,None])+back*np.sin(tilt[:,None])
        normal=np.cross(direction,axis)
        step=np.linalg.norm(np.gradient(pts,axis=0),axis=1)
        curv=np.linalg.norm(np.gradient(direction,axis=0),axis=1)/step.clip(1e-4)
        w=width*(.44+.064*np.cos(4*t-1.)+.054*np.sin(14.*t-1.4*phase))
        w*=.47+.53*ease(t/.107)
        if side=='L':
            # Keep the shoulder attachment and tip, thin the upper coil.
            w*=1.-.292*ease((t-.096)/.144)*(1.-ease((t-.59)/.23))
        w*=1.-.973*ease((t-.822)/.178)
        w/=(1.+(curv*w/.56)**4)**.25
        crease=.133*(1.-side_coordinate**2)+.041*np.sin(2.2*pi*side_coordinate
                                                  +2.25*np.sin(12*t-1.4*phase)[:,None])
        out=pts[:,None,:]+w[:,None,None]*(axis[:,None,:]*side_coordinate[:,:,None]
                                         +normal[:,None,:]*crease[:,:,None])
        yield f,out.reshape((-1,3))


def scarves(p):
    cols=[-1.,-.924,-.915,-.829,-.821,-.784,-.776,-.435,-.402,-.39,
        -.19,0.,.19,.39,.402,.435,.776,.784,.821,.829,.915,.924,1.]
    m,n=128,len(cols)
    for side,(name,_,_,_,speed,palette) in SILKS.items():
        lines=list(ribbons(p.tracks,side,cols,m))
        k=Clay(mat='silk')
        start=lines[0][1].reshape(m,n,3)
        low,tone,high,light,trim=palette
        def dye(j,i):
            s=abs(cols[i])
            if s>.92:
                return INK
            if s>.825:
                return trim
            if s>.78:
                return low
            if .4<s<.44:
                return light
            return blend(high,light,.17+.43*s+.174*np.sin(.176*j+4.51*cols[i]))
        k.sheet(start,dye)
        ob=k.finish(p.group,'反弹 · 披帛 '+name,p.materials)
        ob['dh_motion']=1
        ob.data['dh_grid']=[len(cols)-1,0]
        shape_keys(ob,lines,'扬袖')


# Sample the woven border more densely than the long, unbroken folds.
LEVELS=np.r_[np.linspace(0.,.73,24), [.747,.754,.763,.776,.783,.799,.811,
            .824,.831,.844,.853,.866,.878,.892,.905,.917,.926,.934,.944,
            .951,.961,.973,.981,.989,1.]]
GRID=(len(LEVELS),112)


def fall(f,pose,rows,cols):
    """Rise over the forward knee. The Back bone pins the upper seam."""
    t=LEVELS[:,None]
    a=TAU*np.arange(cols)[None,:]/cols
    q=TAU*(f-1)/82.
    s,c=np.sin(a),np.cos(a)
    weight=.5+.5*np.tanh(2.08*s)/np.tanh(2.08)
    waist=pose['Back']
    upper=np.stack((.102*s,-.067*c,np.full_like(s,.018)),axis=-1)
    upper=upper+np.array(waist.translation)
    lower=[]
    for side in ('R','L'):
        knee=pose['Calf.'+side]
        point=np.array(knee@V((0,0,-.081)))
        lower.append(point)
    r,l=lower
    chord=l-r
    horizontal=unit(np.r_[chord[:2],0.])
    forward=np.cross(horizontal,[0.,0.,1.])
    axis=r+chord*weight[:,:,None]
    rim=axis+(s*.125)[:,:,None]*horizontal+(c*.153)[:,:,None]*forward
    lift=ease((axis[:,:,2]-.394)/.284)
    train=ease((-c+.05)/.81)*ease((s+.48)/1.04)
    rim[:,:,2]+=-.008*np.cos(a*2.)+.011*np.sin(4*a+q)-.142*train
    rim[:,:,0]+=.126*train
    rim[:,:,1]+=.052*train
    # Spread the silks faster on the way out from the hip. Keep the height
    # monotonic around each side of a bent knee to avoid turning the fold inside-out.
    extend=1.-(1.-t)**(1.63+1.57*lift)
    xyz=upper+extend[:,:,None]*(rim-upper)
    xyz[:,:,2]=upper[:,:,2]+t**(1.+.43*lift)*(rim[:,:,2]-upper[:,:,2])
    moving=ease(t/.31)
    seam=ease((t-.67)/.33)
    phi=14.*a+1.33*np.sin(3*t)+.43*np.sin(4.*a-q)*moving
    pleat=np.sin(phi)+.31*np.sin(2.*phi+.71)
    depth=.006+.007*moving+.003*seam
    swell=.008*moving+.025*np.sin(pi*t)+pleat*depth*moving
    xyz+=(s*swell)[:,:,None]*horizontal+(c*swell)[:,:,None]*forward
    xyz[:,:,0]+=.021*np.sin(a+q)*seam
    xyz[:,:,2]+=.008*np.cos(5.*a-1.21*q)*seam
    return xyz


def tie(f,pose,skirt,side,s):
    """The silk is fastened under the gold rosette and sweeps over the pleats."""
    phase=TAU*(f-1)/76.
    t=np.linspace(0,1,41)[:,None]
    v=np.asarray(s)[None,:]
    weight=ease(t/.21)
    width=.031+.008*np.sin(pi*t)
    width*=1.-.91*ease((t-.72)/.28)
    width*=.31+.69*weight
    # Index the panel in the moving skirt so that a lifted knee also lifts
    # its free end. An air gap keeps the embroidery above the raised pleats.
    h=np.minimum(.94,t*(.743 if side==1 else .604)+.014)
    a=side*(.106+.43*t+.143*np.sin(4.27*t+phase-.7)*t)
    a+=side*.153*np.sin(4.24*t)
    theta=(a%TAU)/TAU*skirt.shape[1]
    col=np.floor(theta).astype(int)
    u=(theta-col)[:,:,None]
    row=np.interp(h.ravel(),LEVELS,np.arange(len(LEVELS)))[:,None]
    i=np.floor(row).astype(int)
    w=(row-i)[:,:,None]
    def sample(j):
        return skirt[j,col]*(1.-u)+skirt[j,(col+1)%skirt.shape[1]]*u
    base=sample(i)*(1.-w)+sample(i+1)*w
    base[:,:,1]-=.084+.036*t+.027*ease((t-.32)/.68)+.021*t*np.sin(6.*t-.7*phase)
    base[:,:,0]+=side*.024*weight+.029*t*t*np.sin(7.41*t-.7*phase)
    base[:,:,2]+=.032*weight+.012*t*np.sin(8.1*t-.85*phase)
    base[:,:,2]-=.031*ease((t-.61)/.39)
    eye=np.array(pose['Back']@V((.008+side*.017,-.139,.028)))
    centre=eye+(base-eye)*(1.-np.maximum(0.,1.-t/.245)**1.66)[:,:,None]
    # The ribbon is a flat trim, even where the direction is nearly vertical.
    direction=np.gradient(centre[:,0],axis=0)
    axis=unit(np.cross(direction,[0.,1.,0.]))
    step=np.linalg.norm(direction,axis=1)
    curvature=np.linalg.norm(np.gradient(unit(direction),axis=0),axis=-1)/step.clip(1e-5)
    width/=(1.+(width*curvature[:,None]/.95)**4)**.25
    tilt=.55*np.sin(6.32*t-.77*phase)*weight
    axis=axis*np.cos(tilt)+np.array([0.,1.,0.])*np.sin(tilt)
    return centre+axis[:,None,:]*(.5*width*v)[:,:,None]


def ties(p,keys):
    cols=[-1.,-.87,-.862,-.72,-.71,-.36,.0,.36,.71,.72,.862,.87,1.]
    for side,name in ((1,'绿'),(-1,'金')):
        lines=[]
        for (f,pose),(_,panel) in zip(p.tracks,keys):
            strips=tie(f,pose,panel,side,cols)
            lines.append((f,strips))
        def dye(j,i):
            if i in (0,1,11,12):
                return BROWN
            if i in (2,3,9,10):
                return SUN
            if j in (32,33):
                return GOLD
            return blend(TEAL,JADE,.72-.25*np.cos(2*i)) if side==1 else blend(GOLD,SUN,.4)
        dress=Clay(mat='silk')
        dress.sheet(lines[0][1],dye)
        ob=dress.finish(p.group,'反弹 · 裙绦 '+name,p.materials)
        ob['dh_motion']=1
        ob.data['dh_grid']=[len(cols)-1,0]
        shape_keys(ob,[(f,v.reshape((-1,3))) for f,v in lines],'轻绦')


def skirt(p):
    rows,cols=GRID
    keys=[(f,fall(f,pose,rows,cols)) for f,pose in p.tracks]
    k=Clay(mat='dress')
    def dye(j,i):
        a=TAU*i/cols
        t=LEVELS[j]
        angle=14*a+1.33*np.sin(3*t)
        if j in (0,1,24,26,30,31,43,44,48):
            return BROWN
        if j in (25,45,46):
            return SUN
        if j in (32,33,41,42,47):
            return GOLD
        if 34<=j<=40:
            return blend(TEAL,JADE,.52+.39*np.sin(angle))
        base=blend('842c2e',CORAL,.36+.393*np.sin(angle)+.145*np.cos(7.*a))
        return blend(base,BROWN,.47*max(.0,np.cos(7.*a+.61*np.sin(3.*t)))**12)
    k.sheet(keys[0][1],dye,loop=True)
    k.faces=[face[::-1] for face in k.faces]
    ob=k.finish(p.group,'反弹 · 垂衣',p.materials)
    ob['dh_motion']=1
    ob.data['dh_grid']=[cols,1]
    shape_keys(ob,[(f,v.reshape((-1,3))) for f,v in keys],'逐褶')
    ties(p,keys)


def build(p):
    scarves(p)
    skirt(p)
