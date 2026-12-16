"""Thin accretions on the exposed upward faces of each glazed carving."""
from mathutils.bvhtree import BVHTree
from mathutils import noise
from meshkit import Mesh,V,X,Y,Z,cos,sin,TAU,group,bpy
from math import floor,ceil


def cover(ob,g,thick,more=()):
    mesh=ob.data
    vertices=[ob.matrix_world@v.co for v in mesh.vertices]
    indices=[list(p.vertices) for p in mesh.polygons]
    for prop in more:
        offset=len(vertices)
        vertices.extend(prop.matrix_world@v.co for v in prop.data.vertices)
        indices.extend([offset+i for i in face.vertices] for face in prop.data.polygons)
    bvh=BVHTree.FromPolygons(vertices,indices)
    x,y,z=zip(*vertices)
    pitch=.0094
    z0=max(z)+.05
    snow=bpy.data.materials['snow']
    cap=Mesh()
    samples={}
    for i in range(floor(min(x)/pitch),ceil(max(x)/pitch)+1):
        for j in range(floor(min(y)/pitch),ceil(max(y)/pitch)+1):
            q,n,_,_=bvh.ray_cast(V((pitch*i,pitch*j,z0)),-Z)
            if q is None or abs(n.z)<.42:continue
            # Probe two tangents as well as height. A narrow upward horn
            # catches very little, a broad back holds much more.
            layer=noise.noise(q*7.604)
            grit=noise.noise(q*26.817)
            d=thick*(.021+.017*layer+.004*grit)*(abs(n.z)-.38)
            if d<.0045:continue
            samples[i,j]=(q,d)
    keep=set()
    faces=[]
    for i,j in samples:
        for ids in [((i,j),(i+1,j),(i+1,j+1)),((i,j),(i+1,j+1),(i,j+1))]:
            if not all(t in samples for t in ids):continue
            ts=[samples[t][0].z for t in ids]
            if max(ts)-min(ts)>.0186:continue
            keep.update(ids)
            faces.append(ids)
    surf=[]
    pos={}
    for key in sorted(keep):
        q,d=samples[key]
        near=sum((key[0]+i,key[1]+j) in keep for i in (-1,0,1) for j in (-1,0,1))
        h=d*min(1,max(0.,(near-3)/6))-.0014
        pos[key]=len(cap.v)
        cap.v.append(q+Z*h)
        cap.v.append(q-Z*.0038)
    boundary=set()
    for ids in faces:
        a,b,c=[pos[k] for k in ids]
        cap.face((a,b,c),snow,True)
        cap.face((c+1,b+1,a+1),snow,True)
        for i,j in [(a,b),(b,c),(c,a)]:
            if (j,i) in boundary:boundary.remove((j,i))
            else:boundary.add((i,j))
    for i,j in sorted(boundary):cap.face((i,j,j+1,i+1),snow,True)
    return cap.finish('粒雪 · '+ob.name,g)


def dust(g):
    bpy.context.view_layer.update()
    caps=group('39 · 垂脊 · 粒雪')
    for ob in g.objects:
        if not ob.name.startswith('垂脊 · '):continue
        # This insert sees the southeast corner only.
        if ob.location.y>-15 or ob.location.x<20:continue
        cover(ob,caps,1.09)
