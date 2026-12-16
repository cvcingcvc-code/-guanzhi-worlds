"""Early freeze: shore shelves, a dark moving channel and trapped frost."""
from meshkit import Mesh,V, Z, pi, sin, cos, group, bpy
from palette import finish
from drifts import field
from pigments import Surface

def canal(sc):
    m=bpy.data.materials['water']
    m.diffuse_color=(.017,.069,.08,1)
    a=Surface(m)
    currents=a.field(1.319,644,5,(.47,1,.34),.572)
    chop=a.field(7.4,283,4,(.316,1,1),.61)
    chop2=a.field(28,-119,3,(.784,1,1))
    base=a.ramp(currents,[(.212,(.011,.024,.026)),(.78,(.049,.113,.103))],-673,692)
    primary=a.mix(currents,chop,.237,-714,212)
    h=a.mix(primary,chop2,.072,-437,-132)
    a.complete(base,h,chop,.122,.041,.572,.21,.536)
    a.feed(a.bs,'IOR',1.333)
    a.feed(a.bs,'Coat IOR',1.333)
    ice=finish('初凝 · 河冰',(.264,.43,.467),.286)
    a=Surface(ice)
    cracks=a.create('TexVoronoi',-975,-623)
    cracks.feature='DISTANCE_TO_EDGE'
    a.feed(cracks,'Scale',1.826)
    a.feed(cracks,'Vector',a.pt)
    dendrites=a.field(3.6,627,6,(.714,1,1),.564)
    bubbles=a.field(43.758,217,3)
    lines=a.ramp(cracks.outputs[0],[(0.0,(1,)*3),(.019,(.014,)*3)],-654,-456)
    fissures=a.mix(lines,dendrites,.654,-334,303)
    frost=a.ramp(fissures,[(.151,(.051,.118,.127)),(.631,(.568,.667,.729)),(.382,(.147,.295,.316))],
                 -91,651,'冰面白纹')
    h=a.mix(fissures,bubbles,.15,-72,-428)
    a.complete(frost,h,dendrites,.291,.012,.462,.134,.137)
    g=group('24 · 冰河')
    surface=Mesh()
    banks=Mesh()
    for s in (-1,1):
        brim=[]
        cover=[]
        for i in range(840*2+1):
            x=i/10-84
            y=-75+.00236*max(0,abs(x)-20)**2+s*8
            w=max(.161,1.527+1.915*field(x,y,.32)+1.01*field(x,y,1.42)+.414*field(x,y,4.42))
            ice_row=[]
            snow_row=[]
            for j in range(12):
                d=j/11
                yp=y-s*(w*d-.032)
                q=field(x,yp,3.26)
                z=-1.071+.087*(1-d)+.059*q-.128*d**8
                if j==11:z=-1.134
                ice_row.append((x,yp,z))
                snow_row.append((x,y-s*(d*w*.742-.02),z+.165*(1-d)**2+.091*q-.137*d**3))
            brim.append(ice_row if s>0 else ice_row[::-1])
            cover.append(snow_row if s>0 else snow_row[::-1])
        surface.strip(brim,ice,smooth=True)
        banks.strip(cover,bpy.data.materials['snow'],smooth=True)
    surface.finish('玉带 · 岸沿初冰',g)
    banks.finish('玉带 · 冰上浮雪',g)
