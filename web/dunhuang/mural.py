"""Export a painted three-dimensional scene, its camera path and selected moving objects.

Pigment and ink are physical meshes. No screen-space layers or camera images enter the GLB.
Animated rigid parts get glTF TRS channels. Deforming parts use evaluated vertex deltas.
"""
import argparse
from collections import Counter
import math
from pathlib import Path
import time

import bpy
from mathutils import Matrix
import numpy as np

from export import Model, UP, sha
from mural_rig import Skin, armature


def visible(ob):
    return (ob.type in {'MESH', 'CURVE', 'SURFACE', 'FONT'} and not ob.hide_render
            and ob.visible_camera and not ob.get('dh_skip') and not any(c.hide_render for c in ob.users_collection))


def moving(ob):
    if ob.type == 'MESH':
        shapes = ob.data.shape_keys
        if ob.get('dh_water') or (shapes and {'起','伏'} <= set(shapes.key_blocks.keys())):
            return True
    while ob:
        if 'dh_motion' in ob:
            return bool(ob['dh_motion'])
        ob = ob.parent
    return False


def pigment(material):
    if not material or 'dh_color' not in material:
        raise ValueError('Supply linear dh_color for '+str(material))
    colour = np.array(material['dh_color'][:3], dtype='<f4')
    if colour.shape != (3,) or not np.all((colour >= 0) & (colour <= 1)):
        raise ValueError('Colour beyond the SDR gamut on '+material.name)
    nodes = {n.label: n for n in material.node_tree.nodes} if material.use_nodes else {}
    # A zero multiplier is reserved for unwashed colours such as ink, chalk and gilding.
    gradient = nodes.get('赋形')
    if gradient:
        lo, hi = (gradient.inputs[name].default_value for name in ('To Min','To Max'))
        direction = gradient.inputs['Value'].links[0].from_node.inputs[1].default_value[:]
        return colour, (lo+hi)/2, np.asarray(direction)*(hi-lo)/2
    if '罩染' not in nodes and material.use_nodes:
        # The painted river uses a different small variation on the colour
        # fields. Reserve a negative value for its specific wash.
        for node in material.node_tree.nodes:
            if node.type=='EMISSION' and node.inputs[1].is_linked:
                curve = node.inputs[1].links[0].from_node
                if curve.type=='MAP_RANGE':
                    limits = [curve.inputs[k].default_value for k in ('To Min','To Max')]
                    if not np.allclose(limits,[.627,1.327]):
                        raise ValueError('Unexpected wash on '+material.name)
                    return colour, -1., None
    return colour, float('罩染' in nodes), None


def point_cloud(mesh):
    xyz = np.empty((len(mesh.vertices), 3), dtype='<f4')
    mesh.vertices.foreach_get('co', xyz.ravel())
    return xyz


def transform(points, matrix):
    return points @ matrix[:3,:3].T+matrix[:3,3]


def lit_petal(material):
    return (material.name.startswith('入夜 · ') and material.node_tree.animation_data and
            material.node_tree.animation_data.action is not None)


def petal_gain(material):
    nodes=material.node_tree.nodes
    gain=next((n for n in nodes if n.label=='灯明'),None)
    if gain:
        assert gain.operation=='MULTIPLY'
        return gain.inputs[1].default_value
    glow=next(n for n in nodes if n.type=='EMISSION')
    assert not glow.inputs[1].is_linked
    return glow.inputs[1].default_value


