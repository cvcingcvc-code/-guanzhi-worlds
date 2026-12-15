"""Close a gap between two GitHub transfers with an already-rendered Codex Cloud RGB proof.

Prepare and test in build/ by default. Explicit --archive is restricted to missing
spans of the river films on the project's existing evidence branch.
"""
import argparse
import json
import os
from pathlib import Path
import tempfile
from pick import collect
from rgbclip import encode,digest
from receive_clip import recover,checked_write
from reassemble import plan
from snapshot import ROOT,REF,git
from restore import catalog


def freeze(src,name,first,last,stage):
    expected,=catalog()[name]
    stage.mkdir(exist_ok=False,parents=True)
    inputs=stage/'source'
    packet=stage/'archive'
    ids=list(range(first,last+1))
    if not 1<=first<=last<=168 or len(ids)>40:raise ValueError('Use a short consecutive segment')
    collect(src,inputs,ids)
    take=json.loads((inputs/'run.json').read_text())
    if take['input_sha256']!=expected['sha256'] or take['size']!=[1280,720]:
        raise ValueError('Wrong project or dimensions')
    for row in map(json.loads,(inputs/'frames.jsonl').read_text().splitlines()):
        if 'remote_run' in row or 'reused_digest' in row:
            raise ValueError('Do not upload a duplicate remote transfer')
    encode(inputs,packet/name)
    receipt=json.loads((packet/name/'rgb.json').read_text())
    key=f'cloud-{first:04}-{last:04}'
    checked=recover(packet/name,stage/'decoded',key,expected['sha256'])
    if not checked['verified'] or checked['committed']!=len(ids):raise ValueError('Lossless check failed')
    manifest=''.join(f'{digest(file.read_bytes())}  {name}/{file.name}\n' for file in sorted((packet/name).iterdir()))
    checked_write(packet/'SHA256SUMS',manifest.encode())
    return dict(asset=expected['sha256'],first=first,last=last,clip=receipt['sha256'],
                host='Codex Cloud',path=f'evidence/cloud/{name}/{key}',sha256=digest(manifest.encode()))


def archive(stage,name,record):
    if git('branch','--show-current').strip()!=b'codex/snow-courtyard':
        raise ValueError('Use the production branch')
    first,last=record['first'],record['last']
    for entry in plan(name)['entries']:
        if entry['first']<=last and first<=entry['last']:raise ValueError('Transfer already recorded')
    git('fetch','--no-tags','origin',REF+':refs/remotes/origin/codex/s03-evidence')
    parent=git('rev-parse','FETCH_HEAD').decode().strip()
    src=git('rev-parse','HEAD').decode().strip()
    key=Path(record['path']).name
    target=Path('evidence/motion/transfers')/name/key
    if target.exists():raise ValueError('Receipt already exists')
    packet=stage/'archive'
    files={record['path']+'/'+path.relative_to(packet).as_posix():path
           for path in packet.rglob('*') if path.is_file()}
    with tempfile.TemporaryDirectory(dir=ROOT/'build') as tmp:
        env=dict(os.environ,GIT_INDEX_FILE=tmp+'/index')
        git('read-tree',parent,env=env)
        if git('ls-files','--',record['path'],env=env):raise ValueError('Existing proof in evidence branch')
        for asset,f in files.items():
            blob=git('hash-object','-w',str(f.resolve())).decode().strip()
            git('update-index','--add','--cacheinfo','100644,'+blob+','+asset,env=env)
        tree=git('write-tree',env=env).decode().strip()
        tip=git('commit-tree',tree,'-p',parent,'-m',f'{name} cloud RGB proof {first} through {last}').decode().strip()
    record.update(snapshot=tip,packaging_commit=src)
    checked_write(stage/'cloud.json',(json.dumps(record,indent=2)+'\n').encode())
    git('push','origin',tip+':'+REF)
    mirror=ROOT/'build'/'readback.git'
    if not mirror.exists():git('init','--bare','--quiet',str(mirror))
    prefix=['--git-dir='+str(mirror)]
    git(*prefix,'fetch','--no-tags','--quiet','https://github.com/cvcingcvc-code/-guanzhi-worlds.git',
        REF+':refs/heads/checkpoints')
    git(*prefix,'merge-base','--is-ancestor',tip,'refs/heads/checkpoints')
    for asset,f in files.items():
        if git(*prefix,'cat-file','blob',tip+':'+asset)!=f.read_bytes():raise ValueError(asset)
    target.mkdir(parents=True,exist_ok=False)
    for basename in ['frames.jsonl','run.json','rgb.json']:
        checked_write(target/basename,(packet/name/basename).read_bytes())
    checked_write(target/'cloud.json',(stage/'cloud.json').read_bytes())
    print(target,tip,flush=True)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('name',choices=('J90','J91','J92','J133','J134'))
    cli.add_argument('src',type=Path)
    cli.add_argument('first',type=int)
    cli.add_argument('last',type=int)
    cli.add_argument('stage',type=Path)
    cli.add_argument('--archive',action='store_true')
    opt=cli.parse_args()
    data=freeze(opt.src,opt.name,opt.first,opt.last,opt.stage)
    if opt.archive:archive(opt.stage,opt.name,data)
    print(json.dumps(data))
