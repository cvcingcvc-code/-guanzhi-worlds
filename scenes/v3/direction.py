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
        land(opts.test>=3)
    if opts.test>=3:
        import afterwind
        afterwind.freeze(sc)
    if opts.test>=5:
        import pines
        pines.arrange(sc,trim=opts.test>=6)
    if opts.test>=8:
        import bargeboards
        bargeboards.install(opts.test>=9)
    if opts.test>=10:
        import crust
        crust.clumps(sc,opts.test>=11)
    if opts.test>=17:
        import landing
        landing.lay(broken=opts.test>=19)
    if opts.test>=18:
        import rubbed
        rubbed.lacquer()
    if opts.test>=20:
        import abutment
        abutment.install()
    cameras({k:v for k,v in SHOTS.items() if k not in sc.objects})

def take(sc,opts,key):
    if key.startswith("D-"):
        dof=sc.camera.data.dof
        dof.use_dof=True
        dof.aperture_fstop=2.82 if key in ("D-roost","D-sky") else 4.26
        dof.aperture_blades=9
        dof.focus_distance=(V(SHOTS[key][1])-sc.camera.location).length
    if opts.film:
        from moves import TRACKS, key_track
        key_track(sc,sc.camera,SHOTS[key],TRACKS[key],opts.film,opts.fps)
        if opts.breeze:
            from breeze import sway
            sc['lamp_rig']=json.dumps(sway(sc))
    w=lightstudy.MOODS[opts.sky].copy()
    cut=DEF_CUT.get(key,2.4)
    if opts.test>=1:
        w['roll']=172.
        cut={'A':414.,'B2':196.,'Axis':312.,'High':365.,'Forecourt':258.,'Silhouette':219.,
             'Sunward':113.,'Ridges':121.,'Across':152.,'First':63.,'D':17.,'C':46.}.get(key,cut)
        if opts.sky=='Frost':
            w.update(sky=(.456,.616,.838),power=2.42,elevation=24,azimuth=121,size=8.36,
                     windows=.243,gate=.218,EV=.239,depth=.00348,veil=(.578,.708,.832))
    if opts.test>=2:
        if opts.sky=='Sun':
            w.update(sky=(.224,.341,.516),power=5.81,elevation=13.9,azimuth=-119.,size=2.43,
                     windows=.59,gate=.323,EV=.098,depth=.00334,roll=196.,
                     direct=(1,.709,.433),veil=(.706,.69,.678))
        if opts.sky=='Twilight':
            w.update(sky=(.115,.192,.321),power=1.786,elevation=9.8,azimuth=-99.,size=4.19,
                     windows=1.138,gate=.687,lantern=2.76,EV=.511,depth=.00371,
                     direct=(1,.541,.266),veil=(.239,.324,.476))
        if opts.sky=='Squall':
            w.update(sky=(.328,.427,.631),power=1.541,elevation=25,azimuth=-112.,size=14.87,
                     windows=.897,gate=.486,lantern=2.073,EV=.101,depth=.00518,roll=201.,
                     veil=(.512,.639,.788))
    if opts.test>=3:
        w['horizon']=tuple(.76*a+.24*b for a,b in zip(w['veil'],w['horizon']))
        if opts.sky=='Squall':
            w.update(veil=(.498,.587,.712),horizon=(.629,.707,.81),depth=.00478,
                     windows=.734,gate=.525)
        if opts.sky=='Sun':
            w.update(windows=.481,gate=.302)
    if opts.test>=4:
        if opts.sky=='Sun':
            w.update(sky=(.223,.34,.505),power=5.37,elevation=12.72,azimuth=-114.28,
                     direct=(1,.674,.406),size=2.95,roll=136.,depth=.00386,
                     veil=(.784,.723,.646))
    if opts.test>=14 and opts.sky=='Sun':
        w.update(sky=(.174,.273,.447),power=7.56,elevation=14.16,azimuth=-115.46,
                 direct=(1,.645,.333),size=1.991,roll=146.,depth=.00331,EV=.127,
                 veil=(.742,.696,.661))
        if key=='A-rise':cut=453
    if opts.test==15 and opts.sky=='Sun':
        w.update(sky=(.197,.302,.484),power=8.362,elevation=12.41,azimuth=-66.42,
                 direct=(1,.634,.328),size=3.81,roll=122.,depth=.00358,EV=.181,
                 windows=.618,gate=.396,veil=(.814,.717,.64))
    if opts.test>=16 and opts.sky=='Sun':
        w.update(sky=(.219,.31,.477),power=5.833,elevation=11.32,azimuth=-99.45,
                 direct=(1,.672,.397),size=3.41,roll=87.,depth=.003279,EV=.162,
                 windows=.536,gate=.339,lantern=1.094,veil=(.762,.744,.721))
    if opts.eave>=7 and opts.sky=='Vesper':
        from meshkit import lamp
        # A broad fill from the left, oblique to the key and the row of beaded edges.
        label='雪地返光 · 柔光幕'
        if label not in sc.objects:
            panel=lamp(group('43 · 檐角补光'),label,(30.43,-24.867,25.24),(.987,.907,.821),
                       471.,5.36,(36.52,-20.84,20.93))
            panel.data.shape='RECTANGLE'
            panel.data.size_y=2.714
        p=sc.objects[label]
        w['bounce']={'location':list(p.location),'rotation':list(p.rotation_euler),
            'color':list(p.data.color),'power':p.data.energy,'size':[p.data.size,p.data.size_y]}
    lightstudy.apply(sc,w,cut,opts.clear)
    cloud=None
    if opts.test>=13 and opts.sky=='Sun':
        import breaklight
        if 'cloud' not in sc:
            config=dict(angle=-.681,centre=-12.23,span=76.441,attenuation=.193) if opts.test>=14 else {}
            sc['cloud']=json.dumps(breaklight.cast(sc,w,**config))
        cloud=json.loads(sc['cloud'])
    sc['settings']=json.dumps(dict(sky=w,cut=cut,clear=opts.clear,flakes=opts.flakes,land=opts.land,cloud=cloud,
                      grey=opts.grey,test=opts.test,film=opts.film,fps=opts.fps,blur=opts.blur,breeze=opts.breeze))
    if opts.flakes and not opts.clear:
        from snowfall import passes
        for coll in bpy.data.collections:
            if coll.name.startswith('28 · 飞雪 · '):coll.hide_render=True
        cell=passes(sc,opts.flakes,w['key'],max(1,opts.film),opts.fps,opts.blur,1.608 if opts.test>=7 else 1.)
        if opts.snow_layer:
            from snowfall import layer
            layer(sc,cell,opts)
            if opts.test>=12:
                from snowfall import soften
                soften(sc)