def base(obj, motion, palette, counts, dusk=False):
    mesh = obj.to_mesh()
    try:
        if not mesh or not mesh.polygons:
            return None
        mesh.calc_loop_triangles()
        tris = np.empty((len(mesh.loop_triangles),3), dtype='i')
        mesh.loop_triangles.foreach_get('loops', tris.ravel())
        loops = np.empty(len(mesh.loops), dtype='i')
        mesh.loops.foreach_get('vertex_index', loops)
        normals = np.empty((len(loops),3), dtype='<f4')
        mesh.corner_normals.foreach_get('vector', normals.ravel())
        materials = np.empty(len(mesh.polygons), dtype='i')
        mesh.polygons.foreach_get('material_index', materials)
        first = np.empty(len(mesh.polygons), dtype='i')
        mesh.polygons.foreach_get('loop_start', first)
        ids = np.repeat(materials, np.diff(first, append=len(loops)))
        matrix = np.asarray(UP @ obj.matrix_world, dtype='<f4')
        points = point_cloud(mesh)
        xyz = transform(points, matrix)
        # One vertex per position/colour/wash. Keep distinct source IDs on animated parts.
        dye = mesh.color_attributes.get('Dye')
        if dusk and dye:
            raise ValueError('Unsupported portrait in the lamp scene')
        raw = np.zeros((len(loops),15 if dye else (9 if dusk else 8)), dtype='<f4')
        raw[:,:3] = xyz[loops]
        if dye:
            if dye.domain!='POINT':
                raise ValueError('Expected point colours on '+obj.name)
            paint = np.empty((len(points),4),dtype='<f4')
            dye.data.foreach_get('color',paint.ravel())
            raw[:,3:6] = np.clip(paint[loops,:3],0.,1.)
        if motion:
            raw[:,7] = loops
        normal = normals @ np.linalg.inv(np.asarray(obj.matrix_world)[:3,:3])
        normal /= np.maximum(1e-16,np.linalg.norm(normal, axis=1, keepdims=True))
        if dye:
            raw[:,8:11] = normal[:,[0,2,1]]*np.array([1.,1.,-1.])
            raw[np.linalg.norm(normal,axis=1)<.9,8:11] = (0.,1.,0.)
        for slot in np.unique(ids):
            material = obj.material_slots[slot].material if obj.material_slots else None
            if material not in palette:
                palette[material] = pigment(material)
            rgb, gain, light = palette[material]
            where = ids == slot
            if not dye:
                raw[where,3:6] = rgb
            elif material.use_nodes:
                for shader in material.node_tree.nodes:
                    if shader.type=='MAP_RANGE' and shader.interpolation_type=='SMOOTHSTEP':
                        raw[where,11]=shader.inputs['From Max'].default_value
                        raw[where,14]=shader.inputs['From Min'].default_value
                    elif shader.type=='MIX_RGB' and shader.blend_type=='MULTIPLY':
                        if shader.label=='裙里 · 赭影':
                            if not np.allclose(shader.inputs[2].default_value[:3],(.395,.278,.236)):
                                raise ValueError('Unexpected lining tint on '+material.name)
                            raw[where,13]=1.
                        elif not shader.inputs[0].is_linked:
                            raw[where,12]=shader.inputs[0].default_value
            raw[where,6] = gain if light is None else gain + normal[where] @ light
            if dusk and lit_petal(material):
                raw[where,8]=1.
        if not np.isfinite(raw).all():
            raise ValueError('Nonfinite vertices on '+obj.name)
        corners = raw[tris,:3]
        area = np.cross(corners[:,1]-corners[:,0], corners[:,2]-corners[:,0])
        keep = np.linalg.norm(area, axis=1)>1e-13
        counts['degenerate'] += int((~keep).sum())
        if not keep.any():
            return None
        tris = tris[keep]
        if np.linalg.det(matrix[:3,:3])<0:
            tris = tris[:,::-1]
        # Avoid sorting the full triangle stream for long, finely outlined strokes.
        records = raw.view('V'+str(raw.strides[0])).ravel()[tris.ravel()]
        _, used, indices = np.unique(records, return_index=True, return_inverse=True)
        order = np.argsort(used)
        lookup = np.empty(len(used), dtype='u4')
        lookup[order] = np.arange(len(used))
        chosen = tris.ravel()[used[order]]
        geometry = raw[chosen]
        refs = loops[chosen] if motion else None
        return dict(name=obj.name, vertices=np.delete(geometry,7,axis=1), indices=lookup[indices], refs=refs,
                    loops=loops if motion else None, verticesCount=len(points), basis=matrix)
    finally:
        obj.to_mesh_clear()


