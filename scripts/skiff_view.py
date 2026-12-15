"""Reopen the seven-part boat, verify its rest and exploded mounts, then render real assembly frames."""
from pathlib import Path
import argparse,sys,json
from studio import ROOT,reopen,sha,capture,bpy
from skiff_study import check
from cinema import frames
from restore import verify,catalog


def render(folder,requested,width,samples):
    asset=ROOT/'checkpoints/Skiff.blend'
    base=ROOT/'showcase/breakdown/skiff'
    record=json.loads((base/'run.json').read_text())
    signature,=catalog()['Skiff']
    verify(asset,signature)
    if sha(asset)!=record['sha256']:raise ValueError('Incorrect boat')
    sc=reopen(asset.resolve())
    if len(bpy.data.scenes)!=1 or sc.camera.name!='Skiff' or sc.render.fps!=24:
        raise ValueError('Changed project')
    selected=frames(requested)
    if not set(selected)<=set(range(1,49)):raise ValueError('Outside assembly timeline')
    report=check(sc,record)
    if any(f['margin']<.03 for f in report):raise ValueError('Unexpected framing')
    if width:
        sc.render.resolution_x=width
        sc.render.resolution_y=2*round(width*.54)
    if samples:sc.cycles.samples=samples
    sc.render.use_persistent_data=True
    folder.mkdir(exist_ok=False,parents=True)
    meta=dict(scene=sc.name,input_sha256=sha(asset),assembly=report,receipt=sha(base/'run.json'),
              args=sys.argv[1:],blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),
              fps=sc.render.fps,reopened=True,external_files=0,ortho=sc.camera.data.ortho_scale)
    (folder/'run.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
    with (folder/'frames.jsonl').open('x') as log:
        for frame in selected:
            sc.frame_set(frame)
            bpy.context.view_layer.update()
            capture(sc,folder,'skiff-%02d'%frame,log)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder',type=Path)
    cli.add_argument('--frames',default='48',dest='requested')
    cli.add_argument('--width',type=int)
    cli.add_argument('--samples',type=int)
    render(**vars(cli.parse_args()))
