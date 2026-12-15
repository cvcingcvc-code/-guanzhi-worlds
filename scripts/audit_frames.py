"""Confirm that logged files are intact. This never assesses artistic merit."""
import argparse
from pathlib import Path
from hashlib import sha256
from json import loads
from PIL import Image

def inspect(folder):
    log=folder/'frames.jsonl'
    run=loads((folder/'run.json').read_text())
    records=[loads(line) for line in log.read_text().splitlines()]
    files=[r['image'] for r in records]
    if not files or len(files)!=len(set(files)):
        raise ValueError(f'Expected discrete frames in {log}')
    if set(files)!={p.name for p in folder.glob('*.png')}:
        raise ValueError(f'PNG list does not match {log}')
    for r in records:
        path=folder/r['image']
        if path.stat().st_size!=r['bytes'] or sha256(path.read_bytes()).hexdigest()!=r['sha256']:
            raise ValueError(path)
        with Image.open(path) as im:
            if list(im.size)!=r['size'] or im.format!='PNG':
                raise ValueError(path)
            im.verify()
    print(folder.name,run['scene'],len(records),'frames',round(sum(r['seconds'] for r in records),2),'s',
          max(r['rss_mib'] for r in records),'MiB',sum(r['bytes'] for r in records),'bytes')
    return records

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folders',nargs='+',type=Path)
    args=cli.parse_args()
    print('Total',sum(len(inspect(f)) for f in args.folders))
