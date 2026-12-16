"""Append selected small offline checkpoints and verify an independent cloud fetch.

Run only when upload to the project's evidence branch is authorized. No checkout
or history rewriting. Original .blend files and the worktree index stay intact.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile

from restore import ROOT, catalog, restore, decode

REF='refs/heads/codex/s03-evidence'

def git(*args,env=None):
    return subprocess.check_output(['git',*args],cwd=ROOT,env=env)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('files',nargs='+',type=Path)
    p.add_argument('--relative',help="Store a one-hop zstd patch relative to a compressed checkpoint")
    opts=p.parse_args()
    if git('branch','--show-current').strip()!=b'codex/snow-courtyard':
        raise ValueError('Use the production branch')
    git('fetch','--no-tags','origin',REF+':refs/remotes/origin/codex/s03-evidence')
    parent=git('rev-parse','FETCH_HEAD').decode().strip()
    source=git('rev-parse','HEAD').decode().strip()
    assets=[]
    with tempfile.TemporaryDirectory(dir=ROOT/'build') as tmp:
        env=dict(os.environ,GIT_INDEX_FILE=tmp+'/index')
        git('read-tree',parent,env=env)
        if opts.relative:
            original,=catalog()[opts.relative]
            if 'delta' in original:
                raise ValueError('Use a full checkpoint as base')
            base=restore(original)
            raw=str(Path(tmp)/'base.raw')
            subprocess.run(['zstd','-dq',str(base),'-o',raw],check=True)
        for path in opts.files:
            if path.suffix!='.blend' or path.is_symlink() or (not opts.relative and path.stat().st_size>=100*1024*1024):
                raise ValueError(path)
            if (ROOT/'docs'/'snapshots'/(path.stem+'.json')).exists():
                raise ValueError('Already saved '+path.stem)
            asset='evidence/v3/'+path.name+('.zst' if opts.relative else '')
            if git('ls-files','--',asset,env=env):
                raise ValueError('Existing name: '+asset)
            data=path.read_bytes()
            sha=hashlib.sha256(data).hexdigest()
            run=json.loads((path.parent/'run.json').read_text())
            if run['sha256']!=sha or not run['reopened'] or run['external_files']:
                raise ValueError('Reopen and check dependencies first')
            fields={}
            stored=path
            if opts.relative:
                decompressed=str(Path(tmp)/path.name)
                stored=Path(tmp)/(path.name+'.zst')
                subprocess.run(['zstd','-dq',str(path),'-o',decompressed],check=True)
                subprocess.run(['zstd','-7','--long=29','--patch-from='+raw,decompressed,'-o',str(stored)],check=True)
                if stored.stat().st_size>=100*1024*1024:
                    raise ValueError('Patch too large')
                fields['delta']=dict(base=opts.relative,sha256=hashlib.sha256(stored.read_bytes()).hexdigest(),
                                     bytes=stored.stat().st_size,compressed_sha256=sha)
                data=Path(decompressed).read_bytes()
                sha=hashlib.sha256(data).hexdigest()
                decode(dict(asset=asset,bytes=len(data),sha256=sha,**fields),stored.read_bytes())
            blob=git('hash-object','-w',str(stored)).decode().strip()
            git('update-index','--add','--cacheinfo','100644,'+blob+','+asset,env=env)
            assets.append(dict(asset=asset,blob=blob,bytes=len(data),sha256=sha,source=source,**fields))
        tree=git('write-tree',env=env).decode().strip()
        tip=git('commit-tree',tree,'-p',parent,'-m','Cloud checkpoints from '+source+': '+', '.join(i.name for i in opts.files)).decode().strip()
    git('push','origin',tip+':'+REF)
    mirror=ROOT/'build'/'readback.git'
    if not mirror.exists():
        git('init','--bare','--quiet',str(mirror))
    prefix=['--git-dir='+str(mirror)]
    # FETCH_HEAD alone is transient. A fast-forward-only branch in the
    # independent mirror lets later fetches negotiate from the verified tip.
    git(*prefix,'fetch','--no-tags','--quiet','https://github.com/cvcingcvc-code/-guanzhi-worlds.git',
        REF+':refs/heads/checkpoints')
    for item in assets:
        result=git(*prefix,'cat-file','blob',tip+':'+item['asset'])
        decode(item,result)
        item.update(snapshot=tip,independent_fetch=True)
        out=ROOT/'docs'/'snapshots'/(Path(item['asset'].removesuffix('.zst')).stem+'.json')
        out.parent.mkdir(parents=True,exist_ok=True)
        with out.open('x') as fp:
            print(json.dumps(item,indent=2),file=fp)
        print(item)

if __name__=='__main__':
    main()
