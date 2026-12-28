"""Mineral body colours, scumbled pigment and distance tints for the world inside the wall."""
from math import sin,cos,pi
import bpy
from ..stage import sky,Mesh,V
from ..earth import linear,place,noise,curve

COLOURS = {
 'ink':'3f2325','black':'202b32','deep':'192e3a','blue':'244955','lake':'2d686a',
 'jade':'358779','green':'5c9f83','malachite':'8fb392','patina':'b0c8a6','foam':'d0deb3',
 'pine':'234f49','azure':'497f91','mist':'aec4ad','far':'7aa497','plum':'522c36',
 'dark':'612c27','wine':'853c2e','red':'b44932','coral':'d66840','rouge':'963a39',
 'peach':'da8064','pink':'eba589','rose':'f2c7a2','brown':'895238','umber':'905f42',
 'earth':'bd7d49','clay':'c9905c','amber':'dba356','gold':'efbb62','sun':'f3d58c',
 'ivory':'f7e5b9','white':'fff1c9','plaster':'e5be81','sky':'d4bb85','dust':'dfad77',
 'water':'345f63','rill':'42807b','shade':'244948','darkwater':'1f4044','skyline':'85b29c'
}
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
TWO=2*pi


def setup(sc):
    sc.view_settings.view_transform='Standard'
    sc.view_settings.look='None'
    sc.view_settings.exposure=0
    sky(sc,linear(COLOURS['sky']),1.).cycles.sampling_method='NONE'
    sc['dh_mural']=True
    sc['dh_palette']='赭石 · 石青 · 石绿 · 朱砂 · 蛤粉'


def paint(name,code,*,wash=True,flat=False):
    rgb=linear(code)
    m=bpy.data.materials.new('画中 · '+name)
    m.diffuse_color=(*rgb,1.)
    m['dh_color']=rgb
    m.use_nodes=True
    nt=m.node_tree
    nt.nodes.clear()
    emission=place(nt,'Emission',465,100)
    emission.inputs[0].default_value=(*rgb,1.)
    output=place(nt,'OutputMaterial',697,100)
    nt.links.new(emission.outputs[0],output.inputs['Surface'])
    m.cycles.emission_sampling='NONE'
    if wash:
        # A thin pigment wash swims with the stone or cloth, never with the camera.
        tc=place(nt,'TexCoord',-1000,126)
        # A broken wash over the ochre ground. The grain remains fixed on each
        # individual feather, petal or plank through all rigid-body animation.
        pitted=noise(nt,tc.outputs['Object'],43.8,2.66,-771,618,.695,.133)
        speckle=curve(nt,pitted,[(.254,linear('c78c62')),(.317,tuple(v*.793 for v in rgb)),
                      (.536,rgb),(.712,tuple(v*1.182 for v in rgb)),(.766,linear('edcf96'))],
                      -471,637,'矿粉与脱色')
        nt.links.new(speckle,emission.inputs[0])
        colour=noise(nt,tc.outputs['Object'],2.24,3.6,-766,146,.612,.155)
        range_=place(nt,'MapRange',-497,185,'罩染')
        range_.inputs['To Min'].default_value=.57
        range_.inputs['To Max'].default_value=1.32
        nt.links.new(colour,range_.inputs[0])
        if flat:
            nt.links.new(range_.outputs[0],emission.inputs[1])
        else:
            normal=place(nt,'NewGeometry',-825,-212)
            direction=place(nt,'VectorMath',-615,-185)
            direction.operation='DOT_PRODUCT'
            nt.links.new(normal.outputs['Normal'],direction.inputs[0])
            direction.inputs[1].default_value=(-.493,-.474,.73)
            grad=place(nt,'MapRange',-367,-165,'赋形')
            grad.inputs['From Min'].default_value=-1
            grad.inputs['To Min'].default_value=.69
            grad.inputs['To Max'].default_value=1.165
            nt.links.new(direction.outputs['Value'],grad.inputs['Value'])
            gain=place(nt,'Math',-77,0)
            gain.operation='MULTIPLY'
            nt.links.new(grad.outputs['Result'],gain.inputs[0])
            nt.links.new(range_.outputs[0],gain.inputs[1])
            nt.links.new(gain.outputs[0],emission.inputs[1])
    return m


class Palette(dict):
    def __init__(self,preview=False):
        super().__init__()
        self.preview=preview

    def __missing__(self,key):
        m=paint(key,COLOURS[key],wash=key not in ('ink','gold','white','black'),
                flat=key in ('sky','mist','far','skyline','water','darkwater','rill','shade'))
        self[key]=m
        return m


def path(k,pts,w,m,taper=.0,sides=4):
    """A physical stroke, narrow at the tip. No camera-facing card."""
    if taper:
        n=len(pts)-1
        w=[w*((1.-taper)+taper*max(0.,sin(pi*i/n))**.68) for i in range(n+1)]
    k.tube(pts,w,m,sides,False,False)


def thread(k,points,r,ink,highlight,offset=Z):
    path(k,points,r,ink,.18,6)
    path(k,[V(p)+offset*(r*.691) for p in points],r*.51,highlight,.33,4)


def beads(k,a,b,n,r,m):
    a,b=V(a),V(b)
    for i in range(n):
        k.ball(a.lerp(b,(i+.5)/n),(r,r,r),m,6,4)


def ease(x):
    a=max(0.,min(1.,x))
    return a*a*(3-2*a)


def bez(points,count=18):
    a,b,c,d=(V(v) for v in points)
    return [a*(1-t)**3+b*(3*t*(1.-t)**2)+c*(3*t*t*(1.-t))+d*t**3
            for t in [i/count for i in range(count+1)]]
