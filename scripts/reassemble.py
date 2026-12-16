"""Validate and reconstruct original pixels from the archived trip receipts. Does not dispatch any jobs."""
import argparse,hashlib,json,subprocess,tempfile
from pathlib import Path
from receive_clip import recover
from restore import catalog
from take_status import ranges,examine


def plan(name):
    records=[]
    path=Path('evidence/motion/transfers')/name
    entry,=catalog()[name]
    def file_hash(p):
        return hashlib.sha256(p.read_bytes()).hexdigest()
    covered=set()
    for f in sorted([*path.glob('*/remote.json'),*path.glob('*/cloud.json')]):
        hdr=json.loads(f.read_text())
        first,last=hdr['first'],hdr['last']
        if not 1<=first<=last<=168 or hdr['asset']!=entry['sha256']:
            raise ValueError('Bad frame range or asset '+str(f))
        if f.name=='cloud.json':
            run=f'cloud-{first:04}-{last:04}'
            if (f.parent.name!=run or hdr['host']!='Codex Cloud' or
                    hdr['path']!=f'evidence/cloud/{name}/{run}'):raise ValueError('Invalid cloud source')
        else:
            run=int(f.parent.name)
            if hdr['url']!=f'https://github.com/cvcingcvc-code/-guanzhi-worlds/actions/runs/{run}':
                raise ValueError('Invalid recorded source '+str(f))
        ids=set(range(first,last+1))
        if ids&covered:raise ValueError('Overlapping records')
        covered|=ids
        source=json.loads((f.parent/'rgb.json').read_text())
        if (source['project']!=hdr['asset'] or first!=source['first_frame'] or source['sha256']!=hdr['clip']
            or source['count']!=len(ids)):raise ValueError('Stale transfer record')
        log=[json.loads(r) for r in (f.parent/'frames.jsonl').read_text().splitlines()]
        if sorted(r['frame'] for r in log)!=sorted(ids):raise ValueError('Missing frame metadata')
        records.append(dict(run=run,receipt=file_hash(f),**hdr))
    return dict(name=name,covered=ranges(covered),missing=ranges(set(range(1,169))-covered),
                count=len(covered),entries=sorted(records,key=lambda row:row['first']))


def gitblob(snapshot,location):
    if len(snapshot)!=40 or not all(x in '0123456789abcdef' for x in snapshot):raise ValueError('Invalid snapshot')
    return subprocess.check_output(['git','cat-file','blob',snapshot+':'+location])


def materialize(name,entry,dest):
    run=entry['run']
    prefix=entry['path']
    if isinstance(run,str):
        if prefix!=f"evidence/cloud/{name}/cloud-{entry['first']:04}-{entry['last']:04}":
            raise ValueError('Bad cloud transfer path')
    elif not prefix.startswith('evidence/remote/'+str(run)+'-') or not prefix.split('-')[-1].isdecimal():
        raise ValueError('Bad transfer path')
    def read(path):
        return gitblob(entry['snapshot'],prefix+'/'+path)
    sha=lambda data:hashlib.sha256(data).hexdigest()
    listing=read('SHA256SUMS')
    if sha(listing)!=entry['sha256']:raise ValueError('Corrupt list')
    proof=Path('evidence/motion/transfers')/name/str(run)
    with tempfile.TemporaryDirectory(dir=dest.parent) as directory:
        temp=Path(directory)
        for row in listing.decode().splitlines():
            digest,member=row.split('  ',1)
            path=Path(member)
            if path.is_absolute() or '..' in path.parts:raise ValueError('Invalid member')
            data=read(path.as_posix())
            if sha(data)!=digest:raise ValueError('Broken member '+member)
            source=proof/path.name
            if source.exists() and data!=source.read_bytes():raise ValueError('Archived receipt differs '+member)
            (temp/path).parent.mkdir(exist_ok=True,parents=True)
            with (temp/path).open('xb') as fp:fp.write(data)
        result=recover(temp/name,dest,run,entry['asset'])
        print('read',run,result['frames'],flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('name',choices=['S55','S82','S85','J56','J70','J82','J90','J91','J92','J133','J134'])
    parser.add_argument('--to',type=Path,help='Offline, requires a fetched codex/s03-evidence ref')
    parser.add_argument('--runs',nargs='+',help='Actions run IDs or cloud-NNNN-NNNN')
    args=parser.parse_args()
    data=plan(args.name)
    if not args.to:print(json.dumps(data,indent=2))
    else:
        if not data['entries']:raise ValueError('No archived clips for this project')
        wanted=set(args.runs or [str(r['run']) for r in data['entries']])
        if wanted-{str(r['run']) for r in data['entries']}:raise ValueError('Unknown run')
        args.to.parent.mkdir(exist_ok=True,parents=True)
        for row in data['entries']:
            if str(row['run']) in wanted:materialize(args.name,row,args.to)
        print(json.dumps(examine(args.to,True)))