def add_piece(model, counts, name, parts):
    verts, ix = [], []
    offset = 0
    for part in parts:
        verts.append(part['vertices'])
        ix.append(part['indices']+offset)
        offset += len(part['vertices'])
    data = np.concatenate(verts)
    idx = np.concatenate(ix).astype('<u2' if offset < 65535 else '<u4')
    colour = np.full((offset,4),65535,dtype='<u2')
    colour[:,:3] = np.rint(data[:,3:6]*65535)
    attrs = dict(POSITION=model.attribute(data[:,:3],'POSITION'),
                 COLOR_0=model.attribute(colour,'COLOR_0'),
                 _DH_WASH=model.attribute(data[:,6],'_DH_WASH'))
    if data.shape[1]==14:
        attrs.update(NORMAL=model.attribute(data[:,7:10],'NORMAL'),_DH_INK=model.attribute(data[:,10:14],'_DH_INK'))
    if data.shape[1]==8:
        attrs['_DH_GLOW']=model.attribute(data[:,7],'_DH_GLOW')
    prim = dict(attributes=attrs,indices=model.attribute(idx,'indices'),material=0)
    item = dict(name=name,primitives=[prim])
    mesh = len(model.doc['meshes'])
    model.doc['meshes'].append(item)
    index = len(model.doc['nodes'])
    model.add_node(name=name,mesh=mesh)
    counts['vertices'] += len(data)
    counts['triangles'] += len(idx)//3
    return index, item


def sample_camera(deps, camera, frame):
    obj = camera.evaluated_get(deps)
    matrix = UP @ obj.matrix_world.normalized()
    proj = obj.calc_matrix_camera(deps,x=1920,y=1080)
    if obj.data.type != 'PERSP' or obj.data.shift_x or obj.data.shift_y:
        raise ValueError('Expected a centred perspective camera')
    q = matrix.to_quaternion()
    return [frame,*matrix.translation,q.x,q.y,q.z,q.w,2*math.atan(1/proj[1][1]),obj.data.dof.focus_distance]


def shape_deltas(ob,part):
    # Relative keys are an exact, compact basis for water and pen strokes. Sample
    # their weights, rather than storing a second copy of the river for every pose.
    keys = ob.data.shape_keys if ob.type=='MESH' else None
    if not keys or not keys.use_relative or ob.modifiers or len(keys.key_blocks)<2:
        return
    if any(key.vertex_group or key.mute for key in keys.key_blocks):
        return
    # The lamp's first flame is only one thousandth of its later size. Avoid
    # amplifying the float32 bind coordinates by restoring a huge world TRS.
    if np.linalg.norm(part['basis'][:3,:3],axis=0).min()<.01:
        return
    def coords(key):
        p = np.empty((len(key.data),3),dtype='<f4')
        key.data.foreach_get('co',p.ravel())
        return p if 'waterBounds' in part else p[part['refs']]
    targets,radii=[],[]
    for key in keys.key_blocks[1:]:
        delta=(coords(key)-coords(key.relative_key)) @ part['basis'][:3,:3].T
        if 'waterBounds' in part:
            # Measure the entire source mesh including the rejected geometry.
            radii.append(float(np.linalg.norm(delta,axis=1).max()))
            delta=delta[part['refs']]
        targets.append(delta)
    if radii:
        part['radii']=radii
    part.update(relative=targets,weightSamples=[],residual=0.,maxMove=0.)


