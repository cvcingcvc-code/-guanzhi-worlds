"""Leafless elms. Distant branch frost follows the normal, foreground snow has volume."""
import bpy
from meshkit import V, Mesh, group, Z, X, Y
from garden import tree
from pigments import Surface
from palette import finish
from drifts import bank

def elm(far):
    m=finish('远林覆霜' if far else '榆树皮',(.072,.046,.029),.8)
    a=Surface(m)
    stripe=a.field(7.19,661,6,(1,1,.166),.725)
    lichen=a.field(3.1,261,4,(.58,1,1),.247)
    flakes=a.field(49,-156,5,(1,1,.461),.401)
    tone=a.ramp(stripe,[(.345,(.011,.009,.007)),(.673,(.141,.097,.06)),
                        (.472,(.057,.036,.022))],-689,671)
    crust=a.ramp(lichen,[(.569,(.02,)*3),(.705,(.736,)*3)],-695,289)
    col=a.mix(tone,(.12,.133,.084,1),crust,-335,565)
    ridges=a.mix(stripe,flakes,.28,-278,-264)
    if far:
        normal=a.create('SeparateXYZ',-872,-583)
        a.feed(normal,0,a.geo.outputs['Normal'])
        dot=a.math('MULTIPLY',a.math('ADD',normal.outputs[2],lichen,-637,-432),.5,-427,-493)
        mask=a.ramp(dot,[(.566,(0,)*3),(.642,(1,)*3)],-219,26,'积雪 · 仰面')
        col=a.mix(col,(.689,.741,.824,1),mask,138,542)
    a.complete(col,ridges,stripe,.84,.048,.734)
    return m

def plant(sc):
    tree_mats={'bark':elm(False),'snow':bpy.data.materials['snow']}
    distant=elm(True)
    forest=bpy.data.collections['07 · 冬林']
    for mesh in set(o.data for o in forest.objects):
        mesh.materials[0]=distant
    beds=group('21 · 院中冬榆')
    locations=((-44.239,-55.13,1.314,79,1),(-50.542,-59.197,.886,351,-1),
               (36.9,-62.18,1.046,42,1),(39.62,-58,1.46,167,-1),
               (-35.25,-182.19,1.126,589,-1),(47.24,-174.57,1.591,902,1))
    drifts=Mesh()
    for x,y,height,seed,mirror in locations:
        tree(beds,tree_mats,(x,y,-.022),height,seed,mirror)
        bank(drifts,tree_mats['snow'],(x-1.64,y-.25,.024),(x+2.826,y+.58,.024),
             1.42*height,.379*height,seed*.264,9)
    drifts.finish('树根风积',beds)
    bpy.data.collections['06 · 尺度参照'].hide_render=True
