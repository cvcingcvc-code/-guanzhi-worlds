"""Camera A still study. Static snow in actual 3D space, optional in the .blend."""
from random import Random
from meshkit import *

def flurry(sc):
    g=group('08 · A 雪幕预览 · 静态')
    rng=Random(8954)
    camera=bpy.data.objects['A']
    material=bpy.data.materials.new('Ice scatter')
    material.diffuse_color=(.95,.971,1,1)
    material.use_nodes=True
    bs=material.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=material.diffuse_color
    bs.inputs['Emission Color'].default_value=(.91,.956,1,1)
    bs.inputs['Emission Strength'].default_value=.79
    # Tapered strokes approximate a short exposure. No motion is claimed.
    for j,(near,far,count) in enumerate([(6,17,146),(17,58,1192),(58,155,4580)]):
        mesh=Mesh()
        for k in range(count):
            d=rng.uniform(near,far)
            half=d*18/camera.data.lens
            p=camera.matrix_world@V((half*rng.uniform(-1.1,1.1),half*.5625*rng.uniform(-1.07,1.07),-d))
            radius=rng.uniform(.0014,.00575)
            v=V((rng.uniform(.09,.45),rng.uniform(-.12,.12),-1))*rng.uniform(.0045,.018)
            mesh.tube([p-v,p,p+v],[radius*.36,radius,radius*.22],material,4)
        ob=mesh.finish('雪幕 %d'%(j+1),g)
        ob['weather']=True
        ob.hide_render=True
        ob.hide_viewport=True
        ob.visible_shadow=False
