"""Local metre-scale wet wood, reed, cotton and paper. Coordinates follow each boat piece."""
from pigments import Surface,scale


def coat(mat,pattern,roughness,coat):
    rgb=tuple(mat.diffuse_color[:3])
    a=Surface(mat)
    a.pt=a.create('TexCoord',-1850,488).outputs['Object']
    if pattern=='wood':
        broad=a.field(5.837,628,4,(2.23,.247,3.386),.618)
        fine=a.field(57.82,123,3,(1.54,.074,2.17),1.19)
        strength=.354
        depth=.0014
    elif pattern=='wicker':
        broad=a.field(3.948,621,3,(1.071,.83,1.272),.317)
        fine=a.field(63.57,164,2,(1.243,.161,1.283),.103)
        cross=a.field(176.5,-326,1,(.192,1,.286),.063)
        fine=a.mix(fine,cross,.517,-757,126)
        strength=.371
        depth=.00136
    else:
        broad=a.field(7.136,612,3,(1,.481,1.278),.123)
        fine=a.field(184.2,138,2,(.547,1,1.426),.021)
        strength=.367
        depth=.00053
    weight=a.mix(broad,fine,.349,-409,682)
    color=a.ramp(weight,[(.291,scale(rgb,.47)),(.502,rgb),(.688,scale(rgb,1.942))],
                 39,465,'旧漆洗痕' if pattern=='wood' else '篾与布')
    a.complete(color,fine,broad,roughness,depth,strength,coat)
    if pattern=='cloth':a.feed(a.bs,'Sheen Weight',.238)
    if pattern=='wood':a.feed(a.bs,'Coat Roughness',.221)


def lightpaper(mat,amber,wax,power):
    a=Surface(mat)
    a.pt=a.create('TexCoord',-1786,711).outputs['Object']
    grain=a.field(152.,516,2,(1,.798,1.712))
    dot=a.create('VectorMath',-1217,-260)
    dot.operation='DOT_PRODUCT'
    a.feed(dot,0,a.geo.outputs['Normal'])
    a.feed(dot,1,a.geo.outputs['Incoming'])
    x=a.math('ABSOLUTE',dot.outputs[1],0,-934,-136)
    x=a.mix(x,grain,.213,-702,-331)
    ink=a.ramp(x,[(.104,amber),(.967,wax)],-343,71,'透纸')
    a.complete(ink,grain,grain,.793,.00053,.294)
    a.feed(a.bs,'Emission Color',ink)
    a.feed(a.bs,'Emission Strength',power)


def wet(m):
    for mat in m['plank']+[m['rail'],m['rib']]:coat(mat,'wood',.391,.29)
    for mat in m['tar']:coat(mat,'wicker',.347,.235)
    for mat in [m['wicker'],m['reed'],m['joint'],m['rope']]:coat(mat,'wicker',.549,.095)
    for mat in [m['linen'],m['edge']]:coat(mat,'cloth',.649,.013)
    lightpaper(m['silk'][0],(.861,.083,.013),(.981,.307,.043),2.018)
    lightpaper(m['silk'][1],(.929,.149,.016),(.997,.411,.089),2.539)
    lightpaper(m['silk'][2],(.312,.007,.002),(.952,.102,.007),1.712)
