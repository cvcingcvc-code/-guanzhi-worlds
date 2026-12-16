"""Localized wave packets. Packed linear fields drive Z displacements on the stream mesh."""
from math import pi,cos,sin,atan2
import numpy as np
import bpy
from meshkit import attach,V
from breeze import smooth
from .voyage import SPEED,route

def fade(x):
    v=np.clip(x,0,1)
    return v*v*(3.-2*v)


def stamp(name,driver,river,half,kernel,shape=(352,512),strength=.128):
    w,h=shape
    x,y=np.meshgrid(half[0]*(np.arange(w)+.5-w/2)*2/w,half[1]*(np.arange(h)+.5-h/2)*2/h)
    z=kernel(x,y)
    edge=fade((1-abs(x)/half[0])/.09)*fade((1-abs(y)/half[1])/.08)
    z*=edge
    if np.abs(z).max()>=strength*.5:raise ValueError('Wave packet will clip')
    rgba=np.full((h,w,4),1.,dtype='float32')
    rgba[:,:,:3]=(.5+z/strength)[:,:,None]
    im=bpy.data.images.new(name,width=w,height=h,float_buffer=True,alpha=True)
    im.colorspace_settings.name='Non-Color'
    im.pixels.foreach_set(rgba.ravel())
    im.update()
    im.pack()
    texture=bpy.data.textures.new(name,'IMAGE')
    texture.image=im
    texture.extension='EXTEND'
    texture.use_mipmap=False
    driver.scale=(*half,1.)
    displace=river.modifiers.new(name,'DISPLACE')
    displace.texture=texture
    displace.texture_coords='OBJECT'
    displace.texture_coords_object=driver
    displace.direction='Z'
    displace.mid_level=.5
    displace.strength=strength
    driver['maximum_m']=float(z.max())
    driver['minimum_m']=float(z.min())
    driver['dimensions_m']=[2*half[0],2*half[1]]
    driver['source']='original scalar height data, metres, linear'
    return displace


def leading(x,y):
    d=2.817-y
    u=np.maximum(0,d)
    dist=abs(x)-.153-.535*(1.-np.exp(-1.47*u))-.326*u
    peak=np.exp(-((dist+.03)/.134)**2)-.531*np.exp(-((dist+.247)/.143)**2)
    after=.314*np.cos(11.8*(dist+.51))*np.exp(-((dist+.528)/.43)**2)
    edge=fade((d+.154)/.334)*fade((5.12-d)/2.88)
    return .0217*(peak+after)*edge


def transom(x,y):
    d=1.617-y
    r=np.hypot(x,d*.478)
    q=abs(x)-.554-.269*d
    crest=np.cos(12.7*q)*np.exp(-((q+.122)/.445)**2)
    centre=np.cos(16.48*(r+.271*d))*np.exp(-(x/.672)**2)
    return (.0126*crest+.0095*centre)*fade((d+.77)/1.43)*fade((4.73-d)/3.69)


def build(sc):
    water=sc.objects['河面 · 长短波']
    g=water.users_collection[0]
    root=sc.objects['乌篷 · 船体轴']
    leading_edge=attach('首波 · 随船艏',None,g)
    leading_edge.parent=root
    stamp('首波 · 劈水',leading_edge,water,(3.278,3.368),leading)
    tail=attach('尾迹 · 缓转',None,g)
    place_trail(root,tail)
    stamp('尾波 · 两翼',tail,water,(2.543,3.637),transom,(304,412))


def place_trail(root,tail):
    # A retarded heading keeps the back of the packet closer to the historical course.
    length,data=route()
    offset=root['arc_offset_m']
    for f in range(0,170):
        t=(f-84)/24
        s=offset+SPEED*t+.019*sin(4.911*t)
        w=np.array([np.interp(s,length,v) for v in data])
        yaw=w[2]
        ax=np.array([-sin(yaw),cos(yaw)])
        stern=w[:2]-2.46*ax
        prev=np.array([np.interp(s-1.61,length,v) for v in data])
        back=prev[:2]-2.46*np.array([-sin(prev[2]),cos(prev[2])])
        flow=(stern-back)/np.linalg.norm(stern-back)
        direction=.691*ax+.309*flow
        direction/=np.linalg.norm(direction)
        tail.location=(*list(stern-1.617*direction),0)
        tail.rotation_euler.z=pi+atan2(direction[0],-direction[1])
        tail.keyframe_insert('location',frame=f)
        tail.keyframe_insert('rotation_euler',index=2,frame=f)
    smooth(tail)


def wash(x,y):
    radial=np.hypot(x*(1.-.13*y),y*1.14)
    ripples=.0128*np.cos(16.88*radial-.32*x)*np.exp(-((radial-.268)/.283)**2)
    hollow=-.014*np.exp(-(x*x+y*y)/.0156)
    return ripples+hollow


def paddle(sc,update=False):
    """Rotate a compact pressure patch at the intersection of the actual sweep and calm water."""
    from mathutils import Euler,Matrix
    from .ferryman import PIN,staff
    from .scull import phase
    water=sc.objects['河面 · 长短波']
    root=sc.objects['乌篷 · 船体轴']
    if update:
        mod=water.modifiers['橹花 · 入水']
        driver=mod.texture_coords_object
    else:
        driver=attach('橹花 · 水线',None,water.users_collection[0])
        mod=stamp('橹花 · 入水',driver,water,(.856,.856),wash,(104,104),.067)
    curves=root.animation_data.action.fcurves
    def data(prop,f):
        return [curves.find(prop,index=i).evaluate(f) for i in range(3)]
    for f in range(0,170):
        r=Euler(data('rotation_euler',f),'XYZ').to_matrix()
        angle,yaw,twist=phase(f)
        pin=V(data('location',f))+r@PIN
        axis=r@Matrix.Rotation(yaw,3,'Z')@(staff(1)-PIN)
        entry=pin-axis*pin.z/axis.z
        driver.location=entry
        driver.rotation_euler.z=data('rotation_euler',f)[2]+yaw
        driver.keyframe_insert('location',frame=f)
        driver.keyframe_insert('rotation_euler',frame=f,index=2)
        mod.strength=.065*(.654+.593*cos(angle)**2)
        mod.keyframe_insert('strength',frame=f)
    smooth(driver)
    smooth(water)


def restation(sc,offset):
    from .voyage import set_boat
    set_boat(sc,offset)
    place_trail(sc.objects['乌篷 · 船体轴'],sc.objects['尾迹 · 缓转'])
    paddle(sc,update=True)
