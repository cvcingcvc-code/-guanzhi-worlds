"""Translate the cliff's authored colour stops, optical veil and sky into GLB extras."""
import numpy as np


def ramp(node):
    return [[element.position, *element.color[:3]] for element in node.color_ramp.elements]


def source(socket):
    return socket.links[0].from_node if socket.is_linked else None


def material(mat, surface):
    if not mat or not mat.use_nodes:
        return
    extras = {}
    for node in mat.node_tree.nodes:
        if node.type=='VALTORGB' and node.label=='本色 · 落髹':
            tex = source(node.inputs[0])
            scale = source(tex.inputs['Vector'])
            if not scale or scale.operation!='MULTIPLY':
                raise ValueError('Missing grain axis on '+mat.name)
            axis = list(scale.inputs[1].default_value)
            extras['dh_pigment'] = dict(axis=axis, size=tex.inputs['Scale'].default_value, steps=ramp(node))
        if node.type=='MIX_SHADER' and node.label=='远处散射':
            emission = source(node.inputs[2])
            weight = source(node.inputs[0])
            amount = source(weight.inputs[0])
            distance = source(amount.inputs[0])
            if distance.operation!='SUBTRACT' or amount.operation!='MULTIPLY' or emission.type!='EMISSION':
                raise ValueError('Unexpected veil on '+mat.name)
            extras['dh_dust'] = dict(near=distance.inputs[1].default_value,rate=amount.inputs[1].default_value,
                                      color=list(emission.inputs[0].default_value[:3]))
    if extras:
        surface.setdefault('extras',{}).update(extras)


def sky(model, sc, report):
    # Give the limited view a far quad wider than the camera's angular excursion.
    # The shader samples world directions, independent of the eye's translation.
    nodes = sc.world.node_tree.nodes
    curve = next(n for n in nodes if n.type=='VALTORGB' and n.label=='逆光色带')
    cloud = next(n for n in nodes if n.type=='MIX_RGB' and n.label=='向东吹开的云')
    amp = source(cloud.inputs[0])
    bias = source(amp.inputs[0])
    tide = source(bias.inputs[0])
    stretch = source(tide.inputs['Vector'])
    values = dict(steps=ramp(curve),color=list(cloud.inputs[2].default_value[:3]),
                  threshold=bias.inputs[1].default_value,contrast=amp.inputs[1].default_value,
                  frequency=tide.inputs['Scale'].default_value,axis=list(stretch.inputs[1].default_value))
    label = '崖上 · 晴岚'
    material_id = len(model.doc['materials'])
    mat = dict(baseColorFactor=[.25,.51,.83,1],metallicFactor=0.,roughnessFactor=1.)
    model.doc['materials'].append(dict(name=label,pbrMetallicRoughness=mat,doubleSided=True))
    camera = np.array(model.doc['nodes'][0]['matrix']).reshape(4,4).T
    corners = np.array([[-1,-.7,-1],[1,-.7,-1],[1,.7,-1],[-1,.7,-1]])
    coords = camera[:3,3] + 1200*(corners @ camera[:3,:3].T)
    normals = np.tile(camera[:3,2],(4,1))
    attrs = dict(POSITION=model.attribute(coords.astype('<f4'),'POSITION'),
                 NORMAL=model.attribute(normals.astype('<f4'),'NORMAL'))
    ids = model.attribute(np.array([0,1,2,0,2,3],dtype='<u2'),'indices')
    primitive = dict(attributes=attrs,indices=ids,material=material_id)
    model.add_node(name=label,mesh=len(model.doc['meshes']),extras=dict(dh_cliff_sky=values))
    model.doc['meshes'].append(dict(name=label,primitives=[primitive]))
    report['triangles'] += 2
    report['vertices'] += 4
    report['sky'] = 2
    return values
