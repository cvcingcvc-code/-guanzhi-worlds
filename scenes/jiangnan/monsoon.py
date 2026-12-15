"""Light banks and depth-based haze used only for the water town."""
import bpy
from lightstudy import sky,fog
from meshkit import lamp,group

PRESETS={
    'jade':dict(key='Jade',sky=(.237,.35,.387),elevation=23.16,azimuth=141.1,
        direct=(1.,.85,.693),power=1.652,size=29.,EV=.503,
        high=(.111,.231,.278),horizon=(.769,.866,.846),depth=.0175,roll=63.65,veil=(.536,.708,.73)),
    'indigo':dict(key='Indigo',sky=(.129,.209,.293),elevation=21.73,azimuth=-127.7,
        direct=(.847,.938,1.),power=1.321,size=28.46,EV=.539,
        high=(.064,.137,.214),horizon=(.783,.72,.58),depth=.0181,roll=47.391,veil=(.277,.489,.57)),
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
