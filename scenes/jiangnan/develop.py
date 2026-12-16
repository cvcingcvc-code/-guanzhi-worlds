"""Develop a named, verified river checkpoint without rebuilding finished architecture."""
import json
from meshkit import bpy,attach,aim
from .village import town_plan
from .monsoon import light


def add_layers(sc,old,opts):
    rev=opts.revision
    if old<31<=rev:
        from .soak import pavement
        pavement()
    if old<32<=rev:
        from .soak import timber
        timber()
    if old<33<=rev:
        from .soak import masonry
        masonry()
    if old<34<=rev:
        from .carving import cartouche
        cartouche()
    if old<35<=rev:
        from .hearth import chandlers
        chandlers()
    if old<36<=rev:
        from .willow import first
        first(rev>=37,rev>=38,rev>=40)
    if old<39<=rev:
        from .hills import distant
        distant()
    if old<41<=rev:
        from .banks import plant
        plant(rev>=42)
    if old<42<=rev:
        from .banks import biofilm
        biofilm()
    if old<43<=rev:
        from .shore import goods
        goods(rev>=44,rev>=45)
    if old<45<=rev:
        from .shore import patina
        patina()
    if old<46<=rev:
        from .rain import rings
        rings(sc,rev>=47)
    if old<48<=rev:
        from .rain import drizzle
        drizzle(sc,rev>=49)
    if old<56<=rev:
        from .rain import fine_mist
        fine_mist(sc)
    if old<61<=rev:
        from .kettle import close_up
        close_up(sc,rev)
    if old<69<=rev and opts.shots==["J-after"]:
        from .steam import steam
        steam(sc,8.695 if rev>=72 else 4.16,rev>=72)
        if rev>=71:
            from .steam import separate_mist
            separate_mist(sc)
    if old<79<=rev and opts.shots==["J-after"]:
        from .kettle import mitre
        mitre(sc)
    if old<80<=rev and opts.shots==["J-after"]:
        from .steam import out_of_focus
        out_of_focus(sc)


