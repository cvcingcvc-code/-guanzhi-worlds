"""Run Blender in background. Save, reopen and actually render a small scene."""
from pathlib import Path
import bpy, json, time, sys
root = Path(__file__).resolve().parents[1] / 'build' / 'probe'
root.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=False)
s=bpy.context.scene
s.render.engine='CYCLES'
s.render.resolution_percentage=100
s.render.resolution_x=320
s.render.resolution_y=180
s.cycles.samples=8
s.cycles.max_bounces=2
s.cycles.use_denoising=True
s.cycles.denoiser='OPENIMAGEDENOISE'
s.cycles.use_adaptive_sampling=False
s.cycles.seed=31
s.render.image_settings.file_format='PNG'
s.render.use_persistent_data=True
bpy.ops.mesh.primitive_plane_add(size=22,location=(0,0,-1.01))
m=bpy.data.materials.new('Vermilion')
m.diffuse_color=(.58,.042,.025,1)
bpy.data.objects['Cube'].data.materials.append(m)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'probe.blend'),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(root/'probe.blend'))
s=bpy.context.scene
p=bpy.context.preferences.addons['cycles'].preferences
p.compute_device_type='CUDA'
p.get_devices()
devices=[]
for d in p.devices:
    d.use=d.type=='CUDA'
    devices.append((d.name, d.type, d.use))
print('DEVICES',devices,flush=True)
s.cycles.device='GPU' if any(d.use for d in p.devices) and '--cpu' not in sys.argv else 'CPU'
info={'version':bpy.app.version_string, 'devices':devices,'mode':s.cycles.device,'samples':8,'resolution':[320,180],'times':[]}
for i in range(2):
    s.render.filepath=str(root/f'test-{i}.png')
    t=time.perf_counter()
    bpy.ops.render.render(write_still=True)
    info['times'].append(round(time.perf_counter()-t,3))
    (root/'probe.json').write_text(json.dumps(info,indent=2))
print('RESULT',info,flush=True)
