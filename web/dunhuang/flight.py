"""Read an evaluated pose, including Dye, independent embroidery UVs and wall projection."""
from hashlib import sha256
from io import BytesIO

import bpy
import numpy as np
from PIL import Image


def wall(model, node, pbr):
    # The source author drew the two maps in the same pixel coordinates. Bake the
    # crack coverage into the base colour and keep one mipmapped RGB texture.
    layers = [bpy.data.images['画壁 · '+key] for key in ('持莲原设色','泥层裂线')]
    inputs = [im.packed_file.data for im in layers]
    with Image.open(BytesIO(inputs[0])) as art, Image.open(BytesIO(inputs[1])) as cracks:
        if art.size != cracks.size:
            raise ValueError('Check the projected fresco layers')
        hue = Image.new('RGB',art.size,'#2c211c')
        tint = Image.composite(hue,art.convert('RGB'),cracks.convert('L'))
        tint.thumbnail((3072,2048),Image.Resampling.LANCZOS)
        result = BytesIO()
        tint.save(result,format='JPEG',quality=93,subsampling=0)
    index = model.add_texture(layers[0], result.getvalue())
    model.doc['textures'][index]['sampler'] = 0
    model.doc['samplers'] = [dict(wrapS=33071,wrapT=33071)]
    pbr['baseColorTexture'] = dict(index=index)
    dim = node.inputs['Base Color'].links[0].from_node
    if dim.type != 'MIX_RGB' or dim.blend_type != 'MULTIPLY':
        raise ValueError('Check the wall tint')
    amount = min(1.,dim.inputs[0].default_value)
    # Medium dust and plaster absorption, with the frame's actual twilight multiplier.
    tone = [(1.-amount+amount*v)*c for v,c in zip(dim.inputs[2].default_value,(.78,.66,.53))]
    model.scene['extras']['fresco'] = dict(sources=[sha256(raw).hexdigest() for raw in inputs],
        output=sha256(result.getvalue()).hexdigest(),size=tint.size,fade=amount,tint=tone)
    return tone


def surface(model, mat, node, info):
    pbr = info['pbrMetallicRoughness']
    if mat.name=='画壁 · 丹青剥蚀':
        return wall(model,node,pbr)
    if not any(n.type=='VERTEX_COLOR' and n.layer_name=='Dye' for n in mat.node_tree.nodes):
        raise ValueError('Expected Dye on '+mat.name)
    model.point_colors[len(model.palette)] = 'Dye'
    if mat.name in ('十四褶 · 小团窠','披帛 · 穿珠莲'):
        ornament = next(n.image for n in mat.node_tree.nodes if n.type=='TEX_IMAGE' and n.image.name==mat.name)
        pbr['baseColorTexture'] = dict(index=model.add_texture(ornament))
        info['extras'] = dict(dh_embroidery=.43)
    elif mat.name in ('飞天 · 泥金','飞天 · 松石'):
        pbr['roughnessFactor'] = .32 if mat.name.endswith('泥金') else .24
    return [1.,1.,1.]


def project(obj, points):
    empty = bpy.context.scene.objects['画壁 · 染色坐标']
    transform = np.array(empty.matrix_world.inverted() @ obj.matrix_world,dtype='f')
    tex = (points @ transform[:2,:3].T) + transform[:2,3]
    tex[:,1] = 1.-tex[:,1]
    if np.any(np.abs(tex.min(axis=0))>.001) or np.any(np.abs(tex.max(axis=0)-1)>.001):
        raise ValueError('Check the full projected wall')
    return tex


def group(model):
    # Keep separate material/geometry nodes even when neighbouring objects share a dye.
    meshes = model.doc['meshes']
    names = [mesh['name'] for mesh in meshes]
    for piece in ('脸','眉眼与唇','花钿与耳坠','双环髻'):
        if '持莲 · '+piece not in names:
            raise ValueError('Check the face and ornaments')
    index = names.index('持莲 · 脸')
    bounds = model.doc['accessors'][meshes[index]['primitives'][0]['attributes']['POSITION']]
    center = [(a+b)*.5 for a,b in zip(bounds['min'],bounds['max'])]
    children = [i for i in model.scene['nodes'] if 'mesh' in model.doc['nodes'][i]]
    model.scene['nodes'] = [i for i in model.scene['nodes'] if i not in children]
    model.add_node(name='一梦飞天',children=children,extras=dict(dh_layer=0))
    model.scene['extras']['face'] = center
