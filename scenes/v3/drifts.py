"""Snow deposition expressed in metres, on stone, in corners and beside worn routes."""
from meshkit import bpy, group, V, Mesh, Z, X, Y, sin, cos, TAU
from mathutils import noise
from math import exp
from pigments import Surface

def field(x,y,scale=.63):
    return noise.noise((x*scale,y*scale,2.171))

def snow_surface(key,color):
    a=Surface(bpy.data.materials[key])
    hollow=a.field(.392,682,6,(.64,1.27,1.134),.286)
    crust=a.field(6.038,256,5,(.53,1,1.18),.48)
    grain=a.field(129,-196,3)
    shade=a.mix(hollow,crust,.286,-864,414)
    soft=a.ramp(shade,[(.222,(.518,.596,.709)),(.751,color)],-483,637,'背风浮雪')
    h=a.mix(crust,grain,.41,-318,-258)
    a.complete(soft,h,crust,.753,.015,.443)
    a.feed(a.bs,'Subsurface Weight',.026)
    a.feed(a.bs,'Subsurface Scale',.009)

def bank(mesh,m,start,end,width,height,seed,res=4):
    a,b=V(start),V(end)
    n=round((b-a).length*res)
    normal=Z.cross(b-a).normalized()
    rows=[]
    for j in range(n+1):
        p=a.lerp(b,j/n)
        w=width*(1+.531*field(p.x,p.y+seed,.27)+.23*sin(j*.113+seed))
        h=height*(.91+.622*field(p.x+seed,p.y,.61))
        edge=min(1,j/5,(n-j)/5)
        row=[]
        for k in range(11):
            t=(k/10-.5)*2
            q=p+normal*(w*t)
            dz=h*exp(-3.87*(t-.075)**2)*(1+.307*field(q.x+seed,q.y,2.618))
            row.append(q+Z*(edge*dz-.015-.054*abs(t)**8-.061*(1-edge)))
        rows.append(row[::-1])
    mesh.strip(rows,m,smooth=True)

def steps(mesh,m,d,h,x0,x1,k):
    center=(x0+x1)*.5
    span=x1-x0
    y=-d-(k+.5)*.32
    z=h-.15*k
    nx=round(span*6.5)
    rows=[]
    for j in range(6):
        row=[]
        for i in range(nx+1):
            x=x0+i*span/nx
            dist=abs((x-center)*2/span)
            f=field(x,y,1.93)
            r=field(x+4,y*.69,.426)
            shelter=max(0,(dist-.364)/.636)**1.69
            snow=.014+.051*f+.058*r+.094*shelter
            # Each tread carries a deeper bank towards its back and cheeks.
            dz=snow*(.43+.55*j/5)+.018*j/5-.017+.006*field(x,y+j/15,6.734)
            if j==0: dz=-.024
            if i in (0,nx): dz=-.02
            row.append((x,y-.167+j*.067,z+dz))
        rows.append(row)
    mesh.strip(rows,m,smooth=True)

def scattered(sc):
    g=group('20 · 残雪与风积')
    snow_surface('snow',(.926,.959,1.0))
    snow_surface('court',(.873,.918,.982))
    snow=bpy.data.materials['snow']
    for i in range(3):
        mesh=Mesh()
        d=39-i*7.2
        h=2.7*(1+i)
        for s in (-1,1):
            for a,b in [(2.779,9.762),(25.239,34.781)]:
                for k in range(18):
                    steps(mesh,snow,d,h,min(s*a,s*b),max(s*a,s*b),k)
            for a,b in [(10.06,24.956),(35.134,51.52-4*i)]:
                bank(mesh,snow,(a*s,-d-.535,h-2.7),(b*s,-d-.535,h-2.7),1.137,.341,i+s*6,6)
            # A soft transition at the landing, controlled paths across it.
            if i<2:
                bank(mesh,snow,(s*2.612,-d,h),(s*2.612,-d+1.46,h),.542,.14,i+.4,12)
            bank(mesh,snow,(s*(52-4*i+.487),-d,h-2.7),(s*(52-4*i+.487),d,h-2.7),1.046,.391,i+s)
        mesh.finish('阴阶 · 第'+str(i+1)+'重',g)
    apron=Mesh()
    for s in (-1,1):
        for start,end in [(-228,-167.23),(-144.85,-85),(-65,-44.92)]:
            bank(apron,snow,(s*6.05,start,.039),(s*6.05,end,.039),1.716,.143,s*27+1)
        for left,right in [(4.016,9.784),(16.343,32.718)]:
            bank(apron,snow,(s*left,-166.855,0),(s*right,-166.855,0),.979,.24,s+left,6)
        for left,right in [(34,54),(80,133)]:
            bank(apron,snow,(s*left,-162.268,0),(s*right,-162.268,0),1.36,.377,s+left,5)
        for y in (-85.987,-64.277):
            for x in (6.362,15.614,24.286):
                bank(apron,snow,(s*x,y-1.44,.032),(s*x,y+1.44,.032),.76,.117,x,10)
        # Leeward edges of the high court, with a shadowed dry area under the eaves.
        for x in (3.09,9.27,15.45,21.64,27.82,34):
            bank(apron,snow,(s*x-.866,-18.529,8.099),(s*x+.976,-18.529,8.099),.35,.094,x+s,12)
        for a,b in ((10.21,24.81),(35.03,43.51)):
            bank(apron,snow,(s*a,-24.179,8.096),(s*b,-24.179,8.096),1.178,.225,s+a,6)
    apron.finish('墙根与御路 · 风积雪',g)

