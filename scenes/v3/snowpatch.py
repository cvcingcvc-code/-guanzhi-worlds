"""Re-lay exposed rolls independently on all five gate roofs after instancing."""
from math import cos,sin,pi
from drifts import field
from mathutils import noise


def patch(sc,variant=1):
    seen=set()
    for ob in sc.objects:
        if '歇山 · 风蚀雪层' not in ob.name:continue
        x0,y0,_=ob.location
        row=-204 if y0<-182 else -156
        if abs(y0-row)<.08:continue
        if ob.data in seen:ob.data=ob.data.copy()
        seen.add(ob.data)
        # Linked buildings keep their common carpentry. Each windward pitch
        # receives a different world-space snow height field.
        a,b,height,base=((38,15,15.15,8.68) if abs(x0)<26 else
                         (16,14,15.2,8.5) if row==-204 else (18,14,14.3,8.85))
        ratio=height/26.92
        w=a*.5+.875*ratio
        d=b*.5+.875*ratio
        rise=ratio*9.38
        eave=base+16.22*ratio
        wing=min(2.04,rise*.235)
        count=round(d*4)+1
        if len(ob.data.vertices)%count:raise ValueError(ob.name)
        for i,v in enumerate(ob.data.vertices):
            x,y,z=v.co+ob.location
            slope=1-abs(y-row)/d
            if slope<.136:continue
            lateral=abs(x-x0)/w
            fx=min(1,max(0,(slope-.136)/.304))
            base_z=eave+rise*slope**1.61+wing*lateral**5*(1-slope)**3
            rib=(.5+.5*cos(2*pi*(i//count)/5))**1.64
            sweep=noise.noise((.236*x,.322*y,13.623))
            lump=noise.noise((.784*x,1.13*y,3.194))
            grain=field(x,y,3.287)
            shelter=(.11 if row==-204 and x0>0 else -.089 if x0>0 else
                     .041 if row==-156 and x0<0 else -.053 if row==-204 else .072)
            lee=shelter+.49*sweep+.184*lump+.042*grain
            rim=.851+lee+.061*sin(.465*x+.137*y)
            drift=max(0.,min(1.,.52+(rim-slope)*4.84))
            depth=.029+.165*drift+.037*sweep+.031*lump+.018*grain
            depth+=rib*(.026+.023*(1-drift))
            if slope>.89:depth-=.023
            if variant>=2:
                # A narrow ridge of snow can outlast adjacent hotter glazed rolls.
                # Resolve it along the actual course height without repeating stamps.
                fine=noise.noise((x*3.07,y*1.227,49.317))
                threshold=.825+lee+.041*sin(.534*x+.19*y)+.151*fine
                patchiness=max(0.,min(1.,.441+(threshold-slope)*3.19))
                loose=.023+.135*patchiness+.037*sweep+.027*lump+.039*grain+.029*fine
                loose+=.034*rib
                depth=.277*depth+.723*loose-.019*max(0.,(slope-.721)/.28)
                depth+=.018*sin((x-x0)*4.06+.1*y)*max(0.,slope-.43)

            v.co.z+=fx*(base_z+max(.01,depth)-z)
        ob.data.update()
    if len(seen)!=10:raise ValueError(f'Expected ten individual front and rear surfaces, got {len(seen)}')
    sc['varied_pitches']=len(seen)