def apply(sc,opts,shots,base,signature):
    settings=json.loads(sc['settings'])
    old=settings['revision']
    if old<30 or old>opts.revision or settings['grey'] or sc.name.split(' ')[0]!=base:
        raise ValueError((sc.name,base,old))
    if 140<=opts.revision<=144 or (base=='J132P' and opts.revision==132):
        if (base!='J132P' or sc.camera.name!='J-weir' or opts.shots!=[sc.camera.name]
                or settings['station']!=opts.station or opts.sky not in (None,settings['sky'])):
            raise ValueError('Expected the saved landing camera and station')
        from .portrait import apply as relief
        settings.update(base=base,source_sha256=signature,revision=opts.revision,
                        detail=relief(sc,opts.revision))
        sc.name=opts.id+' · 烟雨江南'
        sc.render.resolution_x=opts.width
        sc.render.resolution_y=round(opts.width*9/16)
        sc.render.use_motion_blur=False
        sc.cycles.samples=opts.samples
        sc.cycles.max_bounces=opts.bounces
        sc['settings']=json.dumps(settings,ensure_ascii=False)
        bpy.context.view_layer.update()
        return sc
    if 135<=opts.revision<=139 or (base=='J132H' and opts.revision==132):
        if (base!='J132H' or sc.camera.name!='J-porcelain' or opts.shots!=[sc.camera.name]
                or settings['station']!=opts.station or opts.sky not in (None,settings['sky'])):
            raise ValueError('Expected the restored J132H lens and boat')
        from .drip import apply as detail
        settings.update(base=base,source_sha256=signature,revision=opts.revision,
                        parapet=detail(sc,opts.revision))
        sc.name=opts.id+' · 烟雨江南'
        sc.render.resolution_x=opts.width
        sc.render.resolution_y=round(opts.width*9/16)
        sc.render.use_motion_blur=False
        sc.cycles.samples=opts.samples
        sc.cycles.max_bounces=opts.bounces
        sc['settings']=json.dumps(settings,ensure_ascii=False)
        bpy.context.view_layer.update()
        return sc
    if opts.revision in (133,134):
        # Keep the approved movement, corrected arch light and air AOV. No new lights.
        expected=('J91','J-stern') if opts.revision==133 else ('J92','J-archway')
        if ((base,sc.camera.name)!=expected or opts.shots!=[expected[1]] or settings['station']!=opts.station or
            opts.sky not in (None,settings['sky'])):raise ValueError('Expected original lens, boat and sky')
        from .raincoat import drape
        garment=drape(sc,124)
        sc.name=opts.id+' · 烟雨江南'
        sc.render.resolution_x=opts.width
        sc.render.resolution_y=round(opts.width*9/16)
        sc.cycles.samples=opts.samples
        sc.cycles.max_bounces=opts.bounces
        sc.render.use_persistent_data=True
        settings.update(base=base,source_sha256=signature,revision=opts.revision,
                        garment=dict(revision=124,**garment))
        sc['settings']=json.dumps(settings,ensure_ascii=False)
        bpy.context.view_layer.update()
        return sc
    if opts.revision in (91,92):
        from .air import link
        expected=('J56','J-stern') if opts.revision==91 else ('J82','J-archway')
        if ((base,sc.camera.name)!=expected or opts.shots!=[expected[1]] or settings['station']!=opts.station or
            opts.sky not in (None,settings['sky'])):raise ValueError('Expected original lens, boat and sky')
        effect=link(sc)
        sc.name=opts.id+' · 烟雨江南'
        sc.render.resolution_x=opts.width
        sc.render.resolution_y=round(opts.width*9/16)
        sc.cycles.samples=opts.samples
        sc.cycles.max_bounces=opts.bounces
        sc.render.use_persistent_data=True
        settings.update(base=base,source_sha256=signature,revision=opts.revision,air=effect)
        sc['settings']=json.dumps(settings,ensure_ascii=False)
        bpy.context.view_layer.update()
        return sc
    if opts.revision in (81,82,83):
        # Preserve the exact camera/action data from the inspected 32-frame take.
        expected=('J80','J-after') if opts.revision==83 else ('J70','J-archway')
        if ((base,sc.camera.name)!=expected or opts.shots!=[expected[1]] or settings['station']!=opts.station or
            opts.sky not in (None,settings['sky'])):raise ValueError('Expected original lens, boat and sky')
        from arch_light import adjust
        light=adjust(sc,opts.revision)
        sc.name=opts.id+' · 烟雨江南'
        sc.render.resolution_x=opts.width
        sc.render.resolution_y=round(opts.width*9/16)
        sc.cycles.samples=opts.samples
        sc.cycles.max_bounces=opts.bounces
        sc.render.use_persistent_data=True
        settings.update(base=base,source_sha256=signature,revision=opts.revision,
            bounce=dict(position=list(light.location),diameter=light.data.size,watts=light.data.energy,
                        hidden=light.hide_render))
        sc['settings']=json.dumps(settings,ensure_ascii=False)
        bpy.context.view_layer.update()
        return sc
    if opts.revision in (84,85,86,87,88,89,90):
        from .teaglide import tea_track
        if base!='J83':raise ValueError('Use the original lit tea still')
        tea_track(sc,opts,settings)
        if opts.revision>=87:
            from .steam import convection
            convection(sc,settings)
        if opts.revision>=88:
            from .steam import density
            density(settings,1.89)
        if opts.revision>=89:
            from .steam import draught
            draught(settings)
    if opts.station is not None and opts.station!=settings['station']:
        from .wake import restation
        restation(sc,opts.station)
        settings['station']=opts.station
    town_plan()
    sc.name=opts.id+' · 烟雨江南'
    sc.render.resolution_x=opts.width
    sc.render.resolution_y=round(opts.width*9/16)
    sc.cycles.samples=opts.samples
    sc.cycles.max_bounces=opts.bounces
    sc.render.use_persistent_data=True
    for name,(eye,target,lens) in shots.items():
        if name in sc.objects:continue
        cam=attach(name,bpy.data.cameras.new(name),bpy.data.collections['91 · 分镜'])
        cam.data.sensor_width=36
        cam.data.lens=lens
        cam.data.clip_start=.067
        cam.data.clip_end=350.
        cam.location=eye
        aim(cam,target)
    for key in ['J-sip','J-seat','J-willow','J-after']:
        if key not in opts.shots:continue
        from meshkit import V
        from .village import Lot
        cam=sc.objects[key]
        pot=Lot(-1,4).point(1.836,-.339,1.983)
        axis=cam.rotation_euler.to_matrix() @ V((0,0,-1))
        cam.data.dof.use_dof=True
        if opts.revision<84:cam.data.dof.focus_distance=(pot-cam.location).dot(axis)
        cam.data.dof.aperture_fstop=4.67
        cam.data.dof.aperture_blades=8
    sc.camera=sc.objects[opts.shots[0]]
    if opts.sky and opts.sky!=settings['sky']:
        settings['sky']=opts.sky
        light(sc,{},sc.objects["斜照"],settings)
    settings.update(base=base,source_sha256=signature,revision=opts.revision)
    add_layers(sc,old,opts)
    if old<96<=opts.revision:
        from .south import farther
        settings['south']=farther(sc,opts.revision)
        if opts.revision>=106:settings['south']['windows']='screened'
    if old<97<=opts.revision:
        from .south import distances
        settings['hill_height']=distances(sc)
    if old<98<=opts.revision:
        from .south import screen
        settings['lace']=screen(sc,opts.revision)
    if old<102<=opts.revision:
        from .south import airing
        settings['laundry']=airing(sc)
    if old<103<=opts.revision:
        from .south import shop
        settings['stalls']=shop(sc)
    if old<104<=opts.revision:
        from .south import stair_light
        settings['keeper']=stair_light(sc,opts.revision)
    if old<108<=opts.revision:settings['south']['lattice']=True
    azimuth={107:149.54,109:19.74,110:-152.1,111:-8.38,112:-15.74}
    if old<opts.revision and (opts.revision in azimuth or 113<=opts.revision<=117):
        from .south import raking
        settings['rake']=raking(sc,settings,azimuth.get(opts.revision,19.74))
    if old<115<=opts.revision<=117:
        sc.objects['斜照'].data.energy=2.021
        settings['weather']['power']=2.021
    if old<118<=opts.revision and base!='J117P':
        if base!='J112P':raise ValueError('Start this reverse shot from its saved camera')
        from .southern_range import lay
        settings['southern_valley']=lay(sc,opts.revision)
    if old<123<=opts.revision:
        if base not in ('J117P','J122P'):raise ValueError('Start from the saved landing')
        from .raincoat import drape
        settings['garment']=drape(sc,opts.revision)
    if sc.camera.name in ('J-archway','J-stern'):
        from .glide import animate
        animate(sc,opts)
        settings['dolly']=sc.camera.name
    sc['settings']=json.dumps(settings,ensure_ascii=False)
    bpy.context.view_layer.update()
    return sc
