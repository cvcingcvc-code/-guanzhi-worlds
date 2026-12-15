"""Finite cloud cells tied to the world. Seeds, wind and camera poses are saved for every take."""
import math
import random
import numpy as np
from meshkit import bpy, V, X, Y, Z, TAU, Mesh, group, cos, sin
from palette import finish

def advect(t,layer,gust,phi):
    # Slight phase differences between layers prevent repeated vertical stacks.
    return V((gust*(.276+.046*layer)*t+.34*sin(.86*t+phi)+.087*sin(1.92*t+phi),
              -.143*t+.314*cos(1.137*t+phi),-(.745+.076*layer)*t+.066*cos(1.84*t+phi)))

def passes(sc,density,key,nframes,fps,shutter,scale=1.0):
    if density<=0:return
    cam=sc.camera
    path=[]
    base=sc.frame_current
    for frame in sorted(set(list(range(1,nframes+1,max(1,round(fps/5))))+[nframes])):
        sc.frame_set(frame)
        bpy.context.view_layer.update()
        path.append(((frame-1)/fps,cam.matrix_world.copy()))
    sc.frame_set(base)
    c=group('28 · 飞雪 · '+cam.name)
    bright=.394 if key=='Twilight' else .893
    levels=[finish('飘雪 · '+cam.name+str(i),(.911,.947,1.),.717,bright*k) for i,k in enumerate([.673,1.031,1.66])]
    rng=random.Random(5829)
    extent=18/cam.data.lens
    unit=cam.data.lens/36
    gust={'Squall':2.378,'Sun':.791,'Twilight':1.164}.get(key,1.52)
    first=path[0][1]
    inv=first.inverted()
    limits=[(1.34,8.5,36),(8.5,28,283),(28,67,1152)]
    for layer in range(11):
        phi=rng.random()*TAU
        mesh=Mesh()
        def travel(t):
            return advect(t,layer,gust,phi)-advect(0,layer,gust,phi)
        # Envelope of the moving camera frustum swept backwards through this layer's wind.
        # Generate once, no replenishment or reassignment between adjacent frames.
        for close,far,count in limits:
            corners=[]
            for t,mat in path:
                drift=travel(t)
                for d in close,far:
                    for x in (-1,1):
                        for y in (-1,1):
                            corners.append(inv@((mat@V((extent*x*d*1.075,extent*y*d*.607,-d)))-drift))
            lo,hi=np.min(corners,axis=0),np.max(corners,axis=0)
            # The closest pass selects one radial band, even across a long dolly.
            volume=np.prod(hi-lo)
            screen=(2*extent)**2*.5625*(far**3-close**3)/3
            amount=round(count*density*volume/screen/11)
            # Thin cells farther away. Travel through the swept shell is continuous.
            for i in range(amount):
                point=first@V(tuple(rng.uniform(a,b) for a,b in zip(lo,hi)))
                visible=False
                closest=1e6
                for t,mat in path:
                    rel=mat.inverted()@(point+travel(t))
                    closest=min(closest,rel.length)
                    d=-rel.z
                    if abs(rel.x)<extent*d*1.14 and abs(rel.y)<extent*d*.67:
                        visible=True
                if not visible or not close<=closest<far:continue
                if point.z<0 or (point.y>-21.262 and abs(point.x)<36.291 and point.z<21):continue
                r=rng.uniform(.0014,.00617)
                if rng.random()<.034:r*=1.485
                r=min(r*scale,closest*.00235*min(scale,1.126))
                # Hexahedral grains elongated only for the static shutter study.
                v=(travel(.01)-travel(0)).normalized()*max(r*1.18,(.0109 if not shutter else 0.))
                u=V((cos(phi),sin(phi),0))
                b=u.cross(v).normalized()
                a=v.cross(b).normalized()
                start=len(mesh.v)
                mesh.v.extend(tuple(point+offset) for offset in (a*r,b*r,-a*r,-b*r,v,-v))
                m=rng.choices(levels,weights=[1,4,1])[0]
                for j in range(4):
                    l=start+(j+1)%4
                    mesh.face((start+j,l,start+4),m,True)
                    mesh.face((start+j,start+5,l),m,True)
        if not mesh.v:continue
        ob=mesh.finish('雪阵 '+str(layer+1),c,center=False)
        ob['weather']=True
        ob['wind']=gust
        ob['phase']=phi
        ob['count']=len(mesh.v)//6
        ob.visible_shadow=ob.visible_diffuse=ob.visible_glossy=ob.visible_transmission=False
        if nframes>1:
            for frame in sorted(set(range(-2,nframes+8,6))|{1,nframes,nframes+3}):
                ob.location=travel((frame-1)/fps)
                ob.keyframe_insert('location',frame=frame)
            for fc in ob.animation_data.action.fcurves:
                for kf in fc.keyframe_points:
                    kf.interpolation='BEZIER'
                    kf.handle_left_type=kf.handle_right_type='AUTO_CLAMPED'
    sc.frame_set(base)
    return c

