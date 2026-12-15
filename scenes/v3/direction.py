"""Palace blocking in metres. Keep early cameras available for matched checks."""
from math import radians
from meshkit import bpy, V, X, Y, Z, group, aim
from studio import cameras
import json
import lightstudy

SHOTS={
    'Axis':((2.3,-369,85),(0,-54,7.14),63),
    'High':((-6,-416,128),(0,-43,8.12),68),
    'Forecourt':((.93,-321,73),(0,-61,10.43),58),
    'Ridges':((92.7,-210.1,42.9),(23,-79.6,16.66),51),
    'Across':((-86,-225,45),(-26.73,-64,16.5),48),
    'First':((64.47,-184.27,29.38),(4,-76,13.6),42),
    'Threshold':((-16.49,-34.28,10.03),(-.6,-16.31,16.94),31),
    'TabletWide':((-9,-43.6,10.91),(-.19,-16.41,17.31),45),
    'Colonnade':((-25,-23.7,10.78),(-6,-17,13.15),40),
    'Imperial':((7.02,-68.91,4.06),(-1.22,-21.03,12.95),27),
}
DEF_CUT={'A':353.,'B2':108.,'Silhouette':118.,'Axis':226.,'High':274.,'Forecourt':171.,
         'Ridges':47.,'Across':62.,'First':31.,'Sunward':32.,'Imperial':18.,'C':42.}
def stage(sc,opts):
    cameras({k:v for k,v in SHOTS.items() if k not in sc.objects})

def take(sc,opts,key):
    w=lightstudy.MOODS[opts.sky].copy()
    cut=DEF_CUT.get(key,2.4)
    lightstudy.apply(sc,w,cut,opts.clear)
    sc['settings']=json.dumps(dict(sky=w,cut=cut,clear=opts.clear,flakes=opts.flakes,land=opts.land,
                      grey=opts.grey,test=opts.test,film=opts.film,fps=opts.fps,blur=opts.blur))
