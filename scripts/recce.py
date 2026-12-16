"""Resolve a point in a temporary P7 shot by replaying the checked camera and core scene."""
from pathlib import Path
import argparse,json
from types import SimpleNamespace
from river import create,SHOTS
from pick_surface import cast
from studio import bpy,sha


def replay(folder,camera):
    record=json.loads((folder/'run.json').read_text())
    cfg=record['settings']
    shot,=[json.loads(line) for line in (folder/'frames.jsonl').read_text().splitlines()
           if json.loads(line)['camera']==camera]
    if camera not in SHOTS or sha(folder/shot['image'])!=shot['sha256']:
        raise ValueError('Unverified image')
    code=record['scene'].split(' ')[0]
    if cfg['revision']<93 or cfg['base']!='J91':raise ValueError('Expected a reverse angle of J91')
    opts=SimpleNamespace(base=cfg['base'],station=cfg['station'],shots=[camera],revision=cfg['revision'],
        id=code,width=shot['size'][0],samples=shot['samples'],bounces=shot['bounces'],sky=None)
    sc=create(opts)
    sc.frame_set(shot['frame'])
    bpy.context.view_layer.update()
    if json.loads(sc['settings'])!=cfg:raise ValueError('Variant differs')
    return sc,shot,cfg


def trace(folder,camera,points):
    sc,shot,cfg=replay(folder,camera)
    data=cast(sc,shot,cfg['source_sha256'],points)
    data.update(replayed_from=cfg['base'],camera=camera,revision=cfg['revision'],
                station=cfg['station'],inputs=sha(folder/'run.json'))
    print('Materials',','.join(m.name for m in bpy.data.materials if m.users and not m.name.startswith('.')))
    return data


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('folder',type=Path)
    p.add_argument('camera',choices=SHOTS)
    p.add_argument('out',type=Path)
    p.add_argument('points',nargs='+')
    a=p.parse_args()
    result=trace(a.folder,a.camera,[tuple(map(int,k.split(','))) for k in a.points])
    with a.out.open('x') as f:print(json.dumps(result,ensure_ascii=False,indent=2),file=f)
