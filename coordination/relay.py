#!/usr/bin/env python3
"""Cloud-only GitHub inbox. A0 makes production decisions. No task supplies a command."""
from __future__ import annotations

import argparse
import fcntl
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
from functools import lru_cache
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
if not __package__:
    sys.path.insert(0,str(ROOT))
from coordination.protocol import (BRANCH, ERRORS, MAX_BYTES, OWNER, REF, REPO, SHA, Refused,
                                   admit, candidates, canonical, decode, digest, hold, key, parse,
                                   receipt, require, signed, task_id, transition)

TRACK = 'refs/remotes/origin/'+BRANCH
CACHE = ROOT/'build/dunhuang/coordination'
REMOTE = 'https://github.com/'+REPO
PREFIX = 'coordination/inbox/'
PATH = re.compile(r'coordination/inbox/(DH-[0-9]{6})\.json')
PROOF_ROOTS = ('docs/dunhuang/', 'evidence/dunhuang/', 'showcase/dunhuang/',
               'scenes/dunhuang/', 'web/dunhuang/', 'scripts/dunhuang/')
SHA256 = re.compile(r'[0-9a-f]{64}')


def utc():
    return datetime.now(timezone.utc).isoformat(timespec='seconds')


def git(*args):
    # All subcommands and refs below are constants or locally computed object IDs.
    return subprocess.run(['git','--literal-pathspecs',*args], check=True, cwd=ROOT,
                          stdout=subprocess.PIPE, timeout=150).stdout


def oid(ref):
    sha = git('rev-parse','--verify',ref+'^{commit}').decode().strip()
    require(SHA.fullmatch(sha),'unexpected commit')
    return sha


def guard():
    require(sys.platform=='linux' and ROOT.is_relative_to('/workspace')
            and Path('/etc/codex/network-policy.json').is_file(), 'expected authorized Cloud workspace')
    require(Path(git('rev-parse','--show-toplevel').decode().strip()).resolve()==ROOT,
            'different checkout')
    require(git('branch','--show-current').decode().strip()==BRANCH,'wrong branch')
    for flags in ([],['--push']):
        urls=git('remote','get-url','--all',*flags,'origin').decode().splitlines()
        require(len(urls)==1 and urls[0] in (REMOTE,REMOTE+'.git'), 'wrong origin')
    for d in (HERE/'inbox', HERE/'status', HERE/'results', CACHE):
        require(d.resolve()==d,'symbolic link in coordination path')
    CACHE.mkdir(parents=True,exist_ok=True)


def atomic(file, obj):
    data = (json.dumps(obj,ensure_ascii=False,indent=2,sort_keys=True)+'\n').encode()
    require(not file.is_symlink() and file.resolve()==file, 'refuse link')
    if file.is_file() and file.read_bytes()==data:
        return
    file.parent.mkdir(exist_ok=True,parents=True)
    with tempfile.NamedTemporaryFile(dir=file.parent, delete=False, suffix='.tmp') as f:
        f.write(data)
        f.flush()
        os.fsync(f.fileno())
    os.replace(f.name,file)
    fd = os.open(file.parent,os.O_DIRECTORY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def load(file):
    require(file.resolve()==file and file.is_file(),'expected local record')
    return decode(file.read_bytes())


def github(suffix):
    # No bearer tokens, task URLs, arbitrary hosts or redirects.
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *args):
            raise Refused("GitHub redirect")
    url = 'https://api.github.com/repos/'+REPO+'/'+suffix
    request = urllib.request.Request(url, headers={'Accept':'application/vnd.github+json',
                                                  'User-Agent':'Dunhuang-A0-Relay'})
    with urllib.request.build_opener(NoRedirect()).open(request, timeout=15) as r:
        require(r.status==200, 'GitHub evidence missing')
        raw=r.read(4_194_305)
        require(len(raw)<=4_194_304,'GitHub response too large')
        return decode(raw)