def worn(sc):
    """Fill the floating 93 mm kerbs, break up the path and push snow off the tread centres."""
    from random import Random
    from math import pi
    rng=Random(111)
    snow=bpy.data.materials['snow']
    stone=bpy.data.materials['stone']
    g=bpy.data.collections['20 · 残雪与风积']
    curb=Mesh()
    chunks=Mesh()
    banks=Mesh()
    for s in (-1,1):
        for start,end,x0,x1 in [(-278,-158,13,13),(-158,-85,13,20),(-65,-44.7,20,30)]:
            for a in (-1,1):
                for u in [-.145,.145]:
                    curb.strip([[(s*x+a*3.95+u,y,z) for z in [-.069,.093]] for x,y in [(x0,start),(x1,end)]],stone)
            for u in (-.145,.145):
                curb.strip([[(s*6+u,y,z) for z in [-.069,.093]] for y in (start,end)],stone)
        for start,end in [(-231,-166.9),(-145,-85),(-65,-44.92)]:
            for j in range(round((end-start)*5.72)):
                cy=rng.uniform(start,end)
                cx=s*(4.734+.756*field(cy,4.76*s,.33)+rng.uniform(-1.29,1.257))
                r=rng.uniform(.019,.21)*(.833+.45*field(cx,cy))
                for k in range(rng.randint(2,6)):
                    pos=V((cx+rng.gauss(0,.204),cy+rng.gauss(0,.356),.034))
                    rad=r*(1 if not k else rng.uniform(.156,.535))
                    # A broken rim, plus a flatter wet core in contact with the paving.
                    edge=[V((cos(i*pi/4)*rad*.831,sin(i*pi/4)*rad*1.267,0))*rng.uniform(.5,1.4) for i in range(8)]
                    chunks.strip([[pos+v*u+Z*dz for v in edge] for u,dz in
                                  [(1,-.007),(.861,.003+.091*rad),(.04,.004+.134*rad)]],snow,True,True)
        for x0 in (0,-20,20):
            rows=[]
            for j in range(141):
                t=(j-70)/70
                y=-75+t*10
                z=.045+1.46*max(0,1-t*t)**1.28
                x=x0+s*(6.25 if x0==0 else 3.153)
                w=(.864 if x0==0 else 1.017)*(1+.473*field(x,y,.58))
                row=[]
                for k in range(12):
                    gk=k/11
                    dx=.284-w*gk*2
                    f=field(x+dx*s,y,2.46)
                    dz=(.076+.083*field(x+dx*s,y,.74)+.043*f)*exp(-5.46*(gk-.236)**2)-.013
                    if k in (0,11): dz=-.028
                    row.append((x+dx*s,y,z+dz))
                rows.append(row if s<0 else row[::-1])
            banks.strip(rows,snow,smooth=True)
    for obj in g.objects:
        if not obj.name.startswith('阴阶'): continue
        for v in obj.data.vertices:
            q=v.co+obj.location
            d=min(abs(abs(q.x)-6.27),abs(abs(q.x)-30.01)*.76)
            if d>2.91: continue
            v.co.z-=max(0,.052*(1-(d/2.91)**2)+.072*field(q.x,q.y,1.86))
        obj.data.update()
    curb.finish('实砌 · 道牙',g)
    chunks.finish('融雪 · 碎缘',g)
    banks.finish('临水 · 桥面留雪',g)
