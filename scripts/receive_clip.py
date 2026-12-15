"""Reassemble a verified short RGB reference in the same cloud reel as scripts/take.py."""
import argparse,fcntl,json,os,tempfile
from pathlib import Path
from PIL import Image
from restore import catalog
from receive import fetch
from rgbclip import frames,digest
from take_status import examine

FIELDS=('input_sha256','scene','blender','build','camera','range','fps','size','samples','bounces','seed','exposure')


def checked_write(path,data):
    if path.is_symlink():raise ValueError('Symlink at '+str(path))
    if path.exists():
        if path.read_bytes()!=data:raise ValueError('Different existing receipt at '+str(path))
    else:
        with path.open('xb') as f:f.write(data)


def line(data):
    return (json.dumps(data,ensure_ascii=False)+'\n').encode()


def recover(src,dest,run,expected):
    meta=json.loads((src/'run.json').read_text())
    if meta['input_sha256']!=expected or meta['build']!='2f5ec98689b8' or meta['fps']!=24:
        raise ValueError('Wrong project, build or rate')
    key=meta['camera']
    if Path(key).name!=key or not key:raise ValueError('Invalid camera name')
    dest.mkdir(exist_ok=True,parents=True)
    with (dest/'.lock').open('a') as guard,tempfile.TemporaryDirectory(dir=dest) as tmp:
        fcntl.flock(guard,fcntl.LOCK_EX|fcntl.LOCK_NB)
        receipts=dest/'receipts'
        receipts.mkdir(exist_ok=True)
        root=dest/'run.json'
        if root.exists():
            before=json.loads(root.read_text())
            if any(before[k]!=meta[k] for k in FIELDS):raise ValueError('Changed camera or parameters')
        elif list(dest.glob('*.png')) or (dest/'frames.jsonl').exists():raise ValueError('Missing header')
        done={}
        for rec in receipts.glob('frame-*.json'):
            previous=json.loads(rec.read_text())
            f=previous['frame']
            if (previous['image']!=f'{key}-{f:04}.png' or previous['sha256']!=digest((dest/previous['image']).read_bytes())
                or f in done):raise ValueError('Invalid previous frame')
            done[f]=previous
        pending={}
        for row,pixels in frames(src):
            f=row['frame']
            if not meta['range'][0]<=f<=meta['range'][1]:raise ValueError('Outside saved camera timeline')
            for k in ('size','samples','bounces','camera','exposure','seed'):
                if row[k]!=meta[k]:raise ValueError(k)
            if f in done:
                if (done[f].get('rgb_sha256')!=digest(pixels) or done[f].get('original_png_sha256')!=row['sha256'] or
                    done[f].get('remote_run')!=run):raise ValueError('Reusing an incompatible frame')
                continue
            path=Path(tmp)/row['image']
            with path.open('xb') as fp:Image.frombytes('RGB',tuple(meta['size']),pixels).save(fp,format='PNG',compress_level=2)
            with Image.open(path) as im:
                if pixels!=im.tobytes():raise ValueError('Mismatch on local PNG readback')
            pending[f]=dict(row,remote_run=run,rgb_sha256=digest(pixels),original_png_sha256=row['sha256'],
                            original_png_bytes=row['bytes'],sha256=digest(path.read_bytes()),bytes=path.stat().st_size)
        if not root.exists():checked_write(root,line(meta))
        for f,row in pending.items():
            name=row['image']
            checked_write(dest/name,(Path(tmp)/name).read_bytes())
            checked_write(receipts/f'frame-{f:04}.json',line(row))
            done[f]=row
        log=Path(tmp)/'frames.jsonl'
        log.write_bytes(b''.join(line(done[f]) for f in sorted(done)))
        os.replace(log,dest/'frames.jsonl')
    return examine(dest,verify=True)


def receive(name,run,source,dest,archive):
    entry,=catalog()[name]
    raw,info=fetch(run,source)
    shot=raw/name
    reference=json.loads((shot/'rgb.json').read_text())
    if reference['project']!=entry['sha256']:raise ValueError('Unexpected project')
    start=reference['first_frame']
    end=start+reference['count']-1
    proof=archive/name/str(run)
    proof.mkdir(exist_ok=True,parents=True)
    info.update(asset=entry['sha256'],first=start,last=end,clip=reference['sha256'])
    record=proof/'remote.json'
    if record.exists():info['snapshot']=json.loads(record.read_text())['snapshot']
    checked_write(record,(json.dumps(info,ensure_ascii=False,indent=2)+'\n').encode())
    for path in [raw/'host.txt',shot/'run.json',shot/'rgb.json',shot/'frames.jsonl']:
        checked_write(proof/path.name,path.read_bytes())
    print(json.dumps(recover(shot,dest,run,entry['sha256']),ensure_ascii=False))
    print('Checked',name,start,end,'via',info['url'])


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('name')
    parser.add_argument('run',type=int)
    parser.add_argument('source')
    parser.add_argument('dest',type=Path)
    parser.add_argument('--archive',type=Path,default=Path('evidence/motion/transfers'))
    opts=parser.parse_args()
    receive(**vars(opts))