SHOTS.update({
    'Long':((8.412,-551,154),(.37,-48,6.659),89.6),
    'Gatefold':((-13.7,-451,125),(0,-55,6.97),70.7),
    'Rise':((5.69,-437,127),(1.15,-57,6.31),64.5),
    'Three':((-7.68,-593,162),(-.73,-53,5.98),106),
    'Past':((18,-517,145),(-2.3,-71,7.09),86),
    'West':((-72,-203,33),(-4,-126,16),44),
    'Wall':((68,-241,34),(-11,-148,15.5),44),
    'Rim':((-101.6,-232.5,49),(-14,-97,13),45),
    'Fork':((32.13,-184.78,26.89),(4,-89,12.97),48.4),
    'Flight':((-63,-173,35.5),(18,-43,10.57),45.65),
    'Climb':((103,-260,42),(-2,-119,14.4),53.2),
    'Court':((53.74,-237.1,26.61),(-4.39,-137,19.74),53),
    'Frame':((-3.5,-137.86,10.68),(4,-25,11.51),49),
})
DEF_CUT.update(Long=498,Gatefold=393,Rise=378,Three=538,Past=464,
               West=67,Wall=73,Rim=111,Fork=61,Flight=84,Climb=122,Court=54,Frame=62)

SHOTS.update({
    'Coronation':((8.527,-524.73,149.4),(.076,-55.24,7.112),82.5),
    'Royal':((-11.84,-477.13,139.23),(-1.125,-52.34,6.256),73.31),
    'Lateral':((-19.317,-427.2,118.6),(1.913,-51.7,6.56),65.6),
    'Ember':((-17.1,-39.763,9.24),(-2.9,-17.51,16.934),34.5),
    'Bronze':((8.876,-31.47,11.14),(18.99,-17.96,12.84),41.37),
    'Hanging':((-1.216,-23.72,12.34),(-5.12,-17.69,13.71),46.6),
    'Drip':((24.15,-28.97,13.53),(31.267,-19.57,17.27),31.57),
    'Relief':((-16.83,-55.02,5.816),(2.78,-21.7,10.569),33.1),
    'Upward':((18.427,-39.17,12.14),(1.532,-16.31,17.334),47.75),
})
DEF_CUT.update(Coronation=477,Royal=415,Lateral=360)

