"""Verify the tested standalone studies and archive them without changing any external path."""
from pathlib import Path
import argparse
import json
from portable import ROOT,record,package

NAMES=set('index.html main.js studio.js parts.css mark.svg THIRD_PARTY.md title.woff skiff.webp joinery.webp assets/studio.bin assets/bay.glb assets/boat.glb'.split())


def checked(folder):
    proofs=ROOT.parent/'evidence/web/parts'
    tested=json.loads((proofs/'release/review.json').read_bytes())
    if not tested['full'] or set(tested['pages'])!={'desk','pocket','small','wide','laptop'}:
        raise ValueError('Missing viewport evidence')
    expected=tested['manifest']
    if expected.keys()!=NAMES:raise ValueError('Unexpected package manifest')
    for page in tested['pages'].values():
        if page['errors'] or page['engine']!='cpu' or set(page['shots'])!={'start','open','layer','grey'}:
            raise ValueError('Incomplete layer, collapse or finish checks')
    gpu=json.loads((proofs/'release/webgl.json').read_bytes())
    if (gpu['manifest']!=expected or not gpu['full'] or set(gpu['pages'])!={'desk','pocket'} or
            any(p['engine']!='webgl' or p['errors'] for p in gpu['pages'].values())):
        raise ValueError('Browser evidence needs updating')
    if any(p.is_symlink() for p in folder.rglob('*')):raise ValueError('Unexpected link')
    paths={p.relative_to(folder).as_posix() for p in folder.rglob('*') if p.is_file()}
    if paths!=NAMES:raise ValueError(paths^NAMES)
    guide=(ROOT/'parts/README.md').read_bytes()
    payload={'parts/README.md':guide.replace(b'](../THIRD_PARTY.md)',b'](./THIRD_PARTY.md)')}
    for name in sorted(paths):
        buf=(folder/name).read_bytes()
        if record(buf)!=expected[name]:raise ValueError(name)
        payload['parts/'+name]=buf
    return payload


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder',type=Path)
    cli.add_argument('destination',type=Path)
    cli.add_argument('out',type=Path)
    cli.add_argument('--check',action='store_true')
    a=cli.parse_args()
    package(a.destination,a.out,a.check,checked(a.folder))
