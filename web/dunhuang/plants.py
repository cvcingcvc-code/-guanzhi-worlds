"""Reduced distant foliage, using the source mesh after its wind keys are evaluated.

Every object keeps its original position, orientation and scale. Distant crowns need
the full silhouette but not every individual folded leaf. Reduce blades and group
the leaves of each retained shoot into a broad three-dimensional fold.
"""
from collections import defaultdict

import numpy as np
from mathutils import Matrix


def groups(mesh):
    # The generator appends one connected strip (or one leaf) at a time, each
    # with consecutive vertices. Identify boundaries from the actual face array.
    loop = np.empty(len(mesh.loops),dtype='i')
    start = np.empty(len(mesh.polygons),dtype='i')
    ids = np.empty(len(mesh.polygons),dtype='i')
    mesh.loops.foreach_get('vertex_index',loop)
    mesh.polygons.foreach_get('loop_start',start)
    mesh.polygons.foreach_get('material_index',ids)
    low = np.minimum.reduceat(loop,start)
    high = np.maximum.accumulate(np.maximum.reduceat(loop,start))
    cuts = np.r_[0, np.flatnonzero(low[1:] > high[:-1])+1, len(start)]
    last = 0
    for a,b in zip(cuts[:-1],cuts[1:]):
        end = int(high[b-1]+1)
        yield slice(last,end), int(ids[a])
        last = end
    if last != len(mesh.vertices):
        raise ValueError('Plant layout changed')


def blades(items, draw):
    index = 0
    for p, color in items:
        if len(p)==10:
            index += 1
            if index % 3:
                continue
            root = p[0:2].mean(axis=0)
            mid = p[4:6].mean(axis=0)
            edge = (p[1]-p[0])*.95
            draw(root-edge,root+edge,mid+edge,color)
            draw(root-edge,mid+edge,mid-edge,color)
            draw(mid-edge,mid+edge,p[-1],color)
        elif len(p) in (12,15):
            n = len(p)//3
            a,mid,b = p.reshape((3,n,3)).mean(axis=1)
            edge = p[n]-mid
            draw(a,mid+edge,mid-edge,color)
            draw(mid-edge,mid+edge,b,color)
        else:
            raise ValueError('Unexpected rush topology')


