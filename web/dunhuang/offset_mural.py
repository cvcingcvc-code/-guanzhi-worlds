"""Create a transformed test copy to verify an imported dancer on a moved stage."""
import argparse
from hashlib import file_digest
from pathlib import Path

import bpy


def sha(path):
    with path.open('rb') as stream:
        return file_digest(stream,'sha256').hexdigest()


def fixture(source, output):
    if output.exists() or source.suffix!='.blend' or output.suffix!='.blend':
        raise ValueError('Supply a .blend source and a new .blend filename')
    if bpy.app.version!=(4,5,17):
        raise ValueError('Requires Blender 4.5.17')
    before = sha(source)
    bpy.ops.wm.open_mainfile(filepath=str(source.resolve()),load_ui=False,use_scripts=False)
    scene = bpy.context.scene
    scene.frame_set(1)
    parents = [o for o in scene.objects if o.parent is None]
    root = bpy.data.objects.new('校验 · 舞台偏移',None)
    scene.collection.objects.link(root)
    for ob in parents:
        ob.parent=root
    root.location=(1.37,2.29,1.25)
    root.rotation_euler.z=.24
    root.scale=(1.055,)*3
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(output.resolve()),copy=True,compress=True)
    if sha(source)!=before:
        raise ValueError('Source changed')
    print(len(parents),'top-level objects. Input SHA-256',before,'fixture SHA-256',sha(output))


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('source',type=Path)
    cli.add_argument('output',type=Path)
    fixture(**vars(cli.parse_args()))
