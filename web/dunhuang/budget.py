"""Inventory an evaluated Blender frame without saving the project or rendering."""
from collections import Counter
from hashlib import sha256
import argparse
import json
from pathlib import Path

import bpy


def inventory(path, frame):
    if bpy.app.version != (4,5,17):
        raise ValueError('Expected Blender 4.5.17')
    bpy.ops.wm.open_mainfile(filepath=str(path.resolve()), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    if not scene.frame_start <= frame <= scene.frame_end:
        raise ValueError('Frame outside the selected shot')
    scene.frame_set(frame)
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    cam = scene.camera.evaluated_get(deps)
    totals = Counter()
    sources = {}
    lamps = []
    for item in deps.object_instances:
        ob = item.object
        if ob.hide_render or not item.show_self:
            continue
        if ob.type=='LIGHT':
            lamps.append(dict(name=ob.name, type=ob.data.type, power=ob.data.energy))
        if ob.type not in {'MESH','CURVE','SURFACE','FONT'}:
            continue
        key = (ob.name, ob.data.name)
        if key not in sources:
            mesh = ob.to_mesh()
            try:
                mesh.calc_loop_triangles()
                verts, triangles = len(mesh.vertices), len(mesh.loop_triangles)
                sources[key] = dict(name=ob.name, mesh=ob.data.name, family=item.is_instance,
                    vertices=verts, triangles=triangles, instances=0, tier=ob.get('dh_tier'),
                    layer=ob.get('dh_layer'), materials=len(mesh.materials))
                totals['distinctTriangles'] += triangles
                totals['distinctVertices'] += verts
            finally:
                ob.to_mesh_clear()
        data = sources[key]
        data['instances'] += 1
        totals['objects'] += 1
        totals['expandedTriangles'] += data['triangles']
        totals['expandedVertices'] += data['vertices']
    kinds = Counter()
    for mat in bpy.data.materials:
        group = mat.node_tree if mat.use_nodes else None
        node = group and next((n for n in group.nodes if n.type=='BSDF_PRINCIPLED'),None)
        inp = node and node.inputs['Base Color']
        kind = ('override' if 'dh_color' in mat else 'diffuse' if not node
                else inp.links[0].from_node.type if inp.is_linked else 'constant')
        kinds[kind] += 1
    return dict(source=sha256(path.read_bytes()).hexdigest(), path=path.name, frame=frame,
        camera=dict(name=cam.name,lens=cam.data.lens,xyz=list(cam.matrix_world.translation),
                    focus=cam.data.dof.focus_distance,verticalShift=cam.data.shift_y),
        counts=totals, lights=lamps, materialSources=kinds,
        packedImages={im.name:im.packed_file.size for im in bpy.data.images if im.packed_file},
        groups=sorted(sources.values(),key=lambda s:(-s['triangles']*s['instances'],s['name'])))


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('blend',type=Path)
    cli.add_argument('frame',type=int)
    cli.add_argument('output',type=Path)
    args=cli.parse_args()
    data=inventory(args.blend,args.frame)
    with args.output.open('x') as out:
        json.dump(data,out,ensure_ascii=False,indent=2)
        out.write('\n')
    print(data['camera'],data['counts'],data['materialSources'])
