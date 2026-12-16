"""Check the bright line in the far bays against the actual tapered pillars throughout C."""
import argparse
import json
from pathlib import Path
import numpy as np
from PIL import Image
from aisle import project
from pick_surface import cast
from studio import reopen,sha

ROW=247
PILLAR='承霁 · 收分髹柱'
FRAMES=(1,28,56,84,112,140,168)
SIZE=(1280,720)


def outline(obj):
    if obj.modifiers or obj.animation_data or obj.parent:
        raise ValueError('Need the original fixed mesh')
    xyz=np.array([obj.matrix_world@v.co for v in obj.data.vertices])
    edges=np.array([tuple(e.vertices) for e in obj.data.edges])
    masks=[(xyz[:,0]>x0)&(xyz[:,0]<x1) for x0,x1 in [(20,23),(26,29)]]
    if any(np.count_nonzero(m)<200 for m in masks):raise ValueError('Missing shafts')
    return xyz,[edges[mask[edges].all(axis=1)] for mask in masks]


def extent(screen,edges):
    low,high=screen[edges].transpose((1,0,2))
    use=(low[:,1]<=ROW)!=(high[:,1]<=ROW)
    a,b=low[use],high[use]
    x=a[:,0]+(ROW-a[:,1])*(b[:,0]-a[:,0])/(b[:,1]-a[:,1])
    return float(x.min()),float(x.max())


def logs(folder):
    rows=[json.loads(x) for x in (folder/'frames.jsonl').read_bytes().splitlines()]
    if len(rows)!=168:raise ValueError('Use a complete 168-frame shot')
    return {r['frame']:r for r in rows}


def read(slot,frame,x):
    path,records=slot
    row=records[frame]
    file=path/row['image']
    if sha(file)!=row['sha256']:raise ValueError(file)
    with Image.open(file) as im:
        if im.size!=SIZE:raise ValueError('Changed dimensions')
        stripe=im.crop((x-4,ROW-1,x+5,ROW+2)).convert('L')
        y=np.asarray(stripe).mean(axis=0)
        peak=int(np.argmax(y))
        rect=(x-32,ROW-46,x+32,ROW+122)
        return dict(peak_x=peak+x-4,peak_l=round(float(y[peak]),3),box=rect),(
            im.crop(rect).convert('RGB') if frame in FRAMES else None)


def measure(asset,source,print_dir,out):
    track=Path('evidence/v3/S82/restored-trajectory.json')
    rig=json.loads(track.read_bytes())
    meta=json.loads((source/'run.json').read_bytes())
    finish=json.loads((print_dir/'run.json').read_bytes())
    signature=sha(asset)
    if (rig['sha256']!=signature or meta['input_sha256']!=signature or rig['camera']!='C-lantern'
        or finish['input_sha256']!=signature or finish['finishing']['version']!='T02'):
        raise ValueError('Require the S82 camera and original T02 pass')
    raw,graded=logs(source),logs(print_dir)
    scene=reopen(asset.resolve())
    scene.frame_set(84)
    xyz,edges=outline(scene.objects[PILLAR])
    checks=cast(scene,raw[84],signature,[(x,ROW) for x in (1059,1065,1067,1068,1070,1072,1073,1076,1082)]
                +[(1070,202),(1070,228),(1070,275),(1070,317),(1069,338),(1069,391)])
    if checks['points'][4]['hit'] or any(checks['points'][i].get('object')!=PILLAR for i in [3,5]):
        raise ValueError('Changed corner surface')
    rows=[]
    samples=Image.new('RGB',(len(FRAMES)*66,2*170),'#121413')
    for camera in rig['trajectory']:
        i=camera['frame']
        if raw[i]['sha256']!=graded[i]['source_png'] or any(raw[i]['shift']):
            raise ValueError('Wrong grade or camera alignment')
        pos=project(camera,xyz)*SIZE-.5
        left,right=map(lambda e:extent(pos,e),edges)
        a,b=left[1],right[0]
        x=round((a+b)*.5)
        observation=dict(frame=i,silhouettes=[a,b],gap_px=b-a)
        for j,(tag,folder,record) in enumerate((('source',source,raw),('T02',print_dir,graded))):
            result,crop=read((folder,record),i,x)
            observation[tag]=result
            if crop:samples.paste(crop,(FRAMES.index(i)*66+1,170*j+1))
        rows.append(observation)
    if [s['frame'] for s in rows]!=list(range(1,169)):raise ValueError('Track mismatch')
    report=dict(anchor=checks,track=sha(track),source=sha(source/'frames.jsonl'),
                print=sha(print_dir/'frames.jsonl'),edge_counts=[len(e) for e in edges],
                row=ROW,column=PILLAR,positions=FRAMES,
                note='Fixed shaft edges at integer centres. Peak of three rows of PIL L, within four pixels of predicted midpoint. No occlusion model or DOF in projection. Top original, lower T02, nearest 2x.',
                measurements=rows)
    for field in ['source','T02']:
        levels=[r[field]['peak_l'] for r in rows]
        print(field,'luma',min(levels),max(levels),'max shift',abs(np.diff(levels)).max(),
              'outside',sum(not r['silhouettes'][0]<=r[field]['peak_x']<=r['silhouettes'][1] for r in rows))
    print('gap',min(r['gap_px'] for r in rows),max(r['gap_px'] for r in rows))
    out.mkdir(exist_ok=False,parents=True)
    samples.resize((samples.width*2,samples.height*2),Image.Resampling.NEAREST).save(out/'pillars.png')
    (out/'pillars.json').write_text(json.dumps(report,ensure_ascii=False,separators=(',',':'))+'\n')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    for name in ('asset','source','print_dir','out'):cli.add_argument(name,type=Path)
    measure(**vars(cli.parse_args()))