def sample_mesh(obj, part):
    if 'relative' in part:
        matrix = np.asarray(UP @ obj.matrix_world,dtype='<f4')
        part['transform'].append(matrix)
        weights = np.array([k.value for k in obj.data.shape_keys.key_blocks[1:]],dtype='<f4')
        part['weightSamples'].append(weights)
        values = weights-part['weightSamples'][0]
        if 'waterBounds' in part:
            bounds=part['waterBounds']
            value=float(np.abs(values)@part['radii'])
            if not np.array_equal(matrix,part['basis']) or value>bounds['radiusM']:
                raise ValueError('Water moved outside the reduction envelope')
            bounds['maxBoundM']=max(value,bounds['maxBoundM'])
        diff = sum(v*d for v,d in zip(values,part['relative']))
        actual = transform(point_cloud(obj.data)[part['refs']],matrix)
        transform_to_frame = matrix.astype('f8') @ np.linalg.inv(part['basis'].astype('f8'))
        pos,rotation,scale = Matrix(transform_to_frame).decompose()
        predicted = transform(part['vertices'][:,:3]+diff,np.asarray(Matrix.LocRotScale(pos,rotation,scale)))
        error = np.linalg.norm(actual-predicted,axis=1)
        part['residual'] = max(part['residual'],float(error.max()))
        part['maxMove'] = max(part['maxMove'],float(np.linalg.norm(actual-part['vertices'][:,:3],axis=1).max()))
        return
    mesh = obj.to_mesh()
    try:
        loops = np.empty(len(mesh.loops), dtype='i')
        mesh.loops.foreach_get('vertex_index', loops)
        if len(mesh.vertices)!=part['verticesCount'] or not np.array_equal(loops,part['loops']):
            raise ValueError('Varying mesh topology on '+obj.name)
        xyz = point_cloud(mesh)[part['refs']]
        matrix = np.asarray(UP @ obj.matrix_world, dtype='<f4')
        part['points'].append(transform(xyz, matrix))
        part['transform'].append(matrix)
    finally:
        obj.to_mesh_clear()


def basis_vectors(samples,ref,tolerance):
    """Build a compact linear basis at the original time resolution.

    A fresh target for every pose is unnecessary. At each step choose the
    frame with the worst remaining vertex error and remove its contribution
    from the sequence. Test the final float32 reconstruction at *all* points.
    """
    delta = np.ascontiguousarray(samples-ref,dtype='<f4').reshape(len(samples),-1)
    residual = delta.copy()
    basis,weights = [],[]
    def errors(rows):
        v = rows.reshape(len(samples),-1,3)
        return np.einsum('ijk,ijk->ij',v,v).max(axis=1)
    while len(basis)<96:
        worst = errors(residual)
        k = int(worst.argmax())
        if basis and worst[k]<(.82*tolerance)**2:
            break
        vector = residual[k].copy()
        value = (residual @ vector)/np.dot(vector,vector)
        residual -= value[:,None]*vector[None,:]
        basis.append(vector)
        weights.append(value)
    w = np.asarray(weights,dtype='<f4').T
    vectors = np.asarray(basis,dtype='<f4')
    worst = float(np.sqrt(errors(delta-w@vectors).max()))
    if worst>tolerance:
        raise ValueError('Motion residual above tolerance: '+str(worst))
    return vectors.reshape(-1,len(ref),3),w,worst


