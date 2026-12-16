"""Retrieve only an approved renderer's existing output. Check all recorded byte digests."""
from pathlib import Path
import hashlib,sys,subprocess,json,shutil
from restore import catalog
from audit_frames import inspect


def fetch(run_id,source):
    url='repos/cvcingcvc-code/-guanzhi-worlds/actions/runs/'+str(int(run_id))
    run=json.loads(subprocess.check_output(['gh','api',url],text=True))
    if (run['head_sha']!=source or run['name']!='Palace study' or run['conclusion']!='success'
        or run['head_branch']!='codex/snow-courtyard'):raise ValueError('Different or unsuccessful run')
    prefix='evidence/remote/'+str(run['id'])+'-'+str(run['run_attempt'])
    def git(*args):return subprocess.check_output(['git',*args])
    git('fetch','--no-tags','origin','refs/heads/codex/s03-evidence:refs/remotes/origin/codex/s03-evidence')
    snapshot=git('rev-parse','refs/remotes/origin/codex/s03-evidence').decode().strip()
    def read(f):return git('cat-file','blob',snapshot+':'+prefix+'/'+str(f))
    record=read('SHA256SUMS')
    raw=Path('build')/('remote-'+str(run['id'])+'-'+str(run['run_attempt']))
    for row in record.decode().splitlines():
        digest,member=row.split('  ',1)
        path=Path(member)
        if path.is_absolute() or '..' in path.parts:raise ValueError(path)
        data=read(path)
        if hashlib.sha256(data).hexdigest()!=digest:raise ValueError('Remote mismatch at '+member)
        target=raw/path
        target.parent.mkdir(exist_ok=True,parents=True)
        if target.exists():
            if target.read_bytes()!=data:raise ValueError(target)
        else:target.write_bytes(data)
    host=(raw/'host.txt').read_text()
    if not ('executor=github-hosted Linux X64' in host and 'source='+source in host and 'verified Blender' in host):
        raise ValueError('Unexpected runner')
    info=dict(url=run['html_url'],source=source,snapshot=snapshot,path=prefix,
              sha256=hashlib.sha256(record).hexdigest())
    return raw,info


def receive(name,run_id,source):
    entry,=catalog()[name]
    raw,info=fetch(run_id,source)
    row,=inspect(raw/name)
    meta=json.loads((raw/name/'run.json').read_text())
    if (meta['input_sha256']!=entry['sha256'] or meta['build']!='2f5ec98689b8' or
            row['size']!=[1920,1080]):raise ValueError('Unexpected project, build or format')
    info.update(plate=row['sha256'],asset=meta['input_sha256'])
    dest=Path('showcase/stills/river')/name
    if not dest.exists():
        shutil.copytree(raw/name,dest)
        shutil.copyfile(raw/'host.txt',dest/'host.txt')
        with (dest/'remote.json').open('x') as fp:print(json.dumps(info,ensure_ascii=False,indent=2),file=fp)
    row2,=inspect(dest)
    stored=json.loads((dest/'remote.json').read_text())
    # Later fetches see a later, fast-forwarded tip.
    if row!=row2 or stored!={**info,'snapshot':stored['snapshot']}:raise ValueError('Local plate differs')
    print(info)


if __name__=='__main__':
    receive(*sys.argv[1:])
