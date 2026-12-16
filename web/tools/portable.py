"""Make a deterministic, self-contained viewer ZIP. Reopen it and verify the contents in a fresh directory."""
from pathlib import Path
from hashlib import sha256
import argparse
import json
import re
import zipfile

ROOT=Path(__file__).resolve().parents[1]
PREFIX='guanzhi/'
BASE='https://github.com/cvcingcvc-code/-guanzhi-worlds/blob/codex/snow-courtyard/'
SHELL='index.html embed.html example.html example.css embed.js example.js index.js viewer.css index.d.ts scenes.d.ts manifest.json THIRD_PARTY.md'.split()


def record(data):
    return dict(bytes=len(data),sha256=sha256(data).hexdigest())


def distribution():
    dist=ROOT/'dist'
    original=json.loads((dist/'manifest.json').read_bytes())
    assets={'assets/'+key:meta for key,meta in original.items()}
    expected=set(assets).union(SHELL)
    if len(assets)!=51 or sum(name.endswith('.glb') for name in assets)!=12:
        raise ValueError('Need the six complete camera packages')
    found=set()
    for file in dist.rglob('*'):
        if file.is_symlink():raise ValueError(file)
        if file.is_file():found.add(file.relative_to(dist).as_posix())
    if found!=expected:raise ValueError(('Unexpected distribution files',found^expected))
    payload={}
    for name in sorted(expected):
        buf=(dist/name).read_bytes()
        if name in assets:
            if record(buf)!=assets[name] or buf!=(ROOT/name).read_bytes():raise ValueError('Mismatched asset '+name)
        if name in ('example.html','example.css','example.js','embed.js','embed.html','THIRD_PARTY.md'):
            if buf!=(ROOT/name).read_bytes():raise ValueError('Rebuild '+name)
        payload[PREFIX+name]=buf
    # Keep in-package examples relative. Point only source citations at the project tree.
    guide=(ROOT/'README.md').read_text(encoding='utf-8')
    guide=re.sub(r'\]\(\.\./docs/',']('+BASE+'docs/',guide).replace('](tests/',']('+BASE+'web/tests/')
    guide=guide.replace('](../showcase/',']('+BASE+'showcase/')
    payload[PREFIX+'README.md']=guide.encode()
    if payload[PREFIX+'index.html']!=payload[PREFIX+'example.html']:raise ValueError('Missing start page')
    return payload


def package(destination,out,check,payload=None):
    if payload is None:payload=distribution()
    if not payload or any(not re.fullmatch(r'[A-Za-z0-9._/-]+',n) or
                          set(n.split('/'))&{'','.','..'} for n in payload):
        raise ValueError('Unsafe or empty distribution')
    names=sorted(payload)
    if not check:
        destination.parent.mkdir(exist_ok=True,parents=True)
        with zipfile.ZipFile(destination,'x') as archive:
            for name in names:
                item=zipfile.ZipInfo(name)  # ZIP epoch, no host time zone or personal metadata.
                item.create_system=3
                item.external_attr=0o100644<<16
                archive.writestr(item,payload[name],compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    with zipfile.ZipFile(destination) as archive:
        if archive.namelist()!=names:raise ValueError('Unexpected path, order, or duplicate')
        out.mkdir(parents=True,exist_ok=False)
        for name in names:
            buf=archive.read(name)
            if buf!=payload[name]:raise ValueError(name)
            file=out/name
            file.parent.mkdir(parents=True,exist_ok=True)
            with file.open('xb') as stream:stream.write(buf)
            if file.read_bytes()!=buf:raise ValueError('Readback '+name)
    report=dict(archive=record(destination.read_bytes()),files=len(names),
                uncompressed=sum(map(len,payload.values())),entries={n:record(payload[n]) for n in names})
    with (out/'package.json').open('x') as fp:print(json.dumps(report,indent=2),file=fp)
    print(len(names),'verified files',report['archive'])


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('destination',type=Path)
    cli.add_argument('out',type=Path,help='Unused staging directory')
    cli.add_argument('--check',action='store_true',help='Check and extract an existing archive')
    a=cli.parse_args()
    package(a.destination,a.out,a.check)
