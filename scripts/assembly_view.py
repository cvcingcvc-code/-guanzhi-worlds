"""Reopen the boat or palace study, check its mounts, then render the requested frames."""
from pathlib import Path
import argparse,sys,json
from studio import ROOT,reopen,sha,capture,bpy
from skiff_study import check
from cinema import frames
from restore import verify,catalog


STUDIES={'Skiff':('skiff','Skiff','skiff'),'Mingjian':('mingjian','明间','bay')}

def render(folder,requested,width,samples,asset_id='Skiff',height=None):
    name,camera,stem=STUDIES[asset_id]
    asset=ROOT/'checkpoints'/(asset_id+'.blend')
    base=ROOT/'showcase/breakdown'/name
    record=json.loads((base/'run.json').read_text())
    signature,=catalog()[asset_id]
    verify(asset,signature)
    if sha(asset)!=record['sha256']:raise ValueError('Incorrect study')
    sc=reopen(asset.resolve())
    if len(bpy.data.scenes)!=1 or sc.camera.name!=camera or sc.render.fps!=24:
        raise ValueError('Changed project')
    selected=frames(requested)
    if not set(selected)<=set(range(1,49)):raise ValueError('Outside assembly timeline')
    report=check(sc,record)
    if any(f['margin']<.03 for f in report):raise ValueError('Unexpected framing')
    if width and asset_id!='Skiff':raise ValueError('Choose a height for the bay')
    if height and asset_id!='Mingjian':raise ValueError('Choose a width for the skiff')
    if width:
        sc.render.resolution_x=width
        sc.render.resolution_y=2*round(width*.54)
    if height:
        sc.render.resolution_y=height
        sc.render.resolution_x=2*round(.345*height)
    if samples:sc.cycles.samples=samples
    sc.render.use_persistent_data=True
    folder.mkdir(exist_ok=False,parents=True)
    meta=dict(scene=sc.name,input_sha256=sha(asset),assembly=report,receipt=sha(base/'run.json'),
              args=sys.argv[1:],blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),
              fps=sc.render.fps,reopened=True,external_files=0,ortho=sc.camera.data.ortho_scale)
    if record.get('camera_track'):
        from bay_study import trace
        import math
        current=trace(sc)
        for a,b in zip(current,record['camera_track'],strict=True):
            if math.dist(a['eye'],b['eye'])>1e-5 or abs(a['scale']-b['scale'])>1e-5:
                raise ValueError('Camera drift')
        meta['camera_track']=current
    (folder/'run.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
    with (folder/'frames.jsonl').open('x') as log:
        for frame in selected:
            sc.frame_set(frame)
            bpy.context.view_layer.update()
            capture(sc,folder,stem+'-%02d'%frame,log)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder',type=Path)
    cli.add_argument('--frames',default='48',dest='requested')
    cli.add_argument('--width',type=int)
    cli.add_argument('--height',type=int)
    cli.add_argument('--asset-id',choices=list(STUDIES),default='Skiff')
    cli.add_argument('--samples',type=int)
    render(**vars(cli.parse_args()))
