"""Weathering a second time at the scale visible in long shots."""
import bpy
from math import exp
from mathutils import noise
from meshkit import V, X, Y, Z, Mesh, group

def freeze(s):
    # Two different wavelengths drive the depth, plus a crosswind at the gables.
    # Minimize a repeating comb of lengths just below the long ridge.
    seen=set()
    for obj in s.objects:
        gate='歇山 · 风蚀雪层' in obj.name
        top='上檐 · ' in obj.name and '吹积雪' in obj.name
        if not (gate or top):continue
        if obj.data in seen:continue
        seen.add(obj.data)
        # Shared roofs use the first exemplar as the space for the three noise scales.
        origin=obj.location
        middle=-156 if origin.y < -125 and origin.y>-182 else -204 if gate else 0
        for v in obj.data.vertices:
            q=v.co+origin
            x,y,z=q
            dy=y-middle
            measure=7.98 if gate else 14.897
            inside=max(0,min(1,1-abs(dy)/measure))
            if inside<.056:continue
            macro=noise.noise((x*.251,dy*.323,middle-2.281))
            scour=noise.noise((x*.816,dy*1.35,middle*.146))
            grain=noise.noise((x*3.818,dy*4.192,17.428))
            lee=.008+.117*macro+.079*scour+.047*grain
            crest=-.049*inside**2.27
            draw=min(1,max(0,(inside-.06)*3.41))
            dz=(lee+crest)*draw
            if top:
                dz-=.044*inside**2
            if gate:
                dz+=.031*inside
            v.co.z+=min(.089,max(-.142,dz))
        obj.data.update()
    s['scoured_surfaces']=len(seen)
