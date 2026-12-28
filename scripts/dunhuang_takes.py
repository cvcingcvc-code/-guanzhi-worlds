#!/usr/bin/env python3
"""Index camera tests and preserve the exact, deduplicated scene-source snapshots."""
import argparse
import datetime
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import zipfile

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from coordination.relay import guard
from coordination.protocol import require


def records(take):
    require(bool(re.fullmatch('[BMPTN][0-9]{2}',take)),'unknown test name')
    directory=ROOT/'build/dunhuang/within'/take
    require(directory.resolve()==directory,'source location')
    docs=ROOT/'evidence/dunhuang/within'/take
    run=json.loads((docs/'run.json').read_text())
    frames=[json.loads(r) for r in (docs/'frames.jsonl').read_text().splitlines()]
    snap=sorted((directory/'src').glob('*.py'))
    require(snap and all(f.is_file() and f.resolve()==f and f.stat().st_size<150000 for f in snap),
            'expected local scene modules')
    when=datetime.datetime.fromtimestamp(min(f.stat().st_mtime for f in snap),
                                         datetime.timezone.utc).isoformat()
    rev=subprocess.check_output(['git','rev-list','-1','--before='+when,'HEAD'],text=True).strip()
    source={f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in snap}
    return dict(snapshot_utc=when,base_at_copy=rev,within=source,camera=run['camera'],lens=run['lens'],
                samples=run['samples'],width=run['width'],bounces=run['bounces'],threads=run['threads'],
                project_sha256=run['blend_sha256'],frames=[r['frame'] for r in frames],
                total_seconds=round(sum(r['seconds'] for r in frames),3),
                peak_mib=max(r['peak_mib'] for r in frames)),snap


def main():
    guard()
    ap=argparse.ArgumentParser()
    ap.add_argument('batch')
    ap.add_argument('takes',nargs='+')
    args=ap.parse_args()
    require(bool(re.fullmatch('sources-[a-z]+',args.batch)), 'name this archive')
    dest=ROOT/'build/dunhuang/within'/args.batch
    require(dest.resolve()==dest,'use build cache')
    records_by_take={}
    contents={}
    for name in args.takes:
        rec,files=records(name)
        records_by_take[name]=rec
        for f in files:
            contents[rec['within'][f.name]]=f.read_bytes()
    index=dest.with_suffix('.json')
    packed=dest.with_suffix('.zip')
    require(not any(f.exists() for f in (packed,index)),'preserve previous receipts')
    index.write_text(json.dumps(records_by_take,ensure_ascii=False,indent=2)+'\n')
    with zipfile.ZipFile(packed,'x') as z:
        for digest,data in sorted(contents.items()):
            entry=zipfile.ZipInfo(digest+'.txt')
            z.writestr(entry,data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    with zipfile.ZipFile(packed) as z:
        require(z.testzip() is None and all(
            hashlib.sha256(z.read(d+'.txt')).hexdigest()==d for d in contents),'snapshot mismatch')
    print(len(records_by_take),'takes',len(contents),'distinct files',packed.stat().st_size,'bytes')


if __name__=='__main__':
    main()
