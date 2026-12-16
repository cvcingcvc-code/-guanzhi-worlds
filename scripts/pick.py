"""Collect selected, completed take frames, including during an active cloud render."""
import argparse,hashlib,json,shutil
from pathlib import Path
from audit_frames import inspect


def collect(src,folder,numbers):
    meta=json.loads((src/'run.json').read_text())
    camera=meta['camera']
    if not numbers or list(numbers)!=sorted(set(numbers)):raise ValueError('Choose ordered and unique frames')
    rows=[]
    for n in numbers:
        if not meta['range'][0]<=n<=meta['range'][1]:raise ValueError(n)
        receipt=src/'receipts'/f'frame-{n:04}.json'
        record=json.loads(receipt.read_text())
        if record['frame']!=n or record['image']!=f'{camera}-{n:04}.png':
            raise ValueError('Frame number or camera does not match')
        for key in ['size','samples','bounces','seed','exposure','camera']:
            if meta[key]!=record[key]:raise ValueError(key)
        path=src/record['image']
        if path.is_symlink() or hashlib.sha256(path.read_bytes()).hexdigest()!=record['sha256']:
            raise ValueError('Modified frame')
        rows.append(record)
    folder.mkdir(parents=True,exist_ok=False)
    meta['selection']=dict(source=str(src),frames=numbers)
    with (folder/'run.json').open('x') as f:print(json.dumps(meta,ensure_ascii=False,indent=2),file=f)
    with (folder/'frames.jsonl').open('x') as f:
        for record in rows:
            path=src/record['image']
            shutil.copyfile(path,folder/path.name)
            print(json.dumps(record,ensure_ascii=False),file=f)
    inspect(folder)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('src',type=Path)
    cli.add_argument('folder',type=Path)
    cli.add_argument('frames',nargs='+',type=int)
    opts=cli.parse_args()
    collect(opts.src,opts.folder,opts.frames)
