"""River skin on an actual surface. Sin/cos pairs support travelling waves without a Python handler."""
from math import sin,cos,pi,sqrt
import bpy,numpy as np
from meshkit import attach
from palette import finish
from pigments import Surface

# length in metres, azimuth from +x in degrees, peak amplitude, phase
MODES=[(2.401,-63,.0065,2.401),(1.476,19,.0044,.876),(.972,-111,.0031,3.97),
       (.812,144,.00165,.607),(.674,-48,.0019,-.873),(.522,-72,.00129,1.471),
       (.439,66,.00114,3.721),(.356,34,.000715,2.73)]
GRAVITY=9.81
CURRENT=-.112


def wavefield(x,y,seconds,modes=MODES):
    z=np.zeros_like(x,dtype='float32')
    for length,angle,amp,phase in modes:
        k=2*pi/length
        u=cos(angle*pi/180)*k
        v=sin(angle*pi/180)*k
        omega=sqrt(GRAVITY*k)+CURRENT*v
        z+=amp*np.sin(x*u+y*v+phase-omega*seconds)
    return z


def shader(m):
    a=Surface(m['water'])
    a.feed(a.bs,'Base Color',(.013,.052,.043,1))
    a.feed(a.bs,'Roughness',.052)
    a.feed(a.bs,'Metallic',.068)
    a.feed(a.bs,'IOR',1.333)
    a.feed(a.bs,'Specular IOR Level',.55)
    ripples=a.field(5.746,621,2,(.697,1.52,1),.106)
    fine=a.field(17.89,217,2,(.94,1.17,1),.264)
    bump=a.create('Bump',36,291)
    a.feed(bump,'Height',a.mix(ripples,fine,.182,-471,341))
    a.feed(bump,'Strength',.592)
    a.feed(bump,'Distance',.0058)
    a.feed(a.bs,'Normal',bump.outputs['Normal'])


def grid(g,m):
    # Samples concentrate in the wet corridor. Low frequency continues beyond the bend.
    x=np.r_[[-29.,-16.],np.linspace(-11.8,11.8,245),[16.,29.]]
    y=np.r_[[-50.,-26.,-23.],np.linspace(-21.,27.,727),[29.,33.,38.,46.,54.,62.,72.]]
    w,h=len(x),len(y)
    xx,yy=np.meshgrid(x,y)
    xyz=np.stack([xx,yy,wavefield(xx,yy,83/24)],axis=-1).astype('float32')
    mesh=bpy.data.meshes.new('河面 · 余波')
    mesh.vertices.add(h*w)
    mesh.vertices.foreach_set('co',xyz.ravel())
    ids=(np.arange(h*w,dtype='int32').reshape(h,w)[:-1,:-1]).reshape(-1,1)
    indices=ids+np.array([0,1,w+1,w],dtype='int32')
    n=len(ids)
    mesh.loops.add(n*4)
    mesh.loops.foreach_set('vertex_index',indices.ravel())
    mesh.polygons.add(n)
    mesh.polygons.foreach_set('loop_start',4*np.arange(n,dtype='int32'))
    mesh.polygons.foreach_set('use_smooth',np.ones(n,dtype=bool))
    mesh.materials.append(m['water'])
    mesh.update(calc_edges=True)
    ob=attach('河面 · 长短波',mesh,g)
    ob['sample_time']=83/24
    ob['grid_size']=[w,h]
    return ob


def river(g,m):
    shader(m)
    return grid(g,m)


def travel(ob,modes=MODES):
    """Real geometry, two spatial modes per frequency. No render handler or external cache."""
    from breeze import smooth
    xyz=np.empty(3*len(ob.data.vertices),dtype='float32')
    ob.data.vertices.foreach_get('co',xyz)
    xyz=xyz.reshape(-1,3)
    x,y=xyz[:,0].astype('float64'),xyz[:,1].astype('float64')
    xyz[:,2]=0.
    ob.data.vertices.foreach_set('co',xyz.ravel())
    ob.data.update()
    ob.shape_key_add(name='静水位',from_mix=False)
    for j,(length,angle,amp,phase) in enumerate(modes):
        k=2*pi/length
        v=k*sin(angle*pi/180)
        theta=x*k*cos(angle*pi/180)+y*v+phase
        omega=sqrt(GRAVITY*k)+CURRENT*v
        for label,spatial,offset in [('同相',np.sin(theta),0.),('正交',np.cos(theta),pi*.5)]:
            xyz[:,2]=spatial*amp
            key=ob.shape_key_add(name=f'{j+1} · {length} m · {label}',from_mix=False)
            key.slider_min=-1
            key.data.foreach_set('co',xyz.ravel())
            for f in range(0,170):
                key.value=cos(omega*(f-1)/24+offset)
                key.keyframe_insert('value',frame=f)
    smooth(ob.data.shape_keys)
    del ob['sample_time']
    ob['water_modes']=len(modes)
    ob['current_mps']=CURRENT
    ob['gravity']=GRAVITY
