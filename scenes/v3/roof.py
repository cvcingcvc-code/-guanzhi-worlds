"""Tiled imperial hip roof. Coordinates (s, v, h) follow the eave, inwards, up."""
from math import pi, sin, cos, exp
from random import Random
from mathutils import noise
from meshkit import Mesh, V, Z, group, TAU

def solid_strip(mesh,rows,mat,smooth=True):
    # end faces stay planar for the profiled boards
    first=len(mesh.v)
    mesh.strip(rows,mat,True,smooth)
    size=len(rows[0])
    mesh.face(tuple(reversed(range(first,first+size))),mat)
    mesh.face(tuple(range(len(mesh.v)-size,len(mesh.v))),mat)

class Pitch:
    def __init__(self,w=37.82,d=21.72,eave=18.13,rise=12.43,side=0,base=(0,0),wing=2.04):
        self.w,self.d,self.h,self.rise=w,d,eave,rise
        self.side=side
        self.length=d if side%2 else w
        self.x,self.y=base
        self.wing=wing
        self.out=V(((0,-1,0),(1,0,0),(0,1,0),(-1,0,0))[side])
        self.along=Z.cross(self.out)

    def pt(self,s,v,z=0):
        if self.side%2:
            x,y=(self.w-v,s) if self.side==1 else (-self.w+v,-s)
        else:
            x,y=(s,-self.d+v) if self.side==0 else (-s,self.d-v)
        up=self.rise*(max(0,v)/self.d)**1.61+self.wing*(abs(x)/self.w)**5*(abs(y)/self.d)**3
        return V((self.x+x,self.y+y,self.h+up+z))

def rosette(mesh,p,normal,axis,r,m,petals=8):
    # A lotus ring modelled in relief on a round end cap.
    def polar(rad,t,h):
        return p+axis*(r*rad*cos(t))+Z*(r*rad*sin(t))+normal*(r*h)
    for k in range(petals):
        t=TAU*k/petals
        i=len(mesh.v)
        mesh.v.extend([tuple(polar(a,t+b,h)) for a,b,h in
                       ((.19,0,0),(.43,-.25,.025),(.73,0,.04),(.43,.25,.025),(.45,0,.168))])
        for j in range(4):
            mesh.face((i+j,i+(j+1)%4,i+4),m)
    mesh.rod(p,p+normal*r*.159,(r*.211,r*.123),m,10)

