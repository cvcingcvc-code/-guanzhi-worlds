"""Cloud read-only handoff audit of any subset of the four ZIPs. No extraction or build directory required."""
import argparse
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile

HERE=Path(__file__).resolve().parents[1]/'showcase/delivery'
EXPECTED={'portfolio','scenes','snow','river'}


def audit(archive):
    kind=archive.stem.removeprefix('guanzhi-')
    if kind not in EXPECTED:raise ValueError('Unknown delivery '+archive.name)
    receipt=json.loads((HERE/(kind+'.json')).read_bytes())
    entries=receipt['entries']
    if (archive.name!=receipt['file'] or len(entries)!=receipt['files']
            or sum(r['bytes'] for r in entries.values())!=receipt['uncompressed']):
        raise ValueError('Inconsistent inventory')
    with archive.open('rb') as stream:
        sig=hashlib.file_digest(stream,'sha256').hexdigest()
    if receipt['archive']!=dict(bytes=archive.stat().st_size,sha256=sig):
        raise ValueError('The transported file differs from the delivery receipt')
    prefix=archive.stem+'/'
    with ZipFile(archive) as z:
        if z.namelist()!=[prefix+s for s in sorted(entries)]:
            raise ValueError('Different members, order or duplicates')
        expected=''.join(entries[k]['sha256']+'  '+k+'\n' for k in sorted(entries) if k!='SHA256SUMS')
        if z.read(prefix+'SHA256SUMS')!=expected.encode():raise ValueError('Different in-package checksum list')
        for name,row in entries.items():
            item=z.getinfo(prefix+name)
            if item.file_size!=row['bytes']:raise ValueError('Size differs '+name)
            with z.open(item) as fp:
                if hashlib.file_digest(fp,'sha256').hexdigest()!=row['sha256']:
                    raise ValueError('Member digest differs '+name)
    print(archive.name,len(entries),'checked',sig,flush=True)
    return kind


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('files',type=Path,nargs='+')
    p.add_argument('--complete',action='store_true',help='Require one of each delivery')
    args=p.parse_args()
    found=list(map(audit,args.files))
    if len(found)!=len(set(found)) or (args.complete and set(found)!=EXPECTED):
        raise ValueError('Expected the four distinct archives')