def authenticate(commit, parent):
    require(SHA.fullmatch(commit) and SHA.fullmatch(parent),'invalid object ids')
    # A locally signed Git commit verified by GitHub, or an exact owner push.
    # Never infer the pusher from a user-editable author, email or task field.
    try:
        if signed(github('commits/'+commit),commit,parent):
            return 'verified:'+OWNER
        for page in range(1,4):
            events=github(f'events?per_page=100&page={page}')
            proof=receipt(events,commit,parent)
            if proof:
                return proof
            if len(events)<100:
                break
    except (urllib.error.URLError, TimeoutError, OSError, ValueError, TypeError, AttributeError) as exc:
        raise Refused('cannot verify coordinator with GitHub') from exc
    raise Refused('awaiting verified owner signature or exact owner push event')


def tree(ref, path):
    rows = git('ls-tree','-r','-z','--full-tree',ref,'--',path).split(b'\0')
    for row in rows:
        if not row:
            continue
        tag, file = row.split(b'\t',1)
        mode,kind,blob = tag.decode().split()
        yield file.decode(), mode,kind,blob


def blob_at(ref, path, limit=MAX_BYTES):
    rows = list(tree(ref,path))
    require(len(rows)==1 and rows[0][:3]==(path,'100644','blob'), 'expected regular tracked data')
    key = rows[0][3]
    require(int(git('cat-file','-s',key))<=limit,'data exceeds limit')
    return git('cat-file','blob',key)


def revision(req, *, source_only=False):
    """Ignore queue/docs churn when deciding whether work is identical."""
    target = req['target']
    if not source_only and (req['kind'] in ('render','review') or req['goal']=='reopen'):
        archive='showcase/dunhuang/projects/'+target+'.blend'
        entries=list(tree(req['base'],archive))
        if entries:
            require(len(entries)==1 and entries[0][:3]==(archive,'100644','blob'),
                    'expected an archived scene')
            return digest(canonical([archive,entries[0][3],"cycles-4.5.17"]))
    paths = ['scripts/dunhuang.py', 'scenes/snow/meshkit.py', 'scenes/dunhuang/stage.py',
             'scenes/dunhuang/requirements.txt']
    if target in ('oasis','dunes','night'):
        paths += ['scenes/dunhuang/landscape/']
    elif target=='flight':
        paths += ['scenes/dunhuang/flight/']
    elif target in ('river','pond','bloom','procession','revel','dusk'):
        paths += ['scenes/dunhuang/within/','scenes/dunhuang/river/',
                  'scenes/dunhuang/earth.py','scenes/dunhuang/ornament/']
        if target in ('revel','dusk','pond','procession'):
            paths += ['scenes/dunhuang/revel/']
        if target in ('revel','dusk','pond','procession','river'):
            paths += ['scenes/dunhuang/flight/']
    elif target=='web':
        paths += ['web/dunhuang/','web/package-lock.json']
    elif target in ('film','making','delivery'):
        paths += ['scenes/dunhuang/','showcase/dunhuang/','scripts/']
    else:
        paths += ['scenes/dunhuang/']
    return digest(git('ls-tree','-rz',req['base'],'--',*paths))


@lru_cache(maxsize=128)
def verified_here(resolver, commit, parent):
    """Coalesce repeated checks in one call. The cache never crosses processes."""
    return resolver(commit,parent)


