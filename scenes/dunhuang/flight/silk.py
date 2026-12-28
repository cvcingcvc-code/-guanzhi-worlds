"""Baked flowing panels. The wind moves +X. Cross-sections follow articulated legs."""
from math import pi
import numpy as np
from .form import (V, Y, Z, TAU, Clay, blend, GOLD, LIGHT, JADE, TEAL, BLUE, CELADON, RED,
                   RUBY, CORAL, CREAM)
from .pose import (HIP, WAIST, FEMUR, KNEE, ANKLE, TOE, SHOULDER, ELBOW, FRAMES, matrices,
                   lift, wave, signal, deep)


def unit(vec):
    return vec/np.linalg.norm(vec,axis=-1,keepdims=True).clip(1e-12)


def ease(x):
    t=x.clip(0.,1.)
    return t*t*(3-2*t)


def cubic(points, parameters):
    a=np.asarray(points)
    t=np.clip(parameters,0.,1.)*(len(a)-1)
    i=np.minimum(t.astype(int),len(a)-2)
    u=(t-i).reshape((-1,)+(1,)*(a.ndim-1))
    p0,p1,p2,p3=a[np.maximum(0,i-1)],a[i],a[i+1],a[np.minimum(i+2,len(a)-1)]
    return p1+(p2-p1)*ease(u)+.5*u*(1.-u)*((p2-p0)*(1.-u)-(p3-p1)*u)


def fabric(g,root,name,materials,frames,draw,*,closed=False):
    """An absolute key block every six frames. No scripts or caches on reopen."""
    shape=frames[0]
    m,n,_=shape.shape
    weave=Clay(mat='silk')
    for j in range(m):
        for i in range(n):
            dye,tag=draw(j,i)
            weave.vertex(shape[j,i],dye)
            if j and (i or closed):
                k=(i-1)%n
                face=((j-1)*n+k,(j-1)*n+i,j*n+i,j*n+k)
                if tag=='silk':
                    tag='damask' if closed else 'silkroad'
                weave.face(face[::-1] if closed else face,tag)
    ob=weave.finish(g,name,materials,root=root)
    # UV islands break only at the seam. Keep u unwrapped through the last face.
    uv=ob.data.uv_layers.new(name='绣线')
    for poly in ob.data.polygons:
        seam=closed and any(idx%n==n-1 for idx in poly.vertices) and any(idx%n==0 for idx in poly.vertices)
        for idx in poly.loop_indices:
            j,i=divmod(ob.data.loops[idx].vertex_index,n)
            if closed:
                u=(n if seam and i==0 else i)*14/n
                v=j/(m-1)
            else:
                u=j*13/(m-1)
                v=i/(n-1)
            uv.data[idx].uv=(u,v)
    ob.shape_key_add(name='壁上 · 初色',from_mix=False)
    keys=ob.data.shape_keys
    keys.use_relative=False
    for j,(f,motion) in enumerate(zip(FRAMES,frames)):
        if j:
            key=ob.shape_key_add(name=f'风 · {f:03}',from_mix=False)
            key.data.foreach_set('co',np.asarray(motion,dtype='f').ravel())
        else:
            key=keys.key_blocks[0]
        key.interpolation='KEY_CARDINAL'
        keys.eval_time=key.frame
        keys.keyframe_insert('eval_time',frame=f)
    for fc in keys.animation_data.action.fcurves:
        for k in fc.keyframe_points:
            k.interpolation='LINEAR'
    return ob


