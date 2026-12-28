"""Build each palm, wrist and five digits as one connected surface of soft clay."""
from itertools import product
import numpy as np
from mathutils import Matrix
from .form import Mesh, V


def separate_edges(field, step):
    """Resolve alternating square signs so a dual edge can only carry two faces."""
    # At the narrow gaps between fingers choose the empty passage and trim only
    # the nearer of two diagonal interior corners. A pass only removes material.
    for _ in range(32):
        edited = 0
        for i in range(3):
            f = np.moveaxis(field,i,0)
            a, b, c, d = f[:,:-1,:-1],f[:,1:,:-1],f[:,1:,1:],f[:,:-1,1:]
            amb = ((a<0)==(c<0)) & ((b<0)==(d<0)) & ((a<0)!=(b<0))
            for u,v in ((a,c),(b,d)):
                here = amb & (u<0)
                first = here & (u>v)
                u[first] = .176*step
                v[here & ~first] = .176*step
                edited += np.count_nonzero(here)
        if not edited:
            return
    raise ValueError('Finger grid did not converge')


def surface_net(field, origin, step, material):
    """Place one point per mixed cube and one outward quad per crossing edge."""
    separate_edges(field,step)
    inside = field<0.
    for axis in range(3):
        assert not inside.take([0,-1],axis=axis).any(), 'Hand exceeds the clay grid'
    active = np.zeros(np.array(inside.shape)-1,dtype=bool)
    for d in product((0,1),repeat=3):
        active |= inside[tuple(slice(q,q+n) for q,n in zip(d,active.shape))] != inside[:-1,:-1,:-1]
    cells = np.argwhere(active)
    net = np.full(active.shape,-1,dtype=int)
    net[tuple(cells.T)] = np.arange(len(cells))
    amount = np.zeros((len(cells),1),dtype='f')
    contact = np.zeros((len(cells),3),dtype='f')
    faces = []
    axis = np.eye(3,dtype=int)
    for i in range(3):
        u, v, w = axis[i],axis[(i+1)%3],axis[(i+2)%3]
        for j in (0,v,w,v+w):
            start = cells+j
            a,b = field[tuple(start.T)],field[tuple((start+u).T)]
            sel = (a<0.)!=(b<0.)
            amount[sel] += 1
            t = a[sel]/(a[sel]-b[sel])
            contact[sel] += j+t[:,None]*u
        p = np.argwhere(np.diff(inside,axis=i))
        ring = np.stack([net[tuple((p-q).T)] for q in (v+w,w,0,v)],axis=1)
        flip = ~inside[tuple(p.T)]
        ring[flip] = ring[flip,::-1]
        faces.append(ring)
    points = origin+step*(cells+contact/amount)
    mesh = Mesh()
    mesh.v = points.tolist()
    polygons = np.concatenate(faces)
    assert polygons.min()>=0
    for face in polygons.tolist():
        mesh.face(tuple(face),material,smooth=True)
    return mesh


def hand(quality, side, entry, bend, spread, material, step=None):
    """Each tapered capsule overlaps an adjacent phalanx and softens into its pad."""
    step = step or (.0064 if quality else .0121)
    origin = np.minimum([-.236,-.227,-.168],np.asarray(entry)-.114).astype('f')
    stop = np.maximum([.239,.2,.452],np.asarray(entry)+.112)
    grid = [np.arange(a,b,step,dtype='f') for a,b in zip(origin,stop)]
    x,y,z = np.ix_(*grid)
    x = side*x
    field = np.full(tuple(map(len,grid)),1.,dtype='f')

    def add(value,k):
        h = np.maximum(k-np.abs(value-field),0.)
        field[:] = np.minimum(field,value)-h*h*(.25/k)

    def sweep(p,q,r,s,k):
        a,b,c = q[0]-p[0],q[1]-p[1],q[2]-p[2]
        dx,dy,dz = x-p[0],y-p[1],z-p[2]
        t = np.clip((a*dx+b*dy+c*dz)/(a*a+b*b+c*c),0.,1.)
        add(np.sqrt((dx-a*t)**2+(dy-b*t)**2+(dz-c*t)**2)-r-(s-r)*t,k)

    def pad(p,w,d,h):
        a,b,c = p
        add((np.sqrt(((x-a)/w)**2+((y-b)/d)**2+((z-c)/h)**2)-1.)*min(w,d,h),.022)

    # Round the wrist behind the palm so the sleeve receives a continuous stem.
    sweep((side*entry[0],entry[1],entry[2]),(0.,.012,.002),.076,.064,.031)
    pad((-.004,.008,.088),.097,.052,.127)
    pad((.003,.006,.145),.107,.043,.079)
    pad((.055,-.022,.075),.052,.047,.077)
    pad((-.058,-.019,.092),.043,.032,.078)
    fingers = [(.073,.171,.204,.0236,.022),(.024,.178,.214,.0238,.003),
               (-.026,.173,.202,.0227,-.012),(-.072,.156,.178,.0209,-.032)]
    for u,root,length,r,fan in fingers:
        last = None
        for t,taper in ((.0,1.24),(.25,1.035),(.52,.982),(.761,.845),(1.,.749)):
            q = (u+spread*t*fan,.007+.013*np.sin(3.8*t)-length*bend*t*t,root+t*length)
            if last:
                sweep(last,q,r*old,r*taper,.0081 if t<.51 else .0038)
            last,old = q,taper
    palm = [(.051,-.022,.046,.042),(.086,-.037,.089,.035),
            (.116,-.047,.138,.029),(.137,-.053,.181,.026),(.146,-.07-bend*.052,.231,.0216)]
    for p,q in zip(palm,palm[1:]):
        sweep(p,q,p[3],q[3],.0126)
    if quality:
        # Shallow palm crease recessed into the single skin.
        field += .0033*np.exp(-((z-.137-.19*x-1.8*x*x)/.005)**2-((x+.021)/.052)**4)*(
            y<-.012)
        field += .0023*np.exp(-((x-.016+1.82*(z-.071)**2)/.006)**2-((z-.069)/.061)**4)*(
            y<-.026)
    return surface_net(field,origin,step,material)


def offer(figure,title,wrist,direction,outward,right,size=1.,bend=0.,spread=1.,reach=None):
    tip = V(direction).normalized()
    normal = (V(outward)-tip*tip.dot(V(outward))).normalized()
    axes = Matrix((tip.cross(normal),-normal,tip)).transposed()
    entry = axes.transposed() @ V(reach) / size if reach is not None else V((0.,.011,-.068))
    detail = figure.level==2 and not figure.shop.preview
    k = hand(detail,1. if right else -1.,entry,bend,spread,figure.shop['粉壁'])
    return figure.place(k,title,wrist,axes.to_euler(),size)