def provenance(tip,req,commit,raw,records):
    """Bind the first GitHub decision to immutable request data and any published status."""
    i=req['id']
    parent=req['base']
    token=revision(req)
    identity=dict(request=req,commit=commit,sha256=digest(raw),revision=token,key=key(req,token))
    path='coordination/status/'+i+'.json'
    public=decode(blob_at(tip,path,2**22)) if list(tree(tip,path)) else None
    local=records.get(i)
    for prior in (public,local):
        if prior is None:
            continue
        require(all(prior[k]==v for k,v in identity.items()) and prior['history'] and
                prior['history'][-1]['state']==prior['state'], 'changed task identity or record')
    if public and local:
        n=len(public['history'])
        require(public['authority']==local['authority'] and
                local['history'][:n]==public['history'], 'unpublished authority or rollback')
        if n==len(local['history']):
            require(public==local,'status differs from published history')
    # A cold checkout and a local-only status have no trusted GitHub decision.
    # The private witness is written only after the coordinator was checked.
    witness=CACHE/'verified'/(i+'.json')
    bounds=dict(repo=REPO,ref=REF,owner=OWNER,commit=commit,parent=parent,
                id=i,sha256=identity['sha256'])
    if public and witness.is_file():
        proof=public['authority']
        require(load(witness)==dict(**bounds,authority=proof), 'GitHub witness changed')
    else:
        proof=verified_here(authenticate,commit,parent)
    require(proof=='verified:'+OWNER or re.fullmatch(r'push:[0-9]+',proof),
            'unrecognized GitHub witness')
    require(all(row is None or row['authority']==proof for row in (public,local)),
            'incorrect coordinator proof')
    if not public or not witness.is_file():
        atomic(witness,dict(**bounds,authority=proof))
    if public and local is None:
        records[i]=public
    return proof,token


def read_inbox(tip, records, now):
    """Accept additions only. Re-read history rather than trusting a local cursor."""
    found = {}
    incoming = []
    for path, mode, kind, _blob in tree(tip, PREFIX):
        if path==PREFIX+'README.md':
            continue
        match = PATH.fullmatch(path)
        require(match and (mode,kind)==('100644','blob'),'invalid inbox path or mode')
        i = task_id(match[1])
        raw = blob_at(tip,path)
        commits = git('rev-list','--full-history','--max-count=2',tip,'--',path).decode().splitlines()
        require(len(commits)==1,'modified or reused inbox id')
        commit = commits[0]
        found[i] = commit
        parents = git('rev-list','--parents','-n','1',commit).decode().split()
        require(len(parents)==2,'need complete single-parent history')
        parent = parents[1]
        names = git('diff-tree','-r','--no-renames','--name-status','-z',parent,commit)
        require(names==b'A\0'+path.encode()+b'\0','task must be the only new file in its commit')
        req = parse(raw,i,parent)
        proof,token=provenance(tip,req,commit,raw,records)
        incoming.append((req,commit,raw,proof,token))
    require(set(records)<=set(found),'inbox deletion or rollback')
    for req,commit,raw,proof,token in sorted(incoming,key=lambda v:v[0]['id']):
        admit(records,req,commit,raw,proof,token,now)
    return found


def fetch(phase, records):
    previous, head = oid(TRACK), oid('HEAD')
    git('fetch','--quiet','--no-tags','--no-recurse-submodules','--refmap=','origin',REF)
    tip = oid('FETCH_HEAD')
    require(git('merge-base',previous,tip).decode().strip()==previous, 'remote history rewound')
    counts = list(map(int,git('rev-list','--left-right','--count',head+'...'+tip).split()))
    require(not all(counts),'divergent history, preserve both sides')
    ahead = []
    if counts[1]:
        ahead = git('rev-list','--reverse',head+'..'+tip).decode().splitlines()
        for sha in ahead:
            delta=git('diff-tree','--no-commit-id','--no-renames','-r','--name-only','-z',sha)
            names = delta.strip(b'\0').split(b'\0')
            require(len(names)==1 and PATH.fullmatch(names[0].decode()),'review non-inbox upstream change')
    now = utc()
    found = read_inbox(tip,records,now)
    if ahead:
        require(set(ahead)<=set(found.values()),'upstream is not append-only')
        require(not git('diff','--cached','--name-only') and
                not git('status','--porcelain','--',PREFIX), 'protect pending edits before fast-forward')
        require(oid('HEAD')==head,'checkout changed')
        git('merge','--ff-only',tip)
    if previous!=tip:
        git('update-ref',TRACK,tip,previous)
    return dict(at=now,phase=phase,tip=tip,inbox=len(found),fast_forwarded=len(ahead),
                local_ahead=counts[0])