class Motion:
    def __init__(self,model,frames,fps):
        self.model = model
        self.frames = np.array(frames,dtype='<f4')
        self.seconds = (self.frames-frames[0])/fps
        self.inputs = {}
        self.clip = dict(name='画中风物',samplers=[],channels=[])

    def stream(self,data,key):
        values = np.asarray(data, dtype='<f4')
        if not np.isfinite(values).all():
            raise ValueError('Animation contains invalid numbers')
        n = self.model.attribute(values,key)
        accessor = self.model.doc['accessors'][n]
        self.model.doc['bufferViews'][accessor['bufferView']].pop('target')
        if key == 'time':
            accessor.update(min=[float(values[0])],max=[float(values[-1])])
        return n

    def channel(self,node,path,values,keys=None):
        keys = tuple(range(len(self.frames))) if keys is None else tuple(keys)
        if keys not in self.inputs:
            self.inputs[keys] = self.stream(self.seconds[list(keys)],'time')
        sampler = len(self.clip['samplers'])
        self.clip['samplers'].append(dict(input=self.inputs[keys],output=self.stream(values,path),interpolation='LINEAR'))
        self.clip['channels'].append(dict(sampler=sampler,target=dict(node=node,path=path)))

    def trs(self,node,transforms):
        tracks = dict(translation=[],rotation=[],scale=[])
        for i,mat in enumerate(transforms):
            pos,q,scale = Matrix(mat).decompose()
            data = [q.x,q.y,q.z,q.w]
            if i and np.dot(data,tracks['rotation'][-1])<0:
                data = [-v for v in data]
            tracks['translation'].append(pos[:])
            tracks['rotation'].append(data)
            tracks['scale'].append(scale[:])
        for key,data in tracks.items():
            if np.ptp(np.array(data),axis=0).max()>1e-7:
                self.channel(node,key,data)

    def add(self,part,tolerance):
        transforms = np.asarray(part['transform'],dtype='f8') @ np.linalg.inv(part['basis'].astype('f8'))
        if 'relative' in part:
            if part['residual'] > tolerance:
                raise ValueError('Shape reconstruction changed on '+part['name']+' by '+str(part['residual']))
            delta = part['relative']
            weights = np.asarray(part['weightSamples']) - part['weightSamples'][0]
            part['mesh']['weights'] = [0.]*len(delta)
            part['mesh']['primitives'][0]['targets'] = [
                dict(POSITION=self.model.attribute(vector,'POSITION')) for vector in delta]
            self.channel(part['node'],'weights',weights.ravel())
            self.trs(part['node'],transforms)
            return dict(name=part['name'],node=part['node'],vertices=len(delta[0]),peakM=part['maxMove'],
                        method='morph',targets=len(delta),keys=len(weights),maxSampleErrorM=part['residual'])
        points = np.asarray(part['points'])
        ref = part['vertices'][:,:3]
        peak = float(np.linalg.norm(points-ref,axis=2).max())
        report = dict(name=part['name'],node=part['node'],vertices=len(ref),peakM=peak)
        if peak < 1e-6:
            return dict(**report,method='static')
        error = 0.
        for i,mat in enumerate(transforms):
            pos,quat,scale = Matrix(mat).decompose()
            rebuilt = np.asarray(Matrix.LocRotScale(pos,quat,scale))
            error = max(error,float(np.linalg.norm(points[i]-transform(ref,rebuilt),axis=1).max()))
        if error <= min(tolerance, .00005):
            self.trs(part['node'],transforms)
            return dict(**report,method='TRS',keys=len(points),maxSampleErrorM=error)
        basis,weights,worst = basis_vectors(points,ref,tolerance)
        mesh = part['mesh']
        mesh['weights'] = [0.]*len(basis)
        mesh['primitives'][0]['targets'] = [
            dict(POSITION=self.model.attribute(delta,'POSITION')) for delta in basis
        ]
        self.channel(part['node'],'weights',weights.ravel())
        return dict(**report,method='morph',targets=len(basis),keys=len(points),maxSampleErrorM=worst)


def glow_controls(material):
    nodes={n.label:n for n in material.node_tree.nodes}
    fall=nodes['灯影']
    assert fall.interpolation_type=='SMOOTHSTEP' and not fall.inputs['To Max'].default_value
    near,far=(float(fall.inputs[k].default_value) for k in ('From Min','From Max'))
    tint=list(nodes['朱砂与泥金'].inputs[0].default_value[:3])
    assert 0<=near<far and all(0<=v<=1 for v in tint)
    return dict(near=near,far=far,tint=tint,samples=[])


def sample_glow(material,deps):
    nodes={n.label:n for n in material.evaluated_get(deps).node_tree.nodes}
    x,y,z=nodes['距盏底'].inputs[1].default_value
    gain=nodes['灯影'].inputs['To Min'].default_value
    return [x,z,-y,gain]


