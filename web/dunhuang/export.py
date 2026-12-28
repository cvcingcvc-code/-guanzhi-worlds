"""Extract evaluated Blender geometry, metric perspective and PBR swatches as a self-contained GLB.

Only the new file is opened. Every layer becomes a mesh node. The optional AO pass traces
within each family, so an exploded upper layer cannot leave a painted shadow on the lower.
"""
import argparse
from collections import Counter, defaultdict
import hashlib
import json
import math
from pathlib import Path
import struct
import time

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

# Blender cameras and glTF cameras both look down local -Z, with Y up.
# Change the world basis only. Do not rotate the camera's local axes twice.
UP = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))


def sha(path):
    with path.open('rb') as fp:
        return hashlib.file_digest(fp, 'sha256').hexdigest()


def clamp(a):
    return min(1., max(0., a))


class Model:
    def __init__(self, name, digest, frame):
        self.scene = dict(name=name, nodes=[], extras=dict(frame=frame))
        self.doc = dict(asset=dict(version='2.0', generator='观止·山河 / 千年敦煌',
                                   extras=dict(blend=digest, unit='m', axis='X Z -Y')),
                        scene=0, scenes=[self.scene], nodes=[], meshes=[], materials=[],
                        bufferViews=[], accessors=[], buffers=[{}])
        self.binary = bytearray()
        self.textures = {}
        self.palette = {}
        self.point_colors = {}

    def add_node(self, **kw):
        self.scene['nodes'].append(len(self.doc['nodes']))
        self.doc['nodes'].append(kw)

    def add_data(self, raw, **kw):
        i = len(self.doc['bufferViews'])
        self.doc['bufferViews'].append(dict(buffer=0, byteOffset=len(self.binary), byteLength=len(raw), **kw))
        self.binary.extend(raw)
        self.binary.extend(b'\0' * (-len(raw) % 4))
        return i

    def attribute(self, values, key):
        data = np.ascontiguousarray(values)
        scalar = key == 'indices'
        view = self.add_data(data.tobytes(), target=34963 if scalar else 34962)
        info = dict(bufferView=view, type='SCALAR' if data.ndim==1 else 'VEC'+str(data.shape[1]),
                    count=len(data), componentType={'float32': 5126, 'uint8': 5121, 'uint16': 5123, 'uint32': 5125}[data.dtype.name])
        if key == 'POSITION':
            info.update(min=data.min(axis=0).tolist(), max=data.max(axis=0).tolist())
        if key == 'COLOR_0':
            info.update(normalized=True)
        self.doc['accessors'].append(info)
        return len(self.doc['accessors'])-1

    def add_texture(self, image, override=None):
        if image not in self.textures:
            if not image or not image.packed_file:
                raise ValueError('Pack the base-color PNG or JPEG into the source blend')
            raw = override if override is not None else image.packed_file.data
            if raw[:8] == b'\x89PNG\r\n\x1a\n':
                mime = 'image/png'
            elif raw[:3] == b'\xff\xd8\xff':
                mime = 'image/jpeg'
            else:
                raise ValueError('Use a packed PNG or JPEG')
            image_idx = len(self.textures)
            self.doc.setdefault('images', []).append(dict(bufferView=self.add_data(raw), mimeType=mime))
            self.doc.setdefault('textures', []).append(dict(source=image_idx))
            self.textures[image] = image_idx
        return self.textures[image]

    def material(self, mat):
        if mat in self.palette:
            return self.palette[mat]
        pbr = dict(metallicFactor=0., roughnessFactor=.8)
        info = dict(name=mat.name if mat else '素胎', pbrMetallicRoughness=pbr, doubleSided=True)
        rgb = [.35]*3
        if mat:
            rgb = mat.diffuse_color
            pbr.update(roughnessFactor=mat.roughness, metallicFactor=mat.metallic)
            graph = mat.node_tree if mat.use_nodes else None
            node = graph and next((n for n in graph.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if node:
                socket = node.inputs['Base Color']
                if not socket.is_linked:
                    rgb = socket.default_value
                elif socket.links[0].from_node.type == 'TEX_IMAGE':
                    image = socket.links[0].from_node.image
                    pbr['baseColorTexture'] = dict(index=self.add_texture(image))
                    rgb = [1., 1., 1.]
                elif socket.links[0].from_node.type == 'VERTEX_COLOR':
                    self.point_colors[len(self.palette)] = socket.links[0].from_node.layer_name
                    rgb = [1., 1., 1.]
                for key, name in [('roughnessFactor', 'Roughness'), ('metallicFactor', 'Metallic')]:
                    if not node.inputs[name].is_linked:
                        pbr[key] = clamp(node.inputs[name].default_value)
                emit = node.inputs['Emission Strength'].default_value
                if emit and not node.inputs['Emission Color'].is_linked:
                    info['emissiveFactor'] = [clamp(v*emit) for v in node.inputs['Emission Color'].default_value[:3]]
                if getattr(self,'portrait',None):
                    rgb = self.portrait.surface(self,mat,node,info)
            if 'dh_color' in mat:
                rgb = mat['dh_color']
            if 'dh_map' in mat:
                pbr['baseColorTexture'] = dict(index=self.add_texture(bpy.data.images[mat['dh_map']]))
        pbr['baseColorFactor'] = [clamp(v) for v in rgb[:3]] + [1.]
        if getattr(self,'cliff',None):
            self.cliff.material(mat,info)
        self.palette[mat] = len(self.doc['materials'])
        self.doc['materials'].append(info)
        return self.palette[mat]

    def add_camera(self, camera, deps):
        cam = camera.evaluated_get(deps)
        data = cam.data
        if data.type != 'PERSP' or data.shift_x or data.shift_y:
            raise ValueError('Choose a centred perspective camera')
        projection = cam.calc_matrix_camera(deps, x=1920, y=1080)
        perspective = dict(yfov=2*math.atan(1/projection[1][1]), aspectRatio=16/9,
                           znear=data.clip_start, zfar=data.clip_end)
        self.doc['cameras'] = [dict(name=cam.name, type='perspective', perspective=perspective)]
        matrix = UP @ cam.matrix_world.normalized()
        self.add_node(name=cam.name, camera=0, matrix=list(np.array(matrix).T.ravel()),
                      extras=dict(focus=data.dof.focus_distance, lens=data.lens))

    def write(self, path):
        self.doc['buffers'][0]['byteLength'] = len(self.binary)
        meta = json.dumps(self.doc, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode()
        meta += b' ' * (-len(meta) % 4)
        with path.open('xb') as f:
            f.write(struct.pack('<4s4I', b'glTF', 2, 28+len(meta)+len(self.binary), len(meta), 0x4E4F534A))
            f.write(meta)
            f.write(struct.pack('<2I', len(self.binary), 0x004E4942))
            f.write(self.binary)


def arrays(obj, model, pieces, layer):
    mesh = obj.to_mesh()
    try:
        if not mesh or not mesh.polygons:
            return
        mesh.calc_loop_triangles()
        count = len(mesh.loop_triangles)
        points = np.empty((len(mesh.vertices), 3), dtype='<f4')
        normals = np.empty((len(mesh.loops), 3), dtype='<f4')
        verts = np.empty(len(mesh.loops), dtype='i')
        tris = np.empty((count, 3), dtype='i')
        ids = np.empty(count, dtype='i')
        mesh.vertices.foreach_get('co', points.ravel())
        mesh.loops.foreach_get('vertex_index', verts)
        mesh.corner_normals.foreach_get('vector', normals.ravel())
        mesh.loop_triangles.foreach_get('loops', tris.ravel())
        mesh.loop_triangles.foreach_get('material_index', ids)
        matrix = np.array(UP @ obj.matrix_world, dtype='<f4')
        xyz = points @ matrix[:3, :3].T + matrix[:3, 3]
        if np.linalg.det(matrix[:3, :3]) < 0:
            tris = tris[:, ::-1]
        normal = normals @ np.linalg.inv(matrix[:3, :3])
        normal /= np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), 1e-15)
        interleaved = np.concatenate((xyz[verts], normal), axis=1)
        tex = None
        if getattr(model,'portrait',None) and obj.name=='画壁 · 设色':
            tex = model.portrait.project(obj,points)[verts]
        elif mesh.uv_layers.active:
            tex = np.empty((len(verts), 2), dtype='<f4')
            mesh.uv_layers.active.uv.foreach_get('vector', tex.ravel())
            tex[:, 1] = 1.-tex[:, 1]
        for index in np.unique(ids):
            mat = model.material(obj.material_slots[index].material if obj.material_slots else None)
            where = tris[ids == index].ravel()
            data = interleaved[where]
            if 'baseColorTexture' in model.doc['materials'][mat]['pbrMetallicRoughness']:
                if tex is None:
                    raise ValueError('Missing UV map on '+obj.name)
                data = np.concatenate((data, tex[where]), axis=1)
            if mat in model.point_colors:
                layer_data = mesh.color_attributes[model.point_colors[mat]]
                if layer_data.domain not in ('CORNER','POINT'):
                    raise ValueError('Use point or corner colors')
                rgb = np.empty((len(layer_data.data),4),dtype='f')
                layer_data.data.foreach_get('color',rgb.ravel())
                corner = verts[where] if layer_data.domain=='POINT' else where
                data = np.concatenate((data,rgb[corner,:3]),axis=1)
            pieces[layer][mat].append(data)
    finally:
        obj.to_mesh_clear()


def indexed(sources):
    raw = np.concatenate(sources)
    if not np.all(np.isfinite(raw)):
        raise ValueError('Non-finite geometry')
    tri = raw[:, :3].reshape(-1, 3, 3)
    cross = np.cross(tri[:, 1]-tri[:, 0], tri[:, 2]-tri[:, 0])
    valid = np.linalg.norm(cross, axis=1) > 1e-13
    dropped = np.count_nonzero(~valid)
    raw = raw.reshape(len(tri), 3, -1)[valid].reshape(-1, raw.shape[1])
    if not len(raw):
        return None, None, dropped, 0
    # A few collapsed caps on bevelled curves report a zero corner normal even
    # when one adjoining triangle is valid. Keep that triangle and use its own normal.
    bad = np.linalg.norm(raw[:, 3:6], axis=1) < .99
    repaired = np.count_nonzero(bad)
    if repaired:
        faces = cross[valid][np.flatnonzero(bad)//3]
        raw[bad, 3:6] = faces / np.linalg.norm(faces,axis=1,keepdims=True)
    # Restore order of first use after deduplication. Nearby surface points then share
    # several high bytes and the mesh decoder receives mostly short index deltas.
    _, first, ids = np.unique(raw.view('V'+str(raw.strides[0])).ravel(), return_index=True, return_inverse=True)
    order = np.argsort(first)
    unique = raw[first[order]]
    remap = np.empty(len(order), dtype='<u2' if len(unique) < 65535 else '<u4')
    remap[order] = np.arange(len(order))
    return unique, remap[ids], dropped, repaired


def occlusion(chunks, rays, radius):
    verts, faces = [], []
    for data, ix in chunks.values():
        faces.extend((ix.astype('<u4').reshape(-1, 3)+len(verts)).tolist())
        verts.extend(data[:, :3].tolist())
    bvh = BVHTree.FromPolygons(verts, faces, all_triangles=True)
    directions = []
    for k in range(rays):
        z = (k+.5)*2/rays-1
        a = k*math.pi*(3.-5.**.5)
        r = (1.-z*z)**.5
        directions.append(Vector((r*math.cos(a), r*math.sin(a), z)))

    def point(row):
        n = Vector(row[3:6])
        o = Vector(row[:3]) + n*(radius*.002)
        weight, blocked = 0., 0.
        for d in directions:
            k = n.dot(d)
            if k <= 0.:
                continue
            weight += k
            dist = bvh.ray_cast(o, d, radius)[3]
            if dist is not None:
                blocked += k*(1.-dist/radius)**2
        return round(255*(1.-.76*blocked/max(.01, weight))**1.2)

    return {mat: np.array([(point(row),)*3+(255,) for row in chunk[0]], dtype='u1') for mat, chunk in chunks.items()}


def extract(blend, output, frame, camera, study, rays, radius, landscape=False, flight=False, cliff=False):
    if bpy.app.version != (4, 5, 17):
        raise ValueError('Requires Blender 4.5.17')
    start = time.monotonic()
    bpy.ops.wm.open_mainfile(filepath=str(blend.resolve()), load_ui=False, use_scripts=False)
    sc = bpy.context.scene
    if bpy.data.libraries or list(bpy.utils.blend_paths(absolute=True, packed=False)):
        raise ValueError('Use a self-contained source with packed assets')
    if sc.unit_settings.scale_length != 1.:
        raise ValueError('Use a metric source at unit scale')
    if not sc.frame_start <= frame <= sc.frame_end:
        raise ValueError('Check frame range')
    if rays and (rays < 8 or radius <= 0):
        raise ValueError('At least 8 rays and a positive radius are required for AO')
    sc.frame_set(frame)
    bpy.context.view_layer.update()
    model = Model(sc.name, sha(blend), frame)
    names = {}
    if cliff:
        import cliff as ledge
        if study or landscape or flight or sc.get('dh_shot')!='cliff':
            raise ValueError('Expected the cliff establishing shot')
        model.cliff = ledge
    if flight:
        import flight as portrait
        if study or landscape or '画壁 · 设色' not in sc.objects:
            raise ValueError('Expected an independent apsara pose')
        model.portrait = portrait
    if landscape:
        import landscape as terrain
        if study:
            raise ValueError('Incompatible study and terrain options')
        model.scene['extras']['terrain'] = terrain.reduce(sc)
    deps = bpy.context.evaluated_depsgraph_get()
    model.add_camera(sc.objects[camera] if camera else sc.camera, deps)
    pieces = defaultdict(lambda: defaultdict(list))
    report = Counter()
    for ob in sorted(sc.objects, key=lambda item: item.name):
        if landscape and ob.get('plant'):
            continue
        if (ob.hide_render or (ob.type != 'LIGHT' and not ob.visible_camera) or
                any(c.hide_render for c in ob.users_collection) or ob.get('dh_skip')):
            report['hidden'] += 1
            continue
        obj = ob.evaluated_get(deps)
        if ob.type == 'LIGHT' and obj.data.type == 'SUN':
            sun = (UP @ obj.matrix_world).to_quaternion() @ Vector((0, 0, 1))
            source = dict(direction=list(sun), color=list(obj.data.color), energy=obj.data.energy)
            meta = model.scene['extras']
            if 'sun' not in meta:
                meta['sun'] = source
            else:
                if source['energy'] > meta['sun']['energy']:
                    meta['sun'], source = source, meta['sun']
                meta.setdefault('fills', []).append(source)
        if ob.type == 'LIGHT' and obj.data.type in ('AREA', 'POINT'):
            light = (UP @ obj.matrix_world).translation
            model.scene['extras'].setdefault('lamps', []).append(dict(type=obj.data.type, position=list(light),
                color=list(obj.data.color), energy=obj.data.energy))
        if ob.type not in ('MESH', 'CURVE', 'SURFACE', 'FONT'):
            report[ob.type] += 1
            continue
        layer = int(ob['dh_layer']) if study else 0
        if flight:
            layer = len(pieces)
            names[layer] = ob.name
        arrays(obj, model, pieces, layer)
        report['objects'] += 1
    if not pieces or sorted(pieces) != list(range(len(pieces))) or (study and len(pieces) < 2):
        raise ValueError('Specify contiguous layers beginning at zero or a visible scene')
    for layer, sources in sorted(pieces.items()):
        chunks = {}
        for mat, parts in sources.items():
            data, ix, dropped, repaired = indexed(parts)
            report['degenerate'] += int(dropped)
            if repaired:
                print('Repaired corner normals', model.doc['materials'][mat]['name'], repaired)
                report['repairedNormals'] += int(repaired)
            if data is not None:
                chunks[mat] = data, ix
        if not chunks:
            raise ValueError('Empty layer')
        ao = occlusion(chunks, rays, radius) if rays else {}
        sun = terrain.sunlight(model,chunks) if landscape and sc.get('dh_shot')=='dunes' else {}
        primitives = []
        for mat, (data, ix) in chunks.items():
            attrs = {k: model.attribute(data[:, a:b], k) for k, a, b in [('POSITION',0,3), ('NORMAL',3,6)]}
            if data.shape[1] in (8, 11):
                attrs['TEXCOORD_0'] = model.attribute(data[:, 6:8], 'TEXCOORD_0')
            if mat in sun:
                attrs['_DH_SUN'] = model.attribute(sun[mat], '_DH_SUN')
            if rays or mat in model.point_colors:
                rgba = ao[mat] if rays else np.full((len(data),4),255,dtype='u1')
                if flight:
                    rgba = rgba.astype('<u2')*257
                if mat in model.point_colors:
                    rgba[:,:3] = np.rint(np.clip(data[:,-3:],0.,1.) * rgba[:,:3])
                attrs['COLOR_0'] = model.attribute(rgba, 'COLOR_0')
            primitives.append(dict(material=mat, indices=model.attribute(ix, 'indices'), attributes=attrs))
            report['vertices'] += len(data)
            report['triangles'] += len(ix)//3
        label = names[layer] if flight else '构件'+str(layer+1) if study else '实景'
        model.doc['meshes'].append(dict(name=label, primitives=primitives))
        model.add_node(name=label, mesh=layer, extras={} if flight else dict(dh_layer=layer))
    meta = model.scene['extras']
    if landscape:
        meta['sky'] = terrain.add_sky(model, sc, report)
        if any(ob.get('plant') for ob in sc.objects):
            import plants
            meta['foliage'] = plants.add(model, deps, sc, UP, report)
    if flight:
        model.portrait.group(model)
    if cliff:
        import plants
        meta['sky'] = ledge.sky(model,sc,report)
        meta['foliage'] = plants.add(model,deps,sc,UP,report,grove=True)
        meta['tiers'] = sorted({int(ob['dh_tier']) for ob in sc.objects if 'dh_tier' in ob})
        meta['portals'] = sc.get('dh_portals')
        if meta['tiers']!=list(range(1,10)) or not meta['portals']:
            raise ValueError('Missing storeys or cave portals')
    meta.update(study=study, layers=len(pieces) if study else 1, counts=report, rays=rays, radius=radius if rays else 0)
    model.write(output)
    print(output, report, 'bytes', output.stat().st_size, 'seconds', round(time.monotonic()-start, 2))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('blend', type=Path)
    cli.add_argument('output', type=Path)
    cli.add_argument('--frame', type=int, default=1)
    cli.add_argument('--camera')
    cli.add_argument('--study', action='store_true')
    cli.add_argument('--landscape', action='store_true', help='Lighten terrain grids and include the directional sky')
    cli.add_argument('--flight', action='store_true', help='Keep the evaluated character, dyes, embroidery and painted wall')
    cli.add_argument('--cliff', action='store_true', help='Read the nine storeys, painted finishes, collection trees and sky')
    cli.add_argument('--rays', type=int, default=0, help='Fibonacci sphere AO samples per vertex')
    cli.add_argument('--radius', type=float, default=.4, help='AO radius, metres')
    extract(**vars(cli.parse_args()))