def records_on_disk():
    out = {}
    for f in sorted((HERE/'status').glob("*.json")):
        i=task_id(f.stem)
        obj=load(f)
        require(obj['request']['id']==i and obj['history'] and obj['history'][-1]['state']==obj['state'],
                'status mismatch')
        out[i]=obj
    return out


def confirm_publication(tip, i):
    local = HERE/'status'/(i+'.json')
    path = local.relative_to(ROOT).as_posix()
    require(blob_at(tip,path,2**22)==local.read_bytes(),
            'publish and verify the prior state before work')


def render_origin(tip,req,config):
    """Read the approved scene bytes. A newly built master needs the same source tree."""
    target=req['target']
    archive='showcase/dunhuang/projects/'+target+'.blend'
    ref=req['base']
    require(git('merge-base',ref,tip).decode().strip()==ref, 'unrelated render input')
    if not list(tree(ref,archive)):
        original=revision(req,source_only=True)
        require(original==revision(dict(req,base=tip),source_only=True),
                'new master has different source inputs')
        ref=tip
    data=blob_at(ref,archive,100*1024*1024)
    require(data and digest(data)==config['blend_sha256'], 'render from a different project')
    return dict(path=archive,ref=ref,blob=next(tree(ref,archive))[3],sha256=config['blend_sha256'])


