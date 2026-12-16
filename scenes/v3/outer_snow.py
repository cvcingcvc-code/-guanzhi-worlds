"""A broken snow edge on remote roofs and finer glaze lines for the middle distance."""
import bpy
from pigments import Surface
from math import tau

def powder():
    a=Surface(bpy.data.materials['powder'])
    swirls=a.field(.206,859,6,(.849,1,1.573),.748)
    crumbs=a.field(2.198,433,5,(1,.721,1),.751)
    crystal=a.field(38.56,-96,4)
    vector=a.create('VectorMath',-1629,-729)
    vector.operation='DOT_PRODUCT'
    a.feed(vector,0,a.geo.outputs['Normal'])
    a.feed(vector,1,(.052,-.031,1))
    uv=a.create('TexCoord',-2239,-932)
    sep=a.create('SeparateXYZ',-1992,-969)
    a.feed(sep,0,uv.outputs['UV'])
    def math(op,p,q,x,y):
        return a.math(op,p,q,x,y)
    phase=math('MULTIPLY',sep.outputs[0],tau/.307,-1799,-1121)
    wave=math('COSINE',phase,0,-1595,-1122)
    profile=math('MULTIPLY',math('ADD',wave,1,-1441,-1122),.5,-1233,-1122)
    crest=math('POWER',profile,2.21,-1017,-1172)
    edge=math('MULTIPLY',sep.outputs[1],.69,-1611,-1386)
    breeze=math('MAXIMUM',math('SUBTRACT',.293,edge,-1418,-1386),0,-1188,-1386)
    wear=math('ADD',math('MULTIPLY',crest,.078,-869,-1180),breeze,-619,-1230)
    slope=math('MULTIPLY',vector.outputs[1],1.16,-1268,-671)
    depth=a.mix(swirls,crumbs,.297,-1049,778)
    weather=math('ADD',slope,depth,-893,-576)
    coverage=math('SUBTRACT',weather,wear,-635,-644)
    mask=math('SUBTRACT',coverage,1,-432,-535)
    frost=a.ramp(mask,[(.293,(0,)*3),(.422,(1,)*3)],-172,-562,'露瓦与滑雪')
    glaze=a.ramp(crest,[(.082,(.205,.058,.009)),(.912,(.482,.184,.022))],-413,-1055)
    snow=a.ramp(depth,[(.25,(.526,.607,.694)),(.725,(.911,.934,.966))],-391,817)
    color=a.mix(glaze,snow,frost,159,566)
    shade=a.mix(crumbs,crystal,.16,-661,-49)
    relief=a.mix(crest,shade,frost,91,-344)
    a.complete(color,relief,frost,.568,.038,.496)