def hem(f,bones,m,n):
    """Build the pleats around the envelope of two different leg tracks."""
    q=wave(f)
    amount=lift(f)
    joint={}
    for side in ('R','L'):
        joint[side]=np.array([bones[k+'.'+side] @ p[side] for k,p in
                              (('Thigh',FEMUR),('Calf',KNEE),('Ankle',ANKLE),('Ankle',TOE))])
    hip,waist=[np.array(bones['Pelvis'] @ p) for p in (HIP,WAIST)]
    t=np.linspace(0.,1.,m)[:,None]
    a=np.arange(n)[None,:]*TAU/n
    flutter=amount*np.sin(3*q-7*t+a*2)
    shiver=.009*np.sin(5*a+q)+.012*flutter
    x=(1-t)*(waist[0]-.016)+t*(.621+.056*np.sin(a-1.29)+shiver)
    # The skirt falls away from the girdle and then widens over the knees.
    turn=np.sin(a)*.085*(1.-ease((t-.007)/.39))
    x+=turn
    near,far=joint['L'],joint['R']
    def centre(track):
        xx=track[:,0]
        # Smooth corners over the knee, preserving volume on compression.
        return tuple(sum(np.interp(x+b,xx,track[:,k]) for b in (-.073,0.,.073))/3.
                     for k in (1,2))
    ny,nz=centre(near)
    fy,fz=centre(far)
    gy,gz=(ny+fy)*.5,(nz+fz)*.5
    waist_fade=ease((t-.04)/.34)
    y_c=waist[1]*(1-waist_fade)+gy*waist_fade
    z_c=(waist[2]+.013-.51*t)*(1-waist_fade)+gz*waist_fade
    # Twisted folds use the same material coordinates on all keys.
    phi=14*a+3.1*np.sin(t*pi)+.9*flutter
    fold=np.sin(phi)+.47*np.sin(phi*2+.74)+.24*np.cos(3*phi)
    crease=fold*(.002+.011*ease(t*1.44))
    height=.101*(1-waist_fade)+(.146+np.abs(nz-fz)*.5+.023*t)*waist_fade
    width=.121*(1-waist_fade)+(.184+np.abs(ny-fy)*.46+.023*t)*waist_fade
    swell=ease(t/.13)*(1.-ease((t-.19)/.33))
    width+=.047*swell+.022*swell*np.maximum(-np.cos(a),0.)**2
    height+=.049*swell+.025*swell*np.maximum(-np.sin(a),0.)**2
    z_c+=.019*swell
    y=y_c-(width+crease)*np.cos(a)-.040*np.sin(a)*waist_fade
    z=z_c+(height+crease)*np.sin(a)-.019*waist_fade+.022*flutter*t**2
    return np.stack((x,y,z),axis=-1)