def eave(g,m,p,span,n,reach,label,carved=True):
    """Lay full courses. The next tile laps over its downhill neighbour."""
    tube,pan,ends,support=Mesh(),Mesh(),Mesh(),Mesh()
    pitch=span/n
    rad=pitch*.286
    offset=-.315
    layers=round((reach-offset)/.428)
    vertical=(reach-offset)/layers
    rng=Random(6378+p.side)
    pt=p.pt
    def at(i):
        return pitch*(i-n/2)
    def rib(s,v,a,top=True):
        return pt(s+rad*cos(a),v,.119+rad*sin(a)+(.0 if top else -.023))
    def glaze():
        return rng.choices([m['honey'],m['ochre'],m['topaz']],[.73,.19,.08])[0]
    for i in range(n+1):
        s=at(i)
        for k in range(layers):
            lo=offset+k*vertical
            hi=lo+vertical+.046
            # The lip is raised towards the exposed end, recessed towards the socket.
            rows=[]
            for v,dz in [(lo,.014),(hi,-.009)]:
                row=[rib(s,v,pi*j/8)+Z*dz for j in range(9)]
                row.extend([rib(s,v,pi,False)+Z*dz,rib(s,v,pi/2,False)+Z*dz,rib(s,v,0,False)+Z*dz])
                rows.append(row[::-1])
            solid_strip(tube,rows,glaze())
            if i<n:
                center=s+pitch/2
                rows=[]
                for v,dz in [(lo+.052,.019),(hi+.052,0)]:
                    row=[pt(center+pitch*.5*t,v,.055+.064*t*t+dz) for t in (-1,-.67,-.333,0,.333,.67,1)]
                    row.extend([pt(center+pitch*.5*t,v,.032+.064*t*t+dz) for t in (1,0,-1)])
                    rows.append(row)
                solid_strip(pan,rows,glaze())
        q=pt(s,offset,.123)
        normal=p.out
        ends.rod(q-normal*.029,q+normal*.038,(rad*1.09,rad*1.12),m['honey'],18)
        ends.rod(q+normal*.038,q+normal*.044,rad*.866,m['ochre'],18)
        if carved:
            rosette(ends,q+normal*.044,normal,p.along,rad,m['topaz'])
        if i<n:
            # Pendant drip, lobed centre, flared shoulders over two adjacent runs.
            rows=[]
            shape=[(-1,.107),(-.5,.072),(0,.057),(.5,.072),(1,.107),
                   (.76,.016),(.393,-.018),(0,-.086),(-.393,-.018),(-.76,.016)]
            for v in (offset+.039,offset+.086):
                rows.append([pt(s+pitch*.5*(1+t),v,z) for t,z in shape])
            solid_strip(ends,rows,m['honey'],False)
            if carved:
                ends.tube([pt(s+pitch*.5*(1+t*.84),offset+.036,z+.024)
                           for t,z in shape[4:]],.009,m['topaz'],5)
                ends.ball(pt(s+pitch*.5,offset+.037,.014),(.021,.014,.029),m['topaz'],7,4)
    # A dark backing, behind the tile joints and beyond the former fascia.
    for z1,z2,v,mat in [(-.099,.055,-.228,'earth'),(-.18,-.09,-.206,'cinnabar'),
                        (-.24,-.17,-.19,'jade'),(-.268,-.235,-.198,'brass')]:
        support.strip([[pt(at(i),u,z) for u,z in [(v,z1),(v,z2),(.03,z2),(.03,z1)]]
                       for i in range(n+1)],m[mat],True)
    for mesh,name in [(tube,'筒瓦'),(pan,'板瓦'),(ends,'莲瓣当与滴水'),(support,'瓦口木')]:
        mesh.finish(label+' · '+name,g)
    return pitch

def cornice(g,m,p,span,n,reach,label):
    cover=Mesh()
    pitch=span/n
    nx=n*13
    nv=round(reach*12)
    rows=[]
    # The folded edge returns below the plate, keeping snow at the lip a solid profile.
    for j in range(-4,nv+1):
        row=[]
        for i in range(nx+1):
            s=span*(i/nx-.5)
            x=s+p.x+p.side*23.8
            gust=noise.noise((x*.78,8.42,1.27))*.33+noise.noise((x*3.51,16,1))*.109
            crown=(.5+.5*cos(TAU*i/13))**2
            start=max(-.178,-.052+.566*max(0,sin(x*1.47+2.41))+gust+.019*cos(i*2.4))+.082*crown
            f=max(0,j)/nv
            v=start*(1-f)+reach*f
            if j<0:
                v-=.029*sin(-j*pi/5)
            lip=1-exp(-max(0,v-start)*2.34)
            pocket=noise.noise((x*.412,v*.58,8.7))*.159+noise.noise((x*1.66,v*2.48,2.1))*.047
            grain=noise.noise((x*7,v*7,.46))*.012
            drift=.168+.028*sin(x*2+v*.62)+.027*cos(v*.87-2.51*x)+pocket+grain
            edge=[.0,.27,.52,.77,.94][j+4] if j<0 else 1
            thick=.057*edge+max(-.052,drift-.048)*lip**.714
            z=.048+.012*edge+thick+(.062+.043*edge-.065*lip)*crown
            row.append(p.pt(s,v,z))
        rows.append(row)
    cover.strip(rows,m['snow'],smooth=True)
    cover.finish(label+' · 吹积雪',g)

def prototype(m):
    g=group('10 · 明间瓦作试装')
    p=Pitch()
    span=68/11
    eave(g,m,p,span,20,7.15,'承霁明间')
    cornice(g,m,p,span,20,7.15,'承霁明间')
