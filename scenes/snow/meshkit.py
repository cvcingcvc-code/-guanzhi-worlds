"""Small mesh builder. Dimensions are metres, Z up. One object per editable assembly."""
import math
from math import pi, sin, cos, sqrt
import bpy
from mathutils import Vector, Matrix

V=Vector
TAU=2*pi
X=V((1,0,0))
Y=V((0,1,0))
Z=V((0,0,1))

def group(label):
    g=bpy.data.collections.new(label)
    bpy.context.scene.collection.children.link(g)
    return g

def attach(name,data,g):
    ob=bpy.data.objects.new(name,data)
    g.objects.link(ob)
    return ob

class Mesh:
    def __init__(self):
        self.v=[]
        self.f=[]
        self.ids=[]
        self.mats={}
        self.sm=[]
    def face(self,ids,m,smooth=False):
        self.f.append(ids)
        if m not in self.mats:
            self.mats[m]=len(self.mats)
        self.ids.append(self.mats[m])
        self.sm.append(smooth)
    def block(self,c,d,m,angle=0):
        x,y,z=c
        a,b,h=(t*.5 for t in d)
        u,v=cos(angle),sin(angle)
        i=len(self.v)
        for dz in [-h,h]:
            for dx,dy in [(-a,-b),(a,-b),(a,b),(-a,b)]:
                self.v.append((x+dx*u-dy*v,y+dx*v+dy*u,z+dz))
        self.face((i+3,i+2,i+1,i),m)
        self.face((i+4,i+5,i+6,i+7),m)
        for k in range(4):
            l=(k+1)%4
            self.face((i+k,i+l,i+l+4,i+k+4),m)
    def strip(self,pts,m,closed=False,smooth=False):
        # Each row follows the transverse direction. Adjacent rows join as quads.
        last=None
        for row in pts:
            i=len(self.v)
            self.v.extend(tuple(p) for p in row)
            n=len(row)
            if last is not None:
                for j in range(n if closed else n-1):
                    k=(j+1)%n
                    self.face((last+j,last+k,i+k,i+j),m,smooth)
            last=i
    def tube(self,points,r,m,n=8,smooth=True,caps=True):
        pts=list(map(V,points))
        rs=r if isinstance(r,(tuple,list)) else [r]*len(pts)
        u=None
        start=len(self.v)
        rows=[]
        for i,pt in enumerate(pts):
            d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
            if u is None:
                u=d.cross(Z if abs(d.z)<.85 else Y).normalized()
            else:
                u=(u-d*u.dot(d)).normalized()
            v=d.cross(u)
            rows.append([pt+rs[i]*(u*cos(TAU*j/n)+v*sin(TAU*j/n)) for j in range(n)])
        self.strip(rows,m,True,smooth)
        if caps:
            self.face(tuple(range(start+n-1,start-1,-1)),m)
            i=len(self.v)-n
            self.face(tuple(range(i,i+n)),m)
    def rod(self,a,b,r,m,n=10,**kw):
        self.tube([a,b],r,m,n,**kw)
    def turn(self,c,rz,m,n=16,smooth=True,angle=0):
        x,y,z=c
        self.strip([[(x+r*cos(TAU*i/n+angle),y+r*sin(TAU*i/n+angle),z+h)
                    for i in range(n)] for r,h in rz],m,True,smooth)
    def ball(self,c,r,m,n=10,rings=6):
        a,b,h=(r,r,r) if isinstance(r,(int,float)) else r
        x,y,z=c
        rows=[]
        for k in range(rings+1):
            t=pi*(k/rings-.5)
            rows.append([(x+a*cos(t)*cos(TAU*i/n),y+b*cos(t)*sin(TAU*i/n),z+h*sin(t)) for i in range(n)])
        self.strip(rows,m,True,True)
    def finish(self,name,g,bevel=0,center=True):
        if not self.v:
            return None
        me=bpy.data.meshes.new(name)
        me.from_pydata(self.v,[],self.f)
        for m in self.mats:
            me.materials.append(m)
        me.polygons.foreach_set('material_index',self.ids)
        me.polygons.foreach_set('use_smooth',self.sm)
        me.update()
        ob=attach(name,me,g)
        if center:
            org=sum((V(p) for p in ob.bound_box),V())/8
            me.transform(Matrix.Translation(-org))
            ob.location=org
        if bevel:
            b=ob.modifiers.new('Edge wear','BEVEL')
            b.width=bevel
            b.segments=2
            b.limit_method='ANGLE'
            b.angle_limit=.6
            b.harden_normals=True
            b.use_clamp_overlap=False
        return ob

def aim(ob,target):
    ob.rotation_euler=(V(target)-ob.location).to_track_quat('-Z','Y').to_euler()

def lamp(g,name,pos,color,power,size,target=None):
    data=bpy.data.lights.new(name,'AREA' if target else 'POINT')
    data.color=color
    data.energy=power
    ob=attach(name,data,g)
    ob.location=pos
    if target:
        data.shape='DISK'
        data.size=size
        aim(ob,target)
    else:
        data.shadow_soft_size=size
    return ob
