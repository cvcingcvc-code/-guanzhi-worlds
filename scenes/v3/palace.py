"""Non-destructive development, always based on the verified S05-day snapshot."""
from palette import palette
import roof

def develop(sc,rev):
    m=palette()
    if rev>=12:
        roof.extend(m)
    elif rev>=6:
        roof.prototype(m)
    if rev>=11:
        import carpentry as wood
        import elevation
        g=elevation.main(m,rev>=14)
    elif rev>=8:
        import carpentry as wood
        wood.expose(wood.BAY)
        wood.bay(wood.group('11 · 明间木构'),m)
    if 9<=rev<=10:
        import joinery
        g=wood.group('12 · 明间装修')
        wood.ties(g,m)
        joinery.sockets(g,m,[-wood.BAY/2,wood.BAY/2])
        joinery.doors(g,m)
    if rev>=10:
        from tablet import tablet
        wood.bpy.data.objects[wood.HALL+'匾额留位'].hide_render=True
        wood.bpy.data.objects[wood.HALL+'匾额留位'].hide_viewport=True
        if rev>=14:
            tablet(g,m,y=-16.335,z=21.36,scale=.94)
        else:
            tablet(g,m)
    if rev>=13:
        import crest
        crest.ridges(m)

    if rev>=14:
        import wing
        wing.woodwork(m)
    if rev>=15:
        from terrace import terrace
        terrace(m)
    if rev>=17:
        from gatehouse import linxiao
        linxiao(m)
    if rev>=18:
        from watchtowers import towers
        towers(m)
    if rev>=19:
        from watchtowers import distant_snow
        distant_snow(m)
    if rev>=20:
        import banks
        banks.build(m)
