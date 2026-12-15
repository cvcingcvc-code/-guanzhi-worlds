"""Cite the actual graded PNGs used to master a film, retaining its frame and camera records."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from audit_frames import inspect


def digest(blob):
    return sha256(blob).hexdigest()


def copy_frames(graded,release,dest,ids):
    log=release/'frames.jsonl'
    logbytes=log.read_bytes()
    logs=[json.loads(row) for row in logbytes.splitlines()]
    receipt=json.loads((release/'receipt.json').read_text())
    info=json.loads((release/'check.json').read_text())
    if (digest(logbytes)!=receipt['print_receipts'] or info['count']!=len(logs)
        or info['timestamps']!='exact' or receipt['movies'][-1]['sha256']!=info['sha256']):
        raise ValueError('Release receipts do not match')
    if logbytes!=(graded/'frames.jsonl').read_bytes() or digest((release/info['video']).read_bytes())!=info['sha256']:
        raise ValueError('Need the original print folder and released film')
    if ids!=sorted(set(ids)) or not ids:raise ValueError('Supply increasing frame numbers')
    rows=[r for r in logs if r['frame'] in ids]
    if [row['frame'] for row in rows]!=ids:raise ValueError('Missing frame')
    selection={}
    for row in rows:
        name=row['image']
        if Path(name).name!=name or not name.endswith('.png'):raise ValueError(name)
        buf=(graded/name).read_bytes()
        if digest(buf)!=row['sha256']:raise ValueError(name)
        selection[name]=buf
    meta=json.loads((graded/'run.json').read_text())
    if meta['finishing']['version']!=receipt['profile']:raise ValueError('Grading profile')
    meta['selection']=dict(source=str(log),sha256=digest(logbytes),film=info['sha256'],frames=ids)
    selection['run.json']=(json.dumps(meta,indent=2,ensure_ascii=False)+'\n').encode()
    selection['frames.jsonl']=''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in rows).encode()
    dest.mkdir(parents=True,exist_ok=False)
    for name,buf in selection.items():
        with (dest/name).open('xb') as f:f.write(buf)
    if inspect(dest)!=rows:raise ValueError('Mismatch after copy')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    for arg in ('graded','release','dest'):cli.add_argument(arg,type=Path)
    cli.add_argument('ids',type=int,nargs='+')
    copy_frames(**vars(cli.parse_args()))
