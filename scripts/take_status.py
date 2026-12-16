"""Inspect cloud take receipts without opening Blender or changing an in-progress render."""
import argparse,fcntl,hashlib,json
from pathlib import Path


def ranges(frames):
    values=sorted(set(frames))
    if not values:return []
    out=[]
    start=stop=values[0]
    for item in values[1:]:
        if item==stop+1:
            stop=item
            continue
        out.append(str(start) if start==stop else f'{start}:{stop}')
        start=stop=item
    out.append(str(start) if start==stop else f'{start}:{stop}')
    return out


def locked(path):
    if not path.exists():return False
    with path.open('rb') as f:
        try:fcntl.flock(f,fcntl.LOCK_SH|fcntl.LOCK_NB)
        except BlockingIOError:return True
        return False


def examine(folder,verify=False):
    result={'folder':str(folder),'active':locked(folder/'.lock')}
    if not (folder/'run.json').exists():return dict(result,state='initializing' if result['active'] else 'no manifest')
    d=json.loads((folder/'run.json').read_text())
    start,end=d['range']
    expected=set(range(start,end+1))
    rows=[]
    if (folder/'frames.jsonl').exists():
        rows=[json.loads(row) for row in (folder/'frames.jsonl').read_text().splitlines()]
    completed={r['frame'] for r in rows}
    if len(completed)!=len(rows) or not completed<=expected:raise ValueError('Invalid frame range')
    if verify:
        for r in rows:
            path=folder/r['image']
            if r['image']!=f"{d['camera']}-{r['frame']:04}.png" or path.is_symlink():
                raise ValueError('Invalid input name')
            if r['bytes']!=path.stat().st_size or r['sha256']!=hashlib.sha256(path.read_bytes()).hexdigest():
                raise ValueError('Invalid image '+path.name)
            rec=folder/'receipts'/f"frame-{r['frame']:04}.json"
            if json.loads(rec.read_text())!=r:raise ValueError('Mismatched log for '+path.name)
    return dict(result,camera=d['camera'],size=d['size'],fps=d['fps'],project=d['input_sha256'],
                committed=len(completed),expected=len(expected),verified=verify,
                frames=ranges(completed),missing=ranges(expected-completed),
                bytes=sum(r['bytes'] for r in rows),peak_mib=max((r['rss_mib'] for r in rows),default=None),
                finish_current=(folder/'finish-current').is_file())


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('folders',nargs='+',type=Path)
    p.add_argument('--verify',action='store_true')
    args=p.parse_args()
    for folder in args.folders:
        print(json.dumps(examine(folder,args.verify),ensure_ascii=False))
