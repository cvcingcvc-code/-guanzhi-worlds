"""Let clumps cling to exposed rolls near the ridge. Keep the deeper drip-edge blanket."""
from mathutils import noise
from math import cos
from meshkit import TAU

def clumps(sc):
    changed=set()
    for o in sc.objects:
        if '歇山 · 风蚀雪层' not in o.name or o.data in changed:continue
        changed.add(o.data)
        x0,y0,z0=o.location
        row=-156 if y0>-181 else -204
        half=7.5 if abs(x0)<25 else 7.
        r=(15.15 if half>7 else (14.3 if row==-156 else 15.2))/26.92
        d=half+.875*r
        height=round(4*d)+1
        # Rows trace the pitch from the high point to the drip edge.
        # Every fifth transverse sample is exactly above a roll tile.
        if len(o.data.vertices)%height:raise ValueError(o.name)
        for i,v in enumerate(o.data.vertices):
            x,y,z=v.co+o.location
            dist=abs(y-row)
            above=1-dist/d
            if above<.41:continue
            crest=(.5+.5*cos((i//height)*TAU/5))**1.64
            field=noise.noise((x*1.47,y*1.21,11.71))
            fleck=noise.noise((x*5.781,y*4.762,7.392))
            mass=noise.noise((x*.74,y*1.124,73.27))
            growth=min(1,max(0,(above-.41)/.213))
            cluster=.47*mass+.36*field+.17*fleck
            dz=(.043*crest-.046+cluster*.289+.024*fleck)*growth
            v.co.z+=min(.128,max(-.105,dz))
        o.data.update()
    sc['clumped_pitches']=len(changed)
