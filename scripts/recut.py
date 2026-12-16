"""Recover all graded images and the 45-second master from the two ungraded delivery archives."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

from deliver import ROOT,digest,json_bytes
from reel import ROLL,BOOK,main as assemble


def read(p):
    return json.loads(p.read_bytes())


def check_folder(folder,group):
    manifest=read(ROOT/'showcase/delivery'/(group+'.json'))
    entries=manifest['entries']
    for key,row in entries.items():
        p=folder/key
        if p.is_symlink() or digest(p)!=row:raise ValueError('Different archive member '+str(p))
    print(group,len(entries),'files checked',flush=True)
    return manifest['archive']


def reproduce(source,key,profile,out):
    proof=source/'checks'/key
    reference=read(proof/'run.json')
    if reference['finishing']['version']!=profile:raise ValueError('Wrong colour profile')
    folder=source/('scripts/bridge' if key=='J134' else 'scripts')
    if digest(folder/'finish.py')['sha256']!=reference['finishing']['pipeline_sha256']:
        raise ValueError('Unverified finishing script')
    for name in ('frames.jsonl','run.json','receipt.json'):
        if (proof/name).read_bytes()!=(BOOK/key/name).read_bytes():raise ValueError('Different edition '+key)
    new=out/('reprint-'+key)
    if not new.exists():
        # Only the two previously hashed source files travel into the new working folder.
        code=out/('source-'+key)
        code.mkdir()
        for name in ('finish.py','audit_frames.py'):
            shutil.copyfile(folder/name,code/name)
        subprocess.run([sys.executable,'-s','-B',str(code/'finish.py'),str(source/key),str(new),profile],check=True)
    if read(new/'run.json')!=reference:raise ValueError('Different processing parameters '+key)
    target=out/('graded-'+key)
    target.mkdir(exist_ok=True)
    records=[json.loads(row) for row in (proof/'frames.jsonl').read_bytes().splitlines()]
    logs=[json.loads(row) for row in (new/'frames.jsonl').read_bytes().splitlines()]
    if len(records)!=168 or len(logs)!=168:raise ValueError('Incomplete reprint '+key)
    for frame,(a,b) in enumerate(zip(records,logs,strict=True),1):
        a.pop('finish_seconds')
        b.pop('finish_seconds')
        png=new/a['image']
        if (a!=b or a['frame']!=frame or digest(png)!={k:a[k] for k in ('bytes','sha256')}):
            raise ValueError('Different output '+str(png))
        # Keep a separate view of the re-created pixels under the immutable production receipts.
        link=target/png.name
        if not link.exists():os.link(png,link)
        if not link.samefile(png):raise ValueError('Expected a reference to the recovered image')
    for name in ('frames.jsonl','run.json'):
        if not (target/name).exists():shutil.copyfile(proof/name,target/name)
        if digest(target/name)!=digest(proof/name):raise ValueError('Different reference '+key)
    print(key,len(records),'exact graded images',flush=True)
    return dict(shot=key,profile=profile,count=len(records),old_log=digest(proof/'frames.jsonl'),
                new_log=digest(new/'frames.jsonl'),script=reference['finishing']['pipeline_sha256'],
                seconds=round(sum(json.loads(r)['finish_seconds'] for r in (new/'frames.jsonl').read_bytes().splitlines()),4))


def recut(snow,river,out):
    out.mkdir(exist_ok=True,parents=True)
    result=dict(snow=check_folder(snow,'snow'),river=check_folder(river,'river'),shots=[],
                compared='All PNG bytes and finishing records, excluding elapsed time in each new frame receipt.')
    for key,_,profile in ROLL:
        result['shots'].append(reproduce(river if key.startswith('J') else snow,key,profile,out))
    master=BOOK/'reel'
    film=out/'reel'
    if not film.exists():assemble(film,out,False,read(master/'plan.json')['quality'])
    for key in ['plan.json','comparison.json','check.json','sequence.jpg','guanzhi.mp4']:
        p,q=master/key,film/key
        if key=='plan.json':
            a,b=read(p),read(q)
            for item in [a,b]:
                if Path(item['mux'][-1]).name!='guanzhi.mp4':raise ValueError('Not the dual reel')
                item['mux'][-1]='guanzhi.mp4'
            if a!=b:raise ValueError('Different EDL')
        elif key=='check.json':
            a,b=read(p),read(q)
            for item,file in [(a,p),(b,q)]:
                if item.pop('source_plan')!=digest(file.with_name('plan.json'))['sha256']:
                    raise ValueError('Invalid plan reference')
            if a!=b:raise ValueError('Different stream or mix')
        elif digest(p)!=digest(q):raise ValueError('Byte comparison failed '+key)
    result.update(reel=digest(film/'guanzhi.mp4'),frames=read(film/'check.json')['count'],
                  normalized=['plan.json mux output path','check.json source_plan digest'])
    with (out/'recut.json').open('xb') as dest:dest.write(json_bytes(result))
    print('Matched reel',result['reel'])


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    for k in ('snow','river','out'):cli.add_argument(k,type=Path)
    recut(**vars(cli.parse_args()))
