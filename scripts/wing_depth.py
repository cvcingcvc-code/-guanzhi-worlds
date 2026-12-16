"""Does the last goose touch the ridge at frame 98? Read both surfaces at the same pinhole pixels."""
import argparse
import json
from pathlib import Path
from PIL import Image
from pick_surface import cast
from studio import reopen,sha


def measure(project,source,out):
    rig=json.loads(Path('evidence/v3/S85/restored-flock.json').read_bytes())
    data=json.loads((source/'run.json').read_bytes())
    row,=[r for r in map(json.loads,(source/'frames.jsonl').read_bytes().splitlines()) if r['frame']==98]
    picture=source/row['image']
    if (rig['sha256']!=sha(project) or data['input_sha256']!=rig['sha256'] or
        row['size']!=[1280,720] or sha(picture)!=row['sha256']):
        raise ValueError('Use the S85 movie source')
    s=reopen(project.resolve())
    s.frame_set(98)
    name=rig['rigs'][4]
    parts=[name['body'],*name['wings']]
    coords=[(x,y) for y in range(145,150) for x in range(548,554)]
    a=cast(s,row,rig['sha256'],coords)
    for ob in parts:s.objects[ob].hide_set(True)
    b=cast(s,row,rig['sha256'],coords)
    overlap=[]
    for first,second in zip(a['points'],b['points'],strict=True):
        if first['xy']!=second['xy']:raise ValueError('Changed pixel')
        if first.get('object') not in parts or not second['hit']:continue
        if second['object'] in parts or second['distance']<=first['distance']:raise ValueError('Unchanged background')
        overlap.append(dict(xy=first['xy'],front=first['object'],behind=second['object'],
                            gap=second['distance']-first['distance']))
    if not overlap:raise ValueError('No coincident ray samples')
    print([(r['xy'],r['behind'],round(r['gap'],1)) for r in overlap])
    with Image.open(picture) as image:
        sample=image.crop((510,122,590,173)).resize((800,510),Image.Resampling.NEAREST)
        with out.with_suffix('.png').open('xb') as dest:sample.save(dest,format='PNG')
    result=dict(source=a,excluded=parts,behind=b,overlap=overlap,crop=[510,122,590,173],
                note='Pixel centres only. No depth of field or shutter integration. Objects hidden only for second ray test.')
    with out.open('x') as dest:print(json.dumps(result,ensure_ascii=False,indent=2),file=dest)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for key in ['project','source','out']:p.add_argument(key,type=Path)
    measure(**vars(p.parse_args()))
