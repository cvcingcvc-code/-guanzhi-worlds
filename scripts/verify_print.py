"""Check correspondence of original Cycles media, derived frames, and delivery files."""
import argparse,hashlib,json
from pathlib import Path
from verify_take import ordered_total,report


def audit(raw,grade,path=None):
    filehash=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
    read=lambda folder,name:json.loads((folder/name).read_text())
    cfg=read(grade,'run.json')['finishing']
    if 'finishing' in read(raw,'run.json'):raise ValueError('No original receipts')
    if cfg.get('proof') is not None or cfg['input_log']!=filehash(raw/'frames.jsonl'):
        raise ValueError('Different stream or proof only')
    rows=lambda folder:[json.loads(s) for s in (folder/'frames.jsonl').read_text().splitlines()]
    a,b=rows(raw),rows(grade)
    if not a or len(a)!=len(b):raise ValueError('Changed duration')
    if len(a)==1:
        if not cfg['still'] or path:raise ValueError('Need the original still configuration')
        for f,r in [(raw,a[0]),(grade,b[0])]:
            if filehash(f/r['image'])!=r['sha256']:raise ValueError('Modified still')
    elif not path:raise ValueError('Supply the trajectory for the motion test')
    for i,(src,final) in enumerate(zip(a,b)):
        if src['sha256']!=final['source_png'] or src['bytes']!=final['source_bytes']:
            raise ValueError('Lost source')
        for key in src:
            if key not in ['sha256','bytes'] and src[key]!=final[key]:raise ValueError(('Changed metadata',key))
        adj=[a[i-1]['sha256'],a[i+1]['sha256']] if cfg['temporal'] and 0<i<len(a)-1 else []
        if final['neighbours']!=adj:raise ValueError(('Non-adjacent input at',src['frame']))
    comparison=[]
    if path:
        for folder in (raw,grade):
            check=read(folder,'check.json')
            if check!=report(folder,check['video'],path):raise ValueError('Verify track or movie')
            comparison.append(dict(sha256=check['sha256'],video=check['video'],count=check['count']))
    return dict(original_receipts=cfg['input_log'],print_receipts=filehash(grade/'frames.jsonl'),
        profile=cfg['version'],count=len(b),first_frame=a[0]['frame'],last_frame=a[-1]['frame'],
        paired_by='immutable PNG receipt SHA-256, frame number and camera metadata',
        distinct_input_images=len({r['sha256'] for r in a}),temporal=cfg['temporal'],
        seconds=round(ordered_total(r['finish_seconds'] for r in b),3),movies=comparison)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    for n in ('raw','grade','out'):cli.add_argument(n,type=Path)
    cli.add_argument('--track',type=Path)
    opts=cli.parse_args()
    data=audit(opts.raw,opts.grade,opts.track)
    with opts.out.open('x') as fp:print(json.dumps(data,indent=2),file=fp)
    print(opts.grade.name,data['profile'],data['count'])
