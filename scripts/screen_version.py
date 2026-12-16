"""Verify or recover any L01–L10 projection study from its line edits and the L10 sources."""
import argparse
import hashlib
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
HISTORY=ROOT/'evidence/screen/history.json'


def read_edition(history,code):
    result={}
    for name,sha256 in history['editions'][code].items():
        source=ROOT/name
        if source.resolve().relative_to(ROOT).as_posix()!=name:
            raise ValueError('Unexpected path '+name)
        raw=source.read_bytes()
        if hashlib.sha256(raw).hexdigest()!=history['files'][name]:
            raise ValueError('Use sources from the L10 commit for '+name)
        lines=raw.decode().splitlines(keepends=True)
        for start,end,text in reversed(history['objects'][sha256]):
            lines[start:end]=[text]
        data=''.join(lines).encode()
        if hashlib.sha256(data).hexdigest()!=sha256:
            raise ValueError(code+' '+name)
        result[name]=data
    return result


if __name__=='__main__':
    history=json.loads(HISTORY.read_bytes())
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('code',nargs='?',choices=sorted(history['editions']))
    cli.add_argument('out',nargs='?',type=Path,help='New folder for the selected study')
    args=cli.parse_args()
    if args.out and not args.code:cli.error('Choose one edition first')
    for code in [args.code] if args.code else sorted(history['editions']):
        recovered=read_edition(history,code)
        if args.out:
            args.out.mkdir(parents=True,exist_ok=False)
            for name,payload in recovered.items():
                path=args.out/name
                path.parent.mkdir(parents=True,exist_ok=True)
                path.write_bytes(payload)
        print(code,len(recovered),'files verified')
