"""Downsample the original metre grids and retain the packed directional sky.

The opened Blender file is never saved. Sampling keeps the ends of every strip, the
two crest rows of distant dunes and every cell in contact with a camel's foot.
"""
import bpy
import numpy as np
from mathutils import Vector


def select(values, bands, contacts):
    """Keep original indices in the tighter passages. Do not resample at new locations."""
    keep = {0, len(values)-1}
    for lower, upper, step in bands:
        picks = np.flatnonzero((values >= lower) & (values < upper))
        if len(picks):
            keep.update(picks[::step])
            keep.add(picks[-1])
    for at in contacts:
        i = int(np.searchsorted(values, at))
        if i <= 0 or i >= len(values):
            raise ValueError('Foot outside dune')
        keep.update((i-1, i))
    return sorted(keep)


def clearance(ob, soles):
    result = []
    for point in soles:
        ok, hit, _normal, _face = ob.ray_cast(Vector((point.x, point.y, 80.)), (0., 0., -1.))
        if not ok:
            raise ValueError('Missing ground')
        result.append(point.z-hit.z)
    return np.array(result)


def patch(ob, soles=()):
    mesh = ob.data
    first = tuple(mesh.polygons[0].vertices)
    width = first[-1]
    height, remain = divmod(len(mesh.vertices), width)
    source = len(mesh.polygons)
    if (remain or first != (0, 1, width+1, width) or (width-1)*(height-1) != source or
            len(mesh.materials) != 1 or not ob.matrix_world.is_identity or ob.modifiers):
        raise ValueError('Check original landscape grid, origin and topology')
    pts = np.empty((height, width, 3), dtype='f')
    # Read the current state of the eight spring waves and night-time footprints.
    values = {}
    if mesh.shape_keys:
        values = {key.name:key.value for key in list(mesh.shape_keys.key_blocks)[1:]}
        evaluated = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
        evaluated.vertices.foreach_get('co', pts.ravel())
    else:
        mesh.vertices.foreach_get('co', pts.ravel())
    if ob.name == '沙岗 · 近脊和商路':
        x, y = pts[0,:,0], pts[:,0,1]
        if not np.all(pts[:,:,0] == x) or not np.all(pts[:,:,1] == y[:,None]):
            raise ValueError('Check near patch orientation')
        cols = select(x, [(-100,-24,1),(-24,-4.1,2),(-4.1,2,5),(2,24,3),(24,100,1)], [p.x for p in soles])
        rows = select(y, [(-14,-7,6),(-7,7,4),(7,16,3),(16,27,3),(27,55,1)], [p.y for p in soles])
    elif ob.name == '月湾 · 沙水交界':
        # Keep the shore and architectural footing denser than the outer basin.
        cols = select(pts[0,:,0], [(-500,-90,5),(-90,90,4),(90,500,5)], [])
        rows = select(pts[:,0,1], [(-360,-65,5),(-65,10,3),(10,360,5)], [])
    elif ob.name == '月湾 · 四重行波':
        rows = sorted({*range(0,height,3),height-1})
        cols = sorted({*range(0,width,3),width-1})
    else:
        rows = sorted({*range(0,height,5),height//2-1,height//2,height-1})
        cols = sorted({*range(0,width,4),width-1})
    nw, nh = len(cols), len(rows)
    vertices = pts[np.ix_(rows,cols)]
    starts = np.arange(nw*nh,dtype='i').reshape((nh,nw))[:-1,:-1].reshape((-1,1))
    ids = starts + np.array([0,1,nw+1,nw],dtype='i')
    out = bpy.data.meshes.new('展页 · '+mesh.name)
    out.vertices.add(nw*nh)
    out.vertices.foreach_set('co',vertices.ravel())
    out.loops.add(ids.size)
    out.loops.foreach_set('vertex_index',ids.ravel())
    out.polygons.add(len(ids))
    out.polygons.foreach_set('loop_start',np.arange(0,ids.size,4,dtype='i'))
    out.polygons.foreach_set('use_smooth',np.ones(len(ids),dtype=bool))
    out.materials.append(mesh.materials[0])
    for original in mesh.color_attributes:
        if original.domain != 'POINT':
            raise ValueError('Expected shore color at each vertex')
        full = np.empty((height,width,4),dtype='f')
        original.data.foreach_get('color', full.ravel())
        layer = out.color_attributes.new(name=original.name, type='FLOAT_COLOR', domain='POINT')
        layer.data.foreach_set('color',full[np.ix_(rows,cols)].ravel())
    out.update(calc_edges=True)
    ob.data = out
    receipt = dict(name=ob.name, grid=[width,height], sampled=[nw,nh], before=source*2, after=len(ids)*2)
    if values:
        receipt['keys'] = values
    if out.color_attributes:
        receipt['colors'] = [layer.name for layer in out.color_attributes]
    return receipt


def reduce(scene):
    shot = scene.get('dh_shot')
    if shot not in ('dunes','night','oasis'):
        raise ValueError('Use the landscape source')
    soles = [ob.matrix_world.translation.copy() for ob in scene.objects if ob.get('sole')]
    if shot == 'dunes' and len(soles) != 20:
        raise ValueError('Check five-camel convoy')
    if shot == 'oasis':
        grids = [patch(scene.objects[n]) for n in ('月湾 · 沙水交界','月湾 · 四重行波')]
    else:
        ground = scene.objects['沙岗 · 近脊和商路']
        offsets = clearance(ground,soles)
        grids = [patch(ground,soles)]
    for n in range(1,8):
        grids.append(patch(scene.objects[f'远丘 · {n:02}'],[]))
    omitted = 0
    for ob in scene.objects:
        if ob.type == 'MESH' and ob.active_material and ob.active_material.name == '风里 · 飞沙':
            # This Cycles-only transparent volume would otherwise hide the convoy behind flat strips.
            ob['dh_skip'] = True
            omitted += len(ob.data.loop_triangles)
    bpy.context.view_layer.update()
    delta = float(np.max(np.abs(clearance(ground,soles)-offsets))) if soles else None
    if soles and delta > .0001:
        raise ValueError('A contact cell changed')
    return dict(patches=grids, omittedDust=omitted, feet=len(soles), maxHeightChangeM=delta)


def add_sky(model, scene, report):
    """A far patch in world directions. The player re-centres it on the eye on every draw."""
    shot = scene['dh_shot']
    density, air, ridge, cap = {
        'dunes': (.0093,[1.37,.448,.113],[.332,.156,.179],24.),
        'night': (.006,[.118,.205,.286],[.055,.067,.128],27.),
        'oasis': (.0036,[1.2,.75,.405],[.521,.423,.356],40.),
    }[shot]
    haze = {'石英砂 · 滑移与涟痕': [22., density*.51, 0.], '沙脊 · 余照': [15., density*.86, cap],
            '远岫 · 紫砾': [22., density*.64, cap], '浅岸 · 湿沙到高丘': [86., density*.57, 0.]}
    for surface in model.doc['materials']:
        if surface['name'] in haze:
            mist = haze[surface['name']]
            color = [.154,.228,.294] if shot=='night' and mist[2] else air
            surface.setdefault('extras',{}).update(dh_haze=mist, dh_bottom=color, dh_top=ridge)
        if surface['name'] == '泉 · 石绿与天光':
            surface['extras'] = dict(dh_spring=True)
    image = bpy.data.images['天幕 · '+shot]
    nodes = scene.world.node_tree.nodes
    intensity = next(n.inputs['Scale'].default_value for n in nodes if n.type=='VECT_MATH' and n.operation=='SCALE')
    transform = next(n for n in nodes if n.type=='VECT_MATH' and n.operation=='MULTIPLY_ADD')
    if (not np.allclose(transform.inputs[1].default_value,[-.625,-1.25,0]) or
            not np.allclose(transform.inputs[2].default_value,[.5,.275,0]) or
            image.colorspace_settings.name != 'Non-Color'):
        raise ValueError('Check world direction mapping')
    texture = model.add_texture(image)
    mat = len(model.doc['materials'])
    surface = dict(baseColorTexture=dict(index=texture), metallicFactor=0., roughnessFactor=1.)
    model.doc['materials'].append(dict(name=image.name,pbrMetallicRoughness=surface,doubleSided=True))
    w, h = 49, 33
    x,y = np.meshgrid(np.linspace(-.76,.76,w),np.linspace(-.37,.57,h))
    vectors = np.stack((x,y,-np.sqrt(1.-x*x-y*y)),axis=-1).reshape(-1,3)
    uv = np.stack((.5+x/1.6,1.-(y+.22)/.8),axis=-1).reshape(-1,2)
    eye = model.doc['nodes'][0]['matrix'][12:15]
    pos = vectors*(2200. if shot=='oasis' else 1050.) + eye
    ids = np.arange(w*h,dtype='<u2').reshape(h,w)[:-1,:-1].reshape(-1,1)
    tris = (ids + np.array([0,1,w+1,0,w+1,w],dtype='<u2')).ravel()
    attrs = {name:model.attribute(array.astype('<f4'),name) for name,array in
             [('POSITION',pos),('NORMAL',-vectors),('TEXCOORD_0',uv)]}
    item = dict(material=mat, attributes=attrs, indices=model.attribute(tris,'indices'))
    model.add_node(name=image.name, mesh=len(model.doc['meshes']), extras=dict(dh_sky=intensity))
    model.doc['meshes'].append(dict(name=image.name,primitives=[item]))
    report['triangles'] += len(tris)//3
    report['vertices'] += len(pos)
    report['sky'] = len(tris)//3
    return dict(name=image.name, bytes=image.packed_file.size, intensity=intensity, size=list(image.size))


def sunlight(model, chunks):
    """Resolve the penumbra of the low sun on the foreground sand only.

    A hard depth comparison at this grazing angle projects each leg as a long
    black pole. Trace the real silhouettes against a disk of incident directions
    once, then reuse per-vertex visibility as the eye moves over the sand.
    """
    from math import cos, sin, pi
    from mathutils.bvhtree import BVHTree
    key = next(i for i,m in enumerate(model.doc['materials']) if m['name']=='石英砂 · 滑移与涟痕')
    verts, faces = [], []
    for data, ix in chunks.values():
        faces.extend((ix.astype('<u4').reshape(-1,3)+len(verts)).tolist())
        verts.extend(data[:,:3].tolist())
    bvh = BVHTree.FromPolygons(verts,faces,all_triangles=True)
    direction = Vector(model.scene['extras']['sun']['direction']).normalized()
    side = direction.cross(Vector((0,1,0))).normalized()
    up = side.cross(direction)
    samples, radius = 24,.026
    rays = []
    for k in range(samples):
        a = k*pi*(3.-5.**.5)
        r = ((k+.5)/samples)**.5*radius
        rays.append((direction + side*(cos(a)*r) + up*(sin(a)*r)).normalized())

    def visibility(row):
        point = Vector(row[:3])
        n = Vector(row[3:6])
        if n.dot(direction)<-radius:
            return 0.
        origin = point + n*.007
        free = sum(bvh.ray_cast(origin,d,105.)[0] is None for d in rays)
        return free/samples

    values = np.fromiter((visibility(row) for row in chunks[key][0]), dtype='<f4')
    model.scene['extras']['penumbra'] = dict(samples=samples, radiusRad=radius, vertices=len(values),
        partial=int(np.count_nonzero((values>0)&(values<1))))
    model.doc['materials'][key].setdefault('extras',{})['dh_sun'] = True
    return {key:values}
