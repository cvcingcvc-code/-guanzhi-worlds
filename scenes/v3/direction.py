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
    if opts.land:
        from foothills import land
        land()
    cameras({k:v for k,v in SHOTS.items() if k not in sc.objects})

def take(sc,opts,key):
    w=lightstudy.MOODS[opts.sky].copy()
    cut=DEF_CUT.get(key,2.4)
    if opts.test>=1:
        w['roll']=172.
        cut={'A':414.,'B2':196.,'Axis':312.,'High':365.,'Forecourt':258.,'Silhouette':219.,
             'Sunward':113.,'Ridges':121.,'Across':152.,'First':63.,'D':17.,'C':46.}.get(key,cut)
        if opts.sky=='Frost':
            w.update(sky=(.456,.616,.838),power=2.42,elevation=24,azimuth=121,size=8.36,
                     windows=.243,gate=.218,EV=.239,depth=.00348,veil=(.578,.708,.832))
    lightstudy.apply(sc,w,cut,opts.clear)
    sc['settings']=json.dumps(dict(sky=w,cut=cut,clear=opts.clear,flakes=opts.flakes,land=opts.land,
                      grey=opts.grey,test=opts.test,film=opts.film,fps=opts.fps,blur=opts.blur))
    if opts.flakes and not opts.clear:
        from snowfall import passes
        for coll in bpy.data.collections:
            if coll.name.startswith('28 · 飞雪 · '):coll.hide_render=True
        cell=passes(sc,opts.flakes,w['key'],max(1,opts.film),opts.fps,opts.blur)
        if opts.snow_layer:
            from snowfall import layer
            layer(sc,cell,opts)
