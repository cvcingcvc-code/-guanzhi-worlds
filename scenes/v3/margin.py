"""Nested perimeter beads around each lotus and pendant shoulders under the eave."""
from meshkit import Mesh,TAU,X,Y,Z,group,cos,sin,bpy
from roof import Pitch


def decorate(m,corner=False):
    g=group('41 · 瓦当 · 珠圈与卷边')
    p=Pitch()
    n=round(p.length/.313)*2
    drop=.315
    pitch=2*p.length/n
    r=pitch*.286
    band=Mesh()
    petals=Mesh()
    for j in range(n+1):
        s=pitch*(j-.5*n)
        if s<7. or (not corner and s>37.):continue
        centre=p.pt(s,-drop,.123)+p.out*.044
        def pt(a,f,t):
            return centre+r*(X*(f*cos(a))+Z*(f*sin(a))+p.out*t)
        # The edge of the round face rolls back into the unglazed wall.
        for profile,key in [([(.963,-.083),(1.018,-.063),(1.054,-.018),(1.038,.035),(.997,.058),
                               (.953,.033),(.919,-.014),(.912,-.058)],'honey'),
                             ([(.789,-.024),(.825,.028),(.821,.064),(.802,.083),
                               (.772,.07),(.755,.023),(.747,-.018)],'topaz')]:
            rows=[[pt(j*TAU/42,f,t) for f,t in reversed(profile)] for j in range(43)]
            band.strip(rows,m[key],True,True)
        for i in range(16):
            a=i*TAU/16
            petals.ball(pt(a,.897,-.032),r*.047,m['topaz'],8,5)
        for i in range(8):
            a=(i+.5)*TAU/8
            # Wider at the base, pointed in the narrow space between the relief petals.
            petals.tube([pt(a,.253,.002),pt(a,.443,.041),pt(a,.573,.032),pt(a,.696,.004)],
                        [r*t for t in [.031,.073,.062,.005]],m['honey'],9)
        if j==n:continue
        for side in (-1,1):
            def lip(f,z):
                return p.pt(s+.5*pitch*(1.+f*side),-drop+.033,z)
            path=[lip(0,-.055),lip(.253,-.009),lip(.479,.026),lip(.591,.034),lip(.564,.057),lip(.44,.056)]
            band.tube(path,[.008,.008,.009,.008,.007,.003],m['topaz'],7)
    band.finish('卷唇 · 垂尖',g)
    petals.finish('莲瓣 · 细蕊',g)
    for label in ('莲瓣当与滴水','筒瓦','板瓦'):
        ob=bpy.data.objects['下檐 · 南 · '+label]
        for slot in ob.material_slots:
            role={'琥珀釉':'honey','深赭釉':'ochre','明黄釉':'topaz'}.get(slot.material.name)
            if role:
                slot.link='OBJECT'
                slot.material=m[role]
