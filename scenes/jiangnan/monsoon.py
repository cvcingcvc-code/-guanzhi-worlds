"""Light banks and depth-based haze used only for the water town."""
import bpy
from lightstudy import sky,fog
from meshkit import lamp,group

PRESETS={
    'pearl':dict(key='Pearl',sky=(.355,.469,.547),elevation=29.87,azimuth=156.4,
        direct=(1.,.831,.633),power=2.254,size=21.,EV=.651,
        high=(.167,.315,.356),horizon=(.85,1.011,.98),depth=.0342,roll=36.12,veil=(.629,.791,.797)),
}


def light(sc,mats,day,settings):
    w=PRESETS[settings.get('sky','pearl')].copy()
    sky(sc,w,day)
    # The sky dome influences the reflected view of the canal as well as the camera.
    tree=sc.world.node_tree
    mix=next(n for n in tree.nodes if n.type=='MIX_RGB' and n.location.x==677)
    path=next(n for n in tree.nodes if n.type=='LIGHT_PATH')
    node=tree.nodes.new('ShaderNodeMath')
    node.operation='MAXIMUM'
    node.location=(447,424)
    tree.links.new(path.outputs['Is Camera Ray'],node.inputs[0])
    tree.links.new(path.outputs['Is Glossy Ray'],node.inputs[1])
    tree.links.new(node.outputs[0],mix.inputs[0])
    fog(sc,w,5.86)
    settings.update(weather=w,cut=5.86)
