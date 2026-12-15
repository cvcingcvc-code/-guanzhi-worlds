"""Unpainted plaster, repairs and vertical water staining at real-world scale."""
from pigments import Surface


def plaster(m):
    a=Surface(m['wall'])
    z=a.create('SeparateXYZ',-1530,-731)
    a.feed(z,0,a.pt)
    obj=a.create('ObjectInfo',-1710,-1078)
    ele=a.create('SeparateXYZ',-1430,-1096)
    a.feed(ele,0,obj.outputs['Color'])
    eave=a.math('MULTIPLY',ele.outputs['X'],12.,-1273,-896)
    major=a.field(.647,1337,5,(1,1,.908),.363)
    trace=a.field(1.352,826,5,(1.437,1.437,.329),.31)
    rain=a.field(8.226,297,4,(1.573,1.573,.212),.141)
    dust=a.field(97.174,-122,3,(1.,1.,.99),.233)
    grit=a.field(277.346,-532,2)
    layer=a.mix(major,trace,.365,-926,1126)
    facing=a.ramp(layer,[(.27,(.211,.234,.217)),(.389,(.466,.448,.392)),
                         (.476,(.665,.646,.574)),(.724,(.777,.741,.686))],-589,958,'粉墙旧灰')
    running=a.mix(trace,rain,.501,-832,469)
    rough=a.mix(dust,grit,.516,-544,-313)
    seam=a.math('SUBTRACT',eave,z.outputs['Z'],-927,-731)
    below=a.math('ABSOLUTE',a.math('SUBTRACT',seam,.445,-696,-724),0,-491,-697)
    from_top=a.math('MULTIPLY',below,.287,-295,-617)
    rising=a.math('MULTIPLY',a.math('SUBTRACT',z.outputs['Z'],1.356,-1039,-1246),.377,-719,-1018)
    wet=a.math('MINIMUM',from_top,rising,-106,-783)
    fault=a.math('ADD',wet,a.math('MULTIPLY',running,1.78,-366,-191),99,-533)
    deposit=a.math('MULTIPLY',fault,.732,223,-315)
    mark=a.ramp(deposit,[(.383,(.876,)*3),(.574,(.495,)*3),(.736,(.0,)*3)],
                90,825,'雨水返碱')
    dark=a.ramp(rain,[(.33,(.066,.082,.076)),(.76,(.289,.312,.267))],-125,332,'水迹')
    base=a.mix(facing,dark,mark,412,646)
    spread=a.mix(trace,dust,.197,-489,155)
    faults=a.ramp(spread,[(.217,(.986,)*3),(.314,(.0,)*3)],-146,1098,'剥蚀')
    paint=a.mix(base,(.121,.137,.123,1),faults,658,838)
    grain=a.mix(rough,trace,.199,128,-166)
    a.complete(paint,grain,running,.717,.0056,.367)
