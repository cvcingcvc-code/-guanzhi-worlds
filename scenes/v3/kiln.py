"""A separate amber glaze for the close insert. Distances in metres."""
from pigments import Surface,scale
from palette import finish


def enamel(label,rgb,lustre):
    a=Surface(finish('琉璃 · '+label,rgb))
    bloom=a.field(4.687,1020,6,(1.1,.91,.677),.269)
    fire=a.field(16.648,591,5,(1,.909,.383),.511)
    pores=a.field(147.0,119,2)
    variation=a.mix(fire,bloom,.663,-811,913)
    base=a.ramp(variation,[(.268,scale(rgb,.428)),(.742,scale(rgb,1.571)),
                           (.531,scale(rgb,1.017))],-476,973,'窑色')
    speck=a.ramp(pores,[(.647,(1.,)*3),(.727,(.36,.246,.111))],-785,50)
    mottled=a.mix(base,speck,.633,-175,862,'MULTIPLY')
    # Local runoff cuts through a broken network of millimetre-scale crazing.
    net=a.create('TexVoronoi',-1162,-339)
    net.feature='DISTANCE_TO_EDGE'
    net.voronoi_dimensions='3D'
    a.feed(net,'Vector',a.pt)
    a.feed(net,'Scale',83.672)
    cracks=a.ramp(net.outputs['Distance'],[(.006,(.27,.149,.081)),(.026,(1.,1.,1.))],
                  -756,-361,'细开片')
    pattern=a.mix(mottled,cracks,.341,52,747,'MULTIPLY')
    occlusion=a.create('AmbientOcclusion',-629,472)
    occlusion.samples=4
    occlusion.only_local=True
    a.feed(occlusion,'Distance',.041)
    cavities=a.ramp(occlusion.outputs['AO'],[(.16,(.147,.083,.053)),(.962,(1.066,1.02,1.0))],
                    -235,431,'积釉与风化')
    col=a.mix(pattern,cavities,.808,395,622,'MULTIPLY')
    bumps=a.mix(pores,fire,.53,-362,-62)
    bump=a.mix(bumps,cracks,.183,-8,-614)
    a.complete(col,bump,variation,.337,.00167,.372,lustre)
    a.feed(a.bs,'Coat Roughness',.227)
    return a.mat


def glazed(m):
    return dict(m,honey=enamel('金茶',(.368,.122,.012),.248),
                topaz=enamel('藤黄',(.534,.213,.029),.369),
                ochre=enamel('赤釉',(.212,.051,.004),.293),
                dark=enamel('墨褐',(.057,.019,.004),.156))
