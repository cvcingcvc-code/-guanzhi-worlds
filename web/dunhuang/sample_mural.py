"""Collect independent Blender projection and movement samples for a GLB already on disk."""
import hashlib
import json
from pathlib import Path
import sys

import bpy
from mathutils import Vector

source, asset, output = map(Path,sys.argv[1:])
raw = asset.read_bytes()
doc = json.loads(raw[20:20+int.from_bytes(raw[12:16],'little')])
mural = doc['scenes'][0]['extras']['mural']
with source.open('rb') as f:
    assert doc['asset']['extras']['blend'] == hashlib.file_digest(f,'sha256').hexdigest()
bpy.ops.wm.open_mainfile(filepath=str(source.resolve()),load_ui=False,use_scripts=False)
sc = bpy.context.scene
keys = mural.get('motionFrames',[entry[0] for entry in mural['trail']])
frames = set(keys)
for i in range(0,len(keys)-1,7):
    frames.add((keys[i]+keys[i+1])//2)
result = dict(blend=doc['asset']['extras']['blend'],sha256=hashlib.sha256(raw).hexdigest(),
              dimensions=[1920,1080],frames=[])
if 'glow' in mural:
    result['lampSamples']=[]
    surface=sc.objects['池面 · 殿影'].data.materials
    light,=[m for m in surface if any(n.label=='灯影' for n in m.node_tree.nodes)]
for number in sorted(frames):
    sc.frame_set(number)
    deps = bpy.context.evaluated_depsgraph_get()
    cam = sc.camera.evaluated_get(deps)
    if 'glow' in mural:
        nodes={n.label:n for n in light.evaluated_get(deps).node_tree.nodes}
        centre=list(nodes['距盏底'].inputs[1].default_value)
        energy=nodes['灯影'].inputs['To Min'].default_value
        target=list(sc.objects['掌中莲'].evaluated_get(deps).matrix_world.translation)
        result['lampSamples'].append(dict(frame=number,centre=centre,energy=energy,target=target))
    clip = cam.calc_matrix_camera(deps,x=1920,y=1080) @ cam.matrix_world.normalized().inverted()
    points = []
    for p in [(-1.,-.61,-4.),(.33,.28,-3.5),(0.,0.,-15.3),(3.23,-1.47,-11.2)]:
        world = cam.matrix_world.normalized() @ Vector(p)
        x,y,_,w = clip @ world.to_4d()
        points.append([*world, (1+x/w)*960,(1-y/w)*540])
    motion = {}
    for item in mural['motion']:
        ob = sc.objects[item['name']].evaluated_get(deps)
        mesh = ob.data if ob.type=='MESH' else ob.to_mesh()
        try:
            ids = item.get('sourceSamples',[int((len(mesh.vertices)-1)*j/8) for j in range(9)])
            assert len(ids)==9 and all(0<=i<len(mesh.vertices) for i in ids)
            motion[str(item['node'])] = [list(ob.matrix_world @ mesh.vertices[i].co) for i in ids]
        finally:
            if ob.type!='MESH':
                ob.to_mesh_clear()
    result['frames'].append(dict(frame=number,key=number in keys,points=points,motion=motion))
with output.open('x') as f:
    json.dump(result,f,ensure_ascii=False,separators=(',',':'),allow_nan=False)
print(len(result['frames']),'frames;',len(mural['motion']),'moving nodes')