def skirt(g,root,materials,tracks):
    m,n=74,112
    def dye(j,i):
        if j in (6,7,47,48,59,60,70,71,73):
            return (GOLD,'gold')
        if 60<j<70:
            return (RED if (i//4)%2 else RUBY,'silk')
        if j>70:
            return (CREAM,'gold')
        if j<6:
            return (RUBY,'silk')
        a=TAU*i/n
        t=j/(m-1)
        phi=14*a+3.1*np.sin(t*pi)
        if 48<j<59:
            return (BLUE,'silk')
        return (blend(BLUE,JADE,.39+.36*np.sin(phi+.5)+.14*np.sin(3*a+t*5)),'silk')
    return fabric(g,root,'持莲 · 十四褶长裙',materials,
                  [hem(f,track,m,n) for f,track in tracks],dye,closed=True)


# Three distinct planes keep the folds separated on the camera orbit. The
# scarf behind the nape, the sleeve train and the girdle streamer have their
# own stiffness, wave speed and fall. Distances and sag are in metres.
STREAMS = {
    '绯霞': (
        'Heart', V((-.286,.028,.331)),
        [(-.269,.17,.416),(-.178,.225,.591),(.076,.265,.655),
         (.313,.24,.532),(.517,.168,.441),(.675,.122,.483),
         (.82,.178,.600),(1.085,.258,.558),(1.304,.324,.454),
         (1.491,.273,.425)],
        .116, 1.13, .11, (RUBY,'e54125','ff9755')),
    '碧烟': (
        'Upper.R', SHOULDER['R'].lerp(ELBOW['R'],.615)-Y*.046-Z*.008,
        [(-.548,-.092,-.118),(-.483,-.173,-.244),(-.259,-.272,-.306),
         (-.048,-.348,-.178),(.228,-.389,-.217),(.490,-.398,-.377),
         (.735,-.347,-.433),(.976,-.203,-.336),(1.101,-.089,-.188),
         (1.262,.014,-.117),(1.563,.06,-.234)],
        .083, 1.63, .081, (BLUE,TEAL,CELADON)),
    '檀金': (
        'Spine', V((-.081,-.107,-.019)),
        [(.001,-.230,.034),(.21,-.296,.106),(.378,-.295,.165),
         (.495,-.301,.219),(.635,-.321,.149),(.726,-.312,.030),
         (.859,-.279,-.109),(1.051,-.210,-.034),(1.11,-.134,.124),
         (1.049,-.224,.198),(.945,-.307,.129)],
        .049, 1.34, .060, ('b6441c',CORAL,LIGHT))
}


def ribbon(f,track,description,m,n):
    bone,origin,knots,width,speed,sag,palette=description
    pin=np.array(track[bone] @ origin)
    t=np.linspace(0.,1.,m)
    s=np.linspace(-1.,1.,n)
    k=wave(f)
    a=lift(f)
    rest=cubic([np.array(origin)]+knots,t)
    # Pulse travels from the pinned edge; stronger at the unrestrained tip.
    pulse=speed*2.24*k-t*8.6+.4
    flutter=speed*3.8*k-t*17.4
    move=ease(t*5)*(.42+t*.66)
    rest+=(pin-np.array(origin))*(1.-ease(t/.36))[:,None]
    rest[:,0]+=move*(np.sin(pulse+.71)*.056*a+.087*a)
    rest[:,1]+=move*np.cos(pulse*.73)*.048*a
    rest[:,2]+=move*(np.sin(pulse)*.09+.016*np.sin(flutter))*a-sag*t*t*(1.-.57*a)
    if bone=='Heart':
        wind=max(0.,signal(f)-a)
        ripple=wind*ease((t-.14)/.34)
        # Lift the unrestrained end towards the window in world metres.
        # Compensate for the shallow depth of the relief on early frames.
        rest[:,1]-=ripple*(.163+.056*np.sin(11.*t-2.*k))/deep(f)
        rest[:,2]+=ripple*(.072*np.sin(10.*t-3.4*k)+.052)
    tangent=unit(np.gradient(rest,axis=0))
    edge=unit(np.cross(tangent,np.array([0.,1.,0.])))
    if bone=='Spine':
        # Transport the cross-section round the last turn. The simple facing
        # frame becomes singular where the tangent points down the Y axis.
        for j in range(94,m):
            a0,a1=tangent[j-1],tangent[j]
            e=edge[j-1]
            edge[j]=e-(e @ a1)/(1.+a0 @ a1)*(a0+a1)
    across=np.cross(edge,tangent)
    # Phase keeps advancing as the wind dies. Changing the phase speed
    # during the return would reverse the entire roll in the final seconds.
    def twist(phase):
        return 1.04*np.sin(12.5*t+2.1*speed+phase*2.)+.46*np.sin(23.*t-round(speed*2.)*phase)
    amount=signal(f) if bone=='Heart' else a
    roll=twist(.0)*(1.-amount)+twist(k)*amount
    vector=edge*np.cos(roll)[:,None]+across*np.sin(roll)[:,None]
    normal=unit(np.cross(tangent,vector))
    breathing=np.sin(5.*t)*(1.-amount)+np.sin(5.*t+k)*amount
    broad=width*.5*(.81+.15*np.cos(11.*t+2.)+.11*breathing)
    broad*=.42+.58*ease(t/.10)
    broad*=1.-.975*ease((t-.842)/.158)
    if bone=='Spine':
        # Keep the selvedge within the local radius of curvature so it cannot
        # turn through itself when a gust tightens the loop.
        step=np.linalg.norm(np.gradient(rest,axis=0),axis=-1)
        curvature=np.linalg.norm(np.gradient(tangent,axis=0),axis=-1)/step.clip(1.e-5)
        broad/=(1.+(broad*curvature/.58)**4)**.25
    flutter=np.cos(t[:,None]*8)*(1.-amount)+np.cos(t[:,None]*8-k*2)*amount
    folds=.18*(1.-s*s)[None,:]+.049*np.cos(2.*pi*s[None,:]+2.6*flutter)
    return (rest[:,None,:]+broad[:,None,None]*(s[None,:,None]*vector[:,None,:]+
                                               folds[:,:,None]*normal[:,None,:]))


def streamers(g,root,materials,tracks):
    m,n=148,15
    for name,description in STREAMS.items():
        low,high,light=description[-1]
        def pigment(j,i):
            t=(i-.5)/(n-1)
            if i in (1,14):
                return (GOLD,'gold')
            if i in (2,13):
                return (low,'silk')
            if i in (4,11):
                return (light,'silk')
            return (blend(high,light,.12+.42*t+.19*np.sin(.26*j+pi*t)),'silk')
        fabric(g,root,'披帛 · '+name,materials,
               [ribbon(f,track,description,m,n) for f,track in tracks],pigment)


def sew(group,materials,root):
    tracks=[(f,matrices(f)) for f in FRAMES]
    skirt(group,root,materials,tracks)
    streamers(group,root,materials,tracks)