def extract(blend, output, frame, stride, tolerance, crop=False):
    if bpy.app.version != (4,5,17):
        raise ValueError('Requires Blender 4.5.17')
    begin = time.monotonic()
    bpy.ops.wm.open_mainfile(filepath=str(blend.resolve()), load_ui=False, use_scripts=False)
    sc = bpy.context.scene
    if bpy.data.libraries or list(bpy.utils.blend_paths(absolute=True,packed=False)):
        raise ValueError('Use a packed blend file')
    if not sc.get('dh_mural') or sc.unit_settings.scale_length!=1:
        raise ValueError('Use a marked mural scene in metres')
    settings = sc.view_settings
    if (settings.view_transform,settings.look,settings.exposure,settings.gamma)!=('Standard','None',0,1):
        raise ValueError('Check mural colour management')
    if not sc.frame_start<=frame<sc.frame_end or stride<=0 or tolerance<=0:
        raise ValueError('Invalid frame range or sampling precision')
    bounds=None
    if crop:
        from mural_bounds import ViewBounds
        cameras=[]
        for number in range(frame,sc.frame_end+1):
            sc.frame_set(number)
            deps=bpy.context.evaluated_depsgraph_get()
            cameras.append(sample_camera(deps,sc.camera,number))
        bounds=ViewBounds(cameras,any(o.get('dh_water') for o in sc.objects))
    sc.frame_set(frame)
    deps = bpy.context.evaluated_depsgraph_get()
    model = Model(sc.name,sha(blend),frame)
    model.add_camera(sc.camera,deps)
    model.doc['extensionsUsed'] = ['KHR_materials_unlit']
    model.doc['materials'].append(dict(name='矿彩与勾线',doubleSided=True,extensions={'KHR_materials_unlit':{}}))
    background = next(n for n in sc.world.node_tree.nodes if n.type=='BACKGROUND')
    sky = [float(c*background.inputs[1].default_value) for c in background.inputs[0].default_value[:3]]
    horizon = None
    if any(i.is_linked for i in list(background.inputs)[:2]):
        ramp = background.inputs[0].links[0].from_node
        gain = background.inputs[1].links[0].from_node
        if ramp.label!='金霞与青霭' or gain.label!='浅斑' or len(ramp.color_ramp.elements)!=5:
            raise ValueError('Unknown world gradient')
        source = gain.inputs['Value'].links[0].from_node
        steps = [[p.position,*p.color[:3]] for p in ramp.color_ramp.elements]
        horizon = dict(steps=steps,scale=source.inputs['Scale'].default_value,
                       low=gain.inputs['To Min'].default_value,high=gain.inputs['To Max'].default_value)
        sky = steps[0][1:]
    counts, palette = Counter(), {}
    still, animated, rigs = [], [], {}
    for ob in sorted(sc.objects,key=lambda o:o.name):
        if not visible(ob):
            continue
        rig = armature(ob)
        dynamic = bool(rig) or moving(ob)
        part = base(ob.evaluated_get(deps),dynamic,palette,counts,sc.get('dh_shot')=='dusk')
        if part is None:
            continue
        if bounds:
            if not dynamic and not bounds.trim(part):
                continue
            if dynamic and (ob.get('dh_water') or ob.name=='风过 · 水纹皴线'):
                bounds.trim(part,.10)
        counts['objects'] += 1
        if dynamic:
            node, mesh = add_piece(model,counts,ob.name,[part])
            part.update(node=node,mesh=mesh,points=[],transform=[])
            if rig:
                if rig not in rigs:
                    rigs[rig]=Skin(rig)
                part['source']=ob
                rigs[rig].attach(ob,part,model)
            else:
                shape_deltas(ob,part)
                if 'waterBounds' in part and 'radii' not in part:
                    raise ValueError('A trimmed surface must have fixed relative keys')
                if ob.get('dh_water'):
                    model.doc['nodes'][node]['extras']=dict(dh_water=True)
                animated.append(part)
        else:
            still.append(part)
    for width in sorted({part['vertices'].shape[1] for part in still}):
        add_piece(model,counts,'丹青'+str(width),[p for p in still if p['vertices'].shape[1]==width])
    if not counts['triangles']:
        raise ValueError('Empty mural')
    del still
    frames = sorted(set(range(frame,sc.frame_end,stride)) | {sc.frame_end,(frame+sc.frame_end)//2})
    fps = sc.render.fps/sc.render.fps_base
    animation = Motion(model,frames,fps)
    lamp=None
    if sc.get('dh_shot')=='dusk':
        light,=[m for m in palette if m.use_nodes and any(n.label=='灯影' for n in m.node_tree.nodes)]
        lamp=glow_controls(light)
        petals=[m for m in palette if lit_petal(m)]
        if not petals:
            raise ValueError('No dynamic material in the lamp scene')
        lamp.update(petals=[m.name for m in petals],brightness=[])
    trail = []
    for number in range(frame,sc.frame_end+1):
        sc.frame_set(number)
        deps = bpy.context.evaluated_depsgraph_get()
        trail.append(sample_camera(deps,sc.camera,number))
        if lamp:
            lamp['samples'].append(sample_glow(light,deps))
            values=[petal_gain(mat.evaluated_get(deps)) for mat in petals]
            if max(values)-min(values)>1.e-6:
                raise ValueError('Lighting now uses independent material curves')
            lamp['brightness'].append(values[0])
        if number not in frames:
            continue
        for skin in rigs.values():
            skin.sample(deps)
        for part in animated:
            ob = sc.objects[part['name']]
            if not visible(ob):
                raise ValueError('Keyed visibility requires an independent clip on '+ob.name)
            sample_mesh(ob.evaluated_get(deps),part)
    movement = [animation.add(part,tolerance) for part in animated]
    for part,report in zip(animated,movement):
        if 'waterBounds' in part:
            refs=part['refs']
            report['sourceSamples']=[int(refs[(len(refs)-1)*i//8]) for i in range(9)]
    skin_records=[]
    for skin in rigs.values():
        pieces,record=skin.finish(animation,tolerance)
        movement.extend(pieces)
        skin_records.append(record)
    if animation.clip['channels']:
        model.doc['animations'] = [animation.clip]
    mural = dict(sky=sky,fps=fps,trail=trail,motionFrames=frames,pigments=len(palette),motion=movement,toleranceM=tolerance,
                 palette=sc.get('dh_palette',''))
    if skin_records:
        mural['skins']=skin_records
    if bounds:
        if bounds.trail!=trail:
            raise ValueError('Camera evaluation changed between passes')
        mural['visibility']=bounds.record
    if horizon:
        mural['horizon']=horizon
    if lamp:
        if max(p[3] for p in lamp['samples'])<.1 or min(p[3] for p in lamp['samples'])>.001:
            raise ValueError('Lamp gain no longer follows its transition')
        if frame==1 and not np.allclose([lamp['brightness'][n-1] for n in (1,23,46,64,77)],
                                        [.412,.574,.75,1.064,1.]):
            raise ValueError('Check the light-up sequence on the petals')
        mural['glow']=lamp
    if any(m.use_nodes and any(n.label=='矿粉与脱色' for n in m.node_tree.nodes) for m in palette):
        mural['grains']=True
    model.scene['extras'].update(study=False,layers=1,counts=counts,mural=mural)
    model.write(output)
    print(output,counts,'camera samples',len(trail),'motion samples',len(frames),'tracks',len(animation.clip['channels']),
          'bytes',output.stat().st_size,'seconds',round(time.monotonic()-begin,2))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('blend',type=Path)
    cli.add_argument('output',type=Path)
    cli.add_argument('--frame',type=int,default=1)
    cli.add_argument('--stride',type=int,default=3)
    cli.add_argument('--tolerance',type=float,default=.001,help='Maximum residual at sampled frames, metres')
    cli.add_argument('--crop',action='store_true',help='Keep the full viewing envelope and reflection, remove unseen static triangles')
    extract(**vars(cli.parse_args()))
