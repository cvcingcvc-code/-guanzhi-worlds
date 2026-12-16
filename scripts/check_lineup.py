"""Test paired frames for camera, seed, settings and matched clay lighting."""
from pathlib import Path
import sys,json
from audit_frames import inspect


def compare(root,first,second,clay=False):
    folders=[root/first,root/second]
    rows=[inspect(folder)[0] for folder in folders]
    keys=['size','frame','eye','rotation','lens','shift','view','look','seed','samples','bounces','focus','fstop']
    runs=[json.loads((folder/'run.json').read_text()) for folder in folders]
    if clay:
        keys.append('exposure')
        assert all(r['mode']=='clay' for r in runs)
        assert runs[0]['neutral_light']==runs[1]['neutral_light']
    for key in keys:
        if key in ('focus','fstop') and all(key not in r for r in rows):continue
        if not all(key in r for r in rows) or rows[0][key]!=rows[1][key]:
            raise ValueError((key,rows[0].get(key),rows[1].get(key)))
    if any(r['post'] or r['motion_blur'] for r in runs):raise ValueError('Unexpected active effects')
    if rows[0]['sha256']==rows[1]['sha256']:raise ValueError('No comparison')
    return dict(pair=[first,second],compared=keys,clay_light_matched=clay,
                inputs=[r['input_sha256'] for r in runs],images=[r['sha256'] for r in rows])


if __name__=='__main__':
    root=Path(sys.argv[1])
    if len(sys.argv)==2:
        checks=[compare(root,'old','model',True),compare(root,'model','axis'),compare(root,'porch','tiles')]
    elif sys.argv[2:] == ['--bridge']:
        checks=[compare(root,'early','arrival',True),compare(root,'arrival','clear'),
                compare(root,'reference','inner',True)]
    else:raise ValueError('Unknown comparison set')
    with (root/'checks.json').open('x') as fp:
        print(json.dumps(checks,indent=2),file=fp)
    print('Matched',len(checks),'pairs')