SHOTS.update({
    'Landing':((34.47,-185.622,27.156),(5.811,-87.46,15.46),45.74),
    'Eave':((31.848,-183.479,27.612),(2.706,-91.81,15.235),42.726),
    'Procession':((119,-271,54.62),(6,-116,15.136),51.25),
    'Northward':((97.64,-259,51.7),(6.388,-100.689,13.33),50.73),
    'Passage':((-112.247,-251.86,47.5),(-8.559,-111.924,15.55),45.97),
    'Gates':((-95.233,-227.81,38.33),(-15.713,-128.932,12.82),41.235),
})
DEF_CUT.update(Landing=93,Eave=85,Procession=186,Northward=173,Passage=156,Gates=126)

SHOTS.update({
    'A-hall':((6.82,-539.12,144.63),(.376,-51.21,7.367),83.68),
    'A-flight':((-3.991,-495.2,134.186),(-.017,-48.62,8.681),73.842),
    'A-rise':((3.07,-503.147,139.253),(.984,-50.127,9.238),76.38),
    'C-window':((-29.18,-28.21,12.179),(-12.318,-20.74,12.46),41.59),
    'C-beam':((16.146,-39.27,11.49),(1.19,-16.62,17.172),43.034),
    'C-plaque':((-12.686,-43.93,11.189),(-.15,-16.78,17.616),44.412),
    'C-column':((-29.623,-24.427,11.828),(-13.491,-19.371,13.033),40.194),
})
DEF_CUT.update({'A-hall':467,'A-rise':433,'A-flight':423})

SHOTS.update({
    'B-blizzard':((33.04,-184.18,27.29),(5.123,-88.85,14.972),43.84),
    'B-gallery':((-113.645,-258.61,50.03),(-7.677,-108.416,15.28),41.231),
    'B-city':((113.14,-268.78,54.73),(8.337,-115.581,15.047),46.783),
    'B-shadow':((103.15,-265.75,52.019),(6.369,-101.227,14.39),46.293),
})
DEF_CUT.update({'B-blizzard':87,'B-gallery':157,'B-city':173,'B-shadow':173})
SHOTS.update({'Pine':((-32.765,-181.42,4.589),(-45.7,-171.61,7.619),31.8)})
SHOTS.update({'Gable':((-82.78,-213.11,25.515),(-70.89,-204.3,21.31),54.42)})

SHOTS.update({
    'C-wick':((-24.8,-24.31,12.71),(-9.14,-18.4,13.36),48.1),
    'C-flame':((-21.87,-22.94,12.34),(-12,-17.9,13.953),41.),
    'C-lintel':((-34.34,-24.67,12.835),(-20.881,-18.643,13.364),44.73),
    'C-rake':((-9.97,-34.27,10.17),(1.079,-16.6,17.38),33.68),
})
SHOTS.update({'C-lantern':((-32.58,-28.30,12.71),(-15.83,-19.489,11.821),38.41)})

# Tight, fixed-focal-length eave inserts. Aperture is set for the glaze line.
SHOTS.update({
    'D-glaze':((26.37,-24.43,19.41),(30.18,-22.05,18.893),57.82),
    'D-petal':((35.8,-23.61,20.26),(31.772,-22.04,19.157),54.3),
    'D-horn':((30.48,-26.813,20.07),(36.152,-21.34,20.027),45.1),
    'D-king':((21.84,-9.482,36.156),(16.496,.0,34.726),52.56),
    'D-drum':((18.812,-25.446,17.568),(21.38,-21.857,18.233),46.31),
})
SHOTS.update({
    'D-finch':((31.22,-27.79,20.97),(36.32,-21.06,20.883),52.671),
    'D-fan':((32.35,-25.74,22.126),(36.83,-20.79,20.638),53.723),
    'D-wing':((33.845,-26.53,21.435),(36.874,-20.982,20.789),64.85),
})
SHOTS.update({
    'D-roost':((31.86,-29.54,20.184),(36.34,-21.165,20.949),55.46),
    'D-sky':((32.06,-26.78,20.437),(36.91,-21.192,20.99),60.79),
})