def evidence(tip, rels, req, frames_dir):
    """Pin each real proof to its committed blob. Frame sequences stay on Cloud."""
    require(0<len(rels)<=16, 'evidence required')
    proofs = []
    for rel in rels:
        p=PurePosixPath(rel)
        require(p.as_posix()==rel and not p.is_absolute() and '..' not in p.parts and
                (rel.startswith(PROOF_ROOTS) or re.fullmatch(r'scripts/dunhuang(?:_[a-z0-9_]+)?\.py',rel))
                and not re.search(r'[\x00-\x1f\\]',rel), 'invalid proof')
        file=ROOT/rel
        require(file.resolve()==file and file.is_file() and file.stat().st_size>0,
                'missing or linked proof')
        rows=list(tree(tip,rel))
        require(len(rows)==1 and rows[0][0]==rel and rows[0][1] in ('100644','100755')
                and rows[0][2]=='blob','proof must be committed and pushed')
        require(git('hash-object','--no-filters','--',rel).decode().strip()==rows[0][3],
                'proof differs from remote')
        with file.open('rb') as f:
            from hashlib import file_digest
            record=dict(path=rel, ref=tip, blob=rows[0][3], sha256=file_digest(f,'sha256').hexdigest())
        if req['kind']=='render' and p.suffix=='.jsonl':
            from PIL import Image
            require(frames_dir is not None,'specify original Cloud frame directory')
            base = ROOT/frames_dir
            require(base.resolve()==base and base.is_relative_to(ROOT/'build/dunhuang')
                    and base.is_dir(), 'frame directory')
            config = load(base/'run.json')
            config_path=p.with_name('run.json').as_posix()
            require(decode(blob_at(tip,config_path,2**22))==config,
                    'unpublished or different run settings')
            width=config['width']
            require(config['shot']==req['target'] and config['engine']=='CYCLES' and config['fps']==24
                    and SHA256.fullmatch(config.get('blend_sha256') or '')
                    and type(width) is int and config['height']==width*9//16 and width%16==0
                    and ((req['goal']=='preview' and 0<width<=1920)
                         or (req['goal']=='uhd' and width==3840)
                         or (req['goal'] in ('still','sequence') and width==1920)), 'wrong render')
            origin=render_origin(tip,req,config)
            original=base/'frames.jsonl'
            require(original.resolve()==original and original.is_file()
                    and 0<original.stat().st_size<=2**22 and file.stat().st_size<=2**22,
                    'missing or oversize frame record')
            receipts={}
            for saved in original.read_bytes().splitlines():
                capture=decode(saved)
                n=capture['frame']
                require(type(n) is int and n not in receipts, 'duplicate capture')
                receipts[n]=capture
            frames=[]
            for line in file.read_bytes().splitlines():
                row=decode(line)
                f=row['frame']
                require(type(f) is int and f not in frames and receipts.get(f)==row and
                        row['file']==f"{req['target']}-{f:04d}.png", 'invalid frame record')
                image=base/row['file']
                require(image.resolve()==image and image.is_file() and
                        digest(image.read_bytes())==row['sha256'], 'missing or altered pixels')
                with Image.open(image) as img:
                    require(img.size==(width,width*9//16) and
                            digest(img.convert('RGB').tobytes())==row['rgb'],'size or RGB mismatch')
                frames.append(f)
            require(frames,'no verified frames')
            record.update(frames=frames,width=width,blend=config['blend_sha256'],
                          run=digest(canonical(config)),origin=origin,settings=config_path)
        proofs.append(record)
    return proofs


def publish_view(records,active):
    """status is authoritative. Rebuild derived queue and receipts after interruptions."""
    overview=[]
    for i,r in sorted(records.items()):
        task_id(i)
        atomic(HERE/'status'/(i+'.json'),r)
        block = hold(records,i,active)
        overview.append(dict(id=i, state=r['state'], attempt=r['attempt'],
                             hold=block if block!=r['state'] else None,
                             target=r['request']['target'], kind=r['request']['kind']))
        if r['state'] in ('done','blocked','duplicate'):
            obj=dict(id=i, state=r['state'], request_sha256=r['sha256'], commit=r['commit'],
                     completed=r['completed'], reused=r.get('reused',[]), attempts=r['attempt'],
                     proofs=[e for e in r['history'] if e.get('evidence')], event=r['history'][-1])
            atomic(HERE/'results'/(i+'.json'),obj)
    ready=candidates(records,active)
    atomic(HERE/'queue.json',dict(schema=1, worker='A0', ready=ready, tasks=overview))
    return ready


def run(args):
    guard()
    with (CACHE/'writer.lock').open('a+') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX | fcntl.LOCK_NB)
        records=records_on_disk()
        seen=fetch(args.phase if args.action=='check' else args.action, records)
        active=load(HERE/'production.json')['active']
        if args.action!='check':
            i=task_id(args.id)
            require(i in records,'unknown task')
            require(seen['local_ahead']==0,'publish local changes first')
            if args.action!='claim' or records[i]['attempt']:
                confirm_publication(seen['tip'],i)
            proofs=None
            if args.action in ('checkpoint','finish'):
                proofs=evidence(seen['tip'],args.evidence,records[i]['request'],args.frames_dir)
            transition(records,i,args.action,utc(),active=active,reason=args.reason,
                       evidence=proofs,note=args.note)
        ready=publish_view(records,active)
        seen.update(ready=ready, states={i:r['state'] for i,r in records.items()})
        with (CACHE/'checks.jsonl').open('a') as stream:
            print(json.dumps(seen),file=stream)
        print(json.dumps(seen, ensure_ascii=False))


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('action',choices=['check','claim','start','checkpoint','finish','fail'])
    ap.add_argument('id',nargs='?')
    ap.add_argument('--phase',choices=['start','end','resume'],default='resume')
    ap.add_argument('--reason',choices=ERRORS)
    ap.add_argument('--evidence',action='append',default=[])
    ap.add_argument('--frames-dir')
    ap.add_argument('--note')
    args=ap.parse_args()
    try:
        run(args)
    except (Refused, OSError, KeyError, TypeError, ValueError, subprocess.SubprocessError) as err:
        reason=str(err) if isinstance(err,Refused) else type(err).__name__
        print('HOLD:',reason,file=sys.stderr)
        if CACHE.resolve()==CACHE and CACHE.is_dir() and not (CACHE/'checks.jsonl').is_symlink():
            with (CACHE/'checks.jsonl').open('a') as stream:
                print(json.dumps(dict(at=utc(), phase=args.phase if args.action=='check'
                                      else args.action, hold=reason)),file=stream)
        sys.exit(2)


if __name__=='__main__':
    main()