def crown(items, draw):
    def stem(p, sides, color):
        rings = p.reshape((-1,sides,3))[:,[0,sides//3,2*sides//3]]
        if len(p)<50:
            rings = rings[[0,-1]]
        for a,b in zip(rings[:-1],rings[1:]):
            for k in range(3):
                draw(a[k-1],a[k],b[k],color)
                draw(a[k-1],b[k],b[k-1],color)

    turn = 0
    for i,(p, color) in enumerate(items):
        if len(p) in (50,21,18):
            stem(p,10 if len(p)==50 else 7 if len(p)==21 else 6,color)
        elif len(p)==15:
            # A short, three-ring shoot in the understory.
            a,mid,b = p.reshape((3,5,3)).mean(axis=1)
            edge = (p[5]-mid)*7.5
            hue = items[i+1][1]
            draw(a,mid+edge,mid-edge,hue)
            draw(mid-edge,mid+edge,b,hue)
            draw(a,mid+p[8]-p[6],b,color)
        elif len(p)==20:
            # Each shoot follows a 4-sided rod. Use the seed's actual curved outline,
            # the rod's anchoring point and one of its leaves' colours.
            turn += 1
            if turn%3!=1:
                continue
            if i==0 or len(items[i-1][0])!=8 or len(items[i+1][0])!=5:
                raise ValueError('Expected a branch and a folded leaf')
            root = items[i-1][0][:4].mean(axis=0)
            bud = p[:4].mean(axis=0)
            mid = p[8:12].mean(axis=0)
            tip = p[-4:].mean(axis=0)
            angle = turn*2.39996
            edge = np.array([np.cos(angle),np.sin(angle),.17])*max(.34,.22*np.linalg.norm(tip-bud))
            face = (mid+bud)*.5
            hue = items[i+1][1]
            center = mid + np.array([edge[1],-edge[0],.07])*.8
            draw(root,face+edge,center,hue)
            draw(root,center,face-edge,hue)
            draw(face-edge,center,tip,hue)
            draw(center,face+edge,tip,hue)
        elif len(p) not in (5,8):
            raise ValueError('Unexpected crown topology')


def proxy(obj, basis):
    mesh = obj.data
    points = np.empty((len(mesh.vertices),3),dtype='f')
    mesh.vertices.foreach_get('co',points.ravel())
    points = points @ np.array(basis.to_3x3(),dtype='f').T
    colors = [slot.material.diffuse_color[:3] for slot in obj.material_slots]
    parts = [(points[sl],colors[m]) for sl,m in groups(mesh)]
    xyz, rgb = [], []
    def tri(a,b,c,color):
        xyz.extend([a,b,c])
        rgb.extend([color]*3)
    (blades if obj.get('plant')=='苇' else crown)(parts,tri)
    pos = np.array(xyz,dtype='<f4').reshape((-1,3,3))
    cross = np.cross(pos[:,1]-pos[:,0],pos[:,2]-pos[:,0])
    norm = np.linalg.norm(cross,axis=1)
    valid = norm > 1e-11
    unit = cross[valid]/norm[valid,None]
    rgba = np.ones((len(rgb),4),dtype='f')
    rgba[:,:3] = rgb
    rgba = np.clip(np.rint(255*rgba),0,255).astype('u1').reshape(-1,3,4)[valid]
    return pos[valid].reshape(-1,3),np.repeat(unit,3,axis=0),rgba.reshape(-1,4)


def poplar(obj, basis):
    """Preserve the twigs and folded leaves of each near tree in the cliff scene."""
    mesh = obj.data
    mesh.calc_loop_triangles()
    points = np.empty((len(mesh.vertices),3),dtype='<f4')
    normals = np.empty_like(points)
    ids = np.empty((len(mesh.loop_triangles),3),dtype='i')
    materials = np.empty(len(ids),dtype='i')
    mesh.vertices.foreach_get('co',points.ravel())
    mesh.vertices.foreach_get('normal',normals.ravel())
    mesh.loop_triangles.foreach_get('vertices',ids.ravel())
    mesh.loop_triangles.foreach_get('material_index',materials)
    transform = np.array(basis.to_3x3(),dtype='<f4').T
    points = points @ transform
    normals = normals @ transform
    abc = points[ids]
    area = np.linalg.norm(np.cross(abc[:,1]-abc[:,0],abc[:,2]-abc[:,0]),axis=1)
    ids,materials = ids[area>1e-12],materials[area>1e-12]
    used,order = np.unique(ids.ravel(),return_inverse=True)
    normals = normals[used]
    length = np.linalg.norm(normals,axis=1)
    if np.any(length<.99):
        raise ValueError('Missing poplar normal')
    normals /= length[:,None]
    dyes = np.array([item.material.diffuse_color for item in obj.material_slots],dtype='f')
    tags = np.zeros(len(points),dtype='i')
    tags[ids] = materials[:,None]
    if not np.all(tags[ids]==materials[:,None]):
        raise ValueError('Poplar materials share a vertex')
    rgba = np.clip(np.rint(255*dyes[tags[used]]),0,255).astype('u1')
    return points[used],normals,rgba,order.astype('<u2')


def add(model, deps, scene, basis, report, grove=False):
    groups_by_name = defaultdict(list)
    prototypes = {}
    inverse = basis.inverted()
    for entry in deps.object_instances:
        ob = entry.object
        if ob.type != 'MESH':
            continue
        if grove:
            if not entry.is_instance or not ob.name.startswith('迎风 · '):
                continue
        elif not ob.get('plant'):
            continue
        name = ob.data.name
        prototypes[name] = ob.original
        groups_by_name[name].append(basis @ entry.matrix_world @ inverse)
    total = sum(len(value) for value in groups_by_name.values())
    expected = sum(1 for ob in scene.objects if (ob.instance_type=='COLLECTION' if grove else ob.get('plant')))
    if not total or total != expected:
        raise ValueError('Mismatched plant instances')
    extension = 'EXT_mesh_gpu_instancing'
    model.doc['extensionsUsed'] = [extension]
    model.doc['extensionsRequired'] = [extension]
    material = len(model.doc['materials'])
    model.doc['materials'].append(dict(name='崖前 · 白杨' if grove else '河岸 · 枝叶',doubleSided=True,
        pbrMetallicRoughness=dict(metallicFactor=0.,roughnessFactor=.78),emissiveFactor=[.009,.012,.002]))
    summary = []
    for name, transforms in sorted(groups_by_name.items()):
        obj = prototypes[name].evaluated_get(deps)
        if grove:
            pos, normal, color, ix = poplar(obj,basis)
        else:
            pos, normal, color = proxy(obj,basis)
            ix = np.arange(len(pos),dtype='<u2')
        if not len(pos) or len(pos) >= 65535:
            raise ValueError('Unexpected prototype size')
        attrs = {key:model.attribute(a,key) for key,a in [('POSITION',pos),('NORMAL',normal),('COLOR_0',color)]}
        part = dict(attributes=attrs,indices=model.attribute(ix,'indices'),material=material)
        slots = {'TRANSLATION':[], 'ROTATION':[], 'SCALE':[]}
        error = 0.
        for matrix in transforms:
            t,r,s = matrix.decompose()
            if min(s)<=0:
                raise ValueError('Use positive instance scales')
            error = max(error,float(np.max(np.abs(np.array(matrix)-np.array(Matrix.LocRotScale(t,r,s))))))
            slots['TRANSLATION'].append(tuple(t))
            slots['ROTATION'].append((r.x,r.y,r.z,r.w))
            slots['SCALE'].append(tuple(s))
        if error>1e-5:
            raise ValueError('Instance has shear')
        trs = {key:model.attribute(np.array(data,dtype='<f4'),key) for key,data in slots.items()}
        model.add_node(name=name,mesh=len(model.doc['meshes']),extensions={extension:dict(attributes=trs)})
        model.doc['meshes'].append(dict(name=name,primitives=[part]))
        report['triangles'] += len(ix)//3
        report['vertices'] += len(pos)
        report['vegetation'] += len(ix)//3*len(transforms)
        report['prototypes'] += len(ix)//3
        summary.append(dict(name=name,count=len(transforms),source=len(obj.data.loop_triangles),
                            triangles=len(ix)//3,maxMatrixError=error))
    return dict(plants=total,prototypes=summary)
