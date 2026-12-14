"""Fetch an unmodified .blend by pinned Git revision and verify it before use."""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
manifest=json.loads((ROOT/'docs/checkpoints.json').read_text(encoding='utf8'))
assets={a['scene']:a for a in manifest['assets']}
names=sys.argv[1:] or ['S02']
if not set(names)<=set(assets):
    raise SystemExit('Choose one or more of '+', '.join(assets))

def git(*args,check=True):
    return subprocess.run(['git',*args],cwd=ROOT,check=check,stdout=subprocess.PIPE)

commit=manifest['snapshot_commit']
if git('cat-file','-e',commit+'^{commit}',check=False).returncode:
    git('fetch','--no-tags',manifest['repository'],'refs/heads/'+manifest['branch'])
git('cat-file','-e',commit+'^{commit}')
target=ROOT/'checkpoints'
target.mkdir(exist_ok=True)
for name in names:
    item=assets[name]
    dest=target/Path(item['asset']).name
    ref=commit+':'+item['asset']
    oid=git('rev-parse',ref).stdout.decode().strip()
    if oid!=item['blob']:
        raise ValueError('Unexpected blob '+oid)
    data=dest.read_bytes() if dest.exists() else git('cat-file','blob',ref).stdout
    if len(data)!=item['bytes'] or hashlib.sha256(data).hexdigest()!=item['sha256']:
        raise ValueError('Size or SHA-256 mismatch. Preserving existing data: '+str(dest))
    if not dest.exists():
        with dest.open('xb') as out:
            out.write(data)
    print('Verified',dest.name,item['bytes'],item['sha256'])
