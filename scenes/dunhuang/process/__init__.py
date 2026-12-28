"""Camera-matched studies of archived, physically lit Dunhuang scenes."""
import hashlib

import bpy
import numpy as np

from coordination.protocol import require
from .edges import outline

STAGES = ('clay', 'wire', 'colour', 'light', 'final')


def capture(sc, overlays=()):
    """Fingerprint the evaluated pose, all visible surfaces and original camera."""
    graph = bpy.context.evaluated_depsgraph_get()
    pose = hashlib.sha256()
    mesh = hashlib.sha256()
    count = dict(meshes=0, vertices=0, faces=0, bones=0)
    for orig in sorted(sc.objects, key=lambda o: o.name):
        if orig in overlays:
            continue
        obj = orig.evaluated_get(graph)
        pose.update(obj.name.encode('utf8') + b'\0')
        pose.update(np.asarray(obj.matrix_world, dtype='<f4').tobytes())
        if obj.type == 'ARMATURE':
            for bone in obj.pose.bones:
                pose.update(np.asarray(bone.matrix, dtype='<f4').tobytes())
                count['bones'] += 1
        if obj.type != 'MESH':
            continue
        data = obj.data
        count['meshes'] += 1
        count['vertices'] += len(data.vertices)
        count['faces'] += len(data.polygons)
        mesh.update(obj.name.encode('utf8') + b'\0' + bytes([obj.hide_render]))
        for values, attr, n, fmt in ((data.vertices, 'co', 3, '<f4'),
                                      (data.loops, 'vertex_index', 1, '<i4'),
                                      (data.polygons, 'loop_total', 1, '<i4')):
            array = np.empty(n*len(values), dtype=fmt)
            values.foreach_get(attr, array)
            mesh.update(array.tobytes())
    cam = sc.camera
    lens = cam.data
    actions = sorted((a.name,tuple(a.frame_range)) for a in bpy.data.actions)
    return dict(**count,frame=sc.frame_current,pose=pose.hexdigest(),geometry=mesh.hexdigest(),
                actions=len(actions),action_ranges=hashlib.sha256(repr(actions).encode()).hexdigest(),
                camera=cam.name,matrix=[list(row) for row in cam.matrix_world],
                lens=lens.lens,sensor=[lens.sensor_width,lens.sensor_height],
                shift=[lens.shift_x,lens.shift_y],dof=lens.dof.use_dof,
                focus=lens.dof.focus_distance,fstop=lens.dof.aperture_fstop)


def lamps(sc):
    return [obj for obj in sc.objects if obj.type=='LIGHT' and
            not obj.hide_render and obj.data.energy>0.]


def materials(sc):
    return sorted({slot.material for obj in sc.objects if obj.type=='MESH'
                   for slot in obj.material_slots if slot.material}, key=lambda m:m.name)


def source_colour(nt, output):
    """Read the connected Base Color ahead of reflection, lighting and camera paint."""
    found = set()
    queue = [output]
    while queue:
        node = queue.pop()
        if node in found:
            continue
        found.add(node)
        queue.extend(edge.from_node for socket in node.inputs for edge in socket.links)
    sources = [node.inputs['Base Color'] for node in found if node.type=='BSDF_PRINCIPLED']
    if not sources:
        sources = [node.inputs['Color'] for node in found if node.type in ('EMISSION','BSDF_DIFFUSE')]
    require(len(sources)==1, 'expected an unambiguous base colour in '+nt.name)
    socket = sources[0]
    emit = nt.nodes.new('ShaderNodeEmission')
    if socket.is_linked:
        nt.links.new(socket.links[0].from_socket,emit.inputs['Color'])
    else:
        emit.inputs['Color'].default_value = socket.default_value
    return emit.outputs[0]


def is_wall(mat):
    return mat.name.startswith('画壁 · ')


def neutral(nt, mat):
    diffuse = nt.nodes.new('ShaderNodeBsdfDiffuse')
    level = .091 if is_wall(mat) else .482
    diffuse.inputs[0].default_value = (level,level,level,1.)
    return diffuse.outputs[0]


def wire(nt, mat):
    geom = nt.nodes.new('ShaderNodeNewGeometry')
    dot = nt.nodes.new('ShaderNodeVectorMath')
    dot.operation = 'DOT_PRODUCT'
    nt.links.new(geom.outputs['Normal'],dot.inputs[0])
    nt.links.new(geom.outputs['Incoming'],dot.inputs[1])
    paint = nt.nodes.new('ShaderNodeMixRGB')
    nt.links.new(dot.outputs['Value'],paint.inputs[0])
    if is_wall(mat):
        paint.inputs[1].default_value = (.016,.04,.047,1.)
        paint.inputs[2].default_value = (.006,.015,.022,1.)
    else:
        paint.inputs[1].default_value = (.078,.29,.28,1.)
        paint.inputs[2].default_value = (.009,.037,.056,1.)
    emit = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(paint.outputs[0],emit.inputs[0])
    return emit.outputs[0]


def prepare(sc, stage, key=None):
    require(stage in STAGES, 'unknown process study')
    lights = lamps(sc)
    require(len(lights)>=1 and not sc.get('dh_mural'), 'expected a physically lit scene')
    if key is None:
        main = max(lights,key=lambda ob: ob.data.energy)
    else:
        main = next((ob for ob in lights if ob.name==key),None)
        require(main is not None,'unknown key light')
    if stage=='light':
        for ob in lights:
            ob.hide_render = ob!=main
        world = bpy.data.worlds.new('只有主光')
        world.color = (0.,0.,0.)
        sc.world = world
    elif stage in ('clay','wire','colour'):
        for mat in materials(sc):
            require(mat.use_nodes,'expected node materials')
            nt = mat.node_tree
            output = nt.get_output_node('CYCLES')
            require(output is not None,'no material output')
            if stage=='colour':
                source = source_colour(nt,output)
            else:
                source = (neutral if stage=='clay' else wire)(nt,mat)
            nt.links.new(source,output.inputs['Surface'])
            mat.cycles.emission_sampling = 'NONE'
    if stage in ('wire','colour'):
        sc.cycles.use_denoising = False
    overlays, details = outline(sc) if stage=='wire' else (set(),{})
    bpy.context.view_layer.update()
    return main.name,overlays,details