def layer(sc,cell,opts):
    """Trace the same 3D grains over transparency in a separate Cycles scene.
    Average distance is weighted by subpixel coverage, independent of the mist pass.
    """
    if cell is None:return
    key=sc.camera.name
    aux=bpy.data.scenes.new('雪粒通道 · '+key)
    aux.render.engine='CYCLES'
    aux.cycles.device='CPU'
    aux.cycles.max_bounces=0
    aux.cycles.samples=24
    aux.cycles.use_denoising=False
    aux.cycles.use_adaptive_sampling=False
    aux.cycles.seed=sc.cycles.seed
    aux.render.film_transparent=True
    aux.render.use_persistent_data=True
    aux.render.use_compositing=False
    aux.render.threads_mode='FIXED'
    aux.render.threads=4
    aux.render.resolution_percentage=100
    aux.render.resolution_x=sc.render.resolution_x
    aux.render.resolution_y=sc.render.resolution_y
    aux.render.fps=sc.render.fps
    aux.frame_start=sc.frame_start
    aux.frame_end=sc.frame_end
    aux.render.use_motion_blur=bool(opts.blur)
    if opts.blur:
        aux.render.motion_blur_shutter=opts.blur
    aux.collection.children.link(cell)
    sc.collection.children.unlink(cell)
    aux.collection.objects.link(sc.camera)
    aux.camera=sc.camera
    distance=aux.view_layers[0].aovs.add()
    distance.name='Travel'
    distance.type='VALUE'
    intensity={'Twilight':.789,'Squall':1.272,'Sun':1.627}.get(opts.sky,1.193)
    for m in set(m for ob in cell.objects for m in ob.data.materials):
        mat=m.node_tree
        mat.nodes.clear()
        out=mat.nodes.new('ShaderNodeOutputMaterial')
        out.location=421,88
        scatter=mat.nodes.new('ShaderNodeEmission')
        scatter.location=38,88
        scatter.inputs[0].default_value=(.832,.922,1,1)
        scatter.inputs[1].default_value=intensity*([.754,1.026,1.382][int(m.name[-1])])
        mat.links.new(scatter.outputs[0],out.inputs['Surface'])
        view=mat.nodes.new('ShaderNodeCameraData')
        view.location=35,-149
        length=mat.nodes.new('ShaderNodeOutputAOV')
        length.location=421,-146
        length.aov_name='Travel'
        mat.links.new(view.outputs['View Distance'],length.inputs['Value'])
    sc.view_layers[0].use_pass_z=True
    aux.view_layers[0].update_render_passes()
    tree=sc.node_tree
    base=next(n for n in tree.nodes if n.type=='R_LAYERS')
    end=next(n for n in tree.nodes if n.type=='COMPOSITE')
    end.location=(1623,88)
    premist=end.inputs[0].links[0].from_socket
    snow=tree.nodes.new('CompositorNodeRLayers')
    snow.location=(406,-461)
    snow.scene=aux
    snow.layer=aux.view_layers[0].name
    def op(name,p,q,x,y):
        node=tree.nodes.new('CompositorNodeMath')
        node.operation=name
        node.location=x,y
        tree.links.new(p,node.inputs[0])
        tree.links.new(q,node.inputs[1])
        return node.outputs[0]
    depth=op('DIVIDE',snow.outputs['Travel'],snow.outputs['Alpha'],743,-516)
    near=op('LESS_THAN',depth,base.outputs['Depth'],989,-275)
    over=tree.nodes.new('CompositorNodeAlphaOver')
    over.location=1278,87
    tree.links.new(near,over.inputs[0])
    tree.links.new(premist,over.inputs[1])
    tree.links.new(snow.outputs['Image'],over.inputs[2])
    tree.links.new(over.outputs[0],end.inputs[0])
    aux.frame_set(sc.frame_current)
    sc['aux_scene']=aux.name


def soften(sc):
    """Integrate the subpixel coverage of snow only, after testing scene depth."""
    tree=sc.node_tree
    compositor=next(n for n in tree.nodes if n.type=='COMPOSITE')
    over=next(n for n in tree.nodes if n.type=='ALPHAOVER')
    near=over.inputs[0].links[0]
    raw=over.inputs[2].links[0]
    apply=tree.nodes.new('CompositorNodeSetAlpha')
    apply.mode='APPLY'
    apply.label='以实景遮挡雪层'
    apply.location=1218,-318
    tree.links.new(raw.from_socket,apply.inputs['Image'])
    tree.links.new(near.from_socket,apply.inputs['Alpha'])
    tree.links.remove(near)
    over.inputs[0].default_value=1.
    blur=tree.nodes.new('CompositorNodeBlur')
    blur.name='Snow footprint'
    blur.label='仅平滑雪片的覆盖率'
    blur.filter_type='GAUSS'
    blur.location=1420,-211
    blur.inputs['Size'].default_value=(2.2,2.2)
    tree.links.new(apply.outputs[0],blur.inputs['Image'])
    over.location=1660,88
    compositor.location=1927,88
    tree.links.new(blur.outputs['Image'],over.inputs[2])
