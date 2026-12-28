"""Inert request format and deterministic state transitions. No I/O here."""
from __future__ import annotations

import copy
import hashlib
import json
import re

REPO = "cvcingcvc-code/-guanzhi-worlds"
REPO_ID = 1496175536
BRANCH = "codex/millennium-dunhuang"
OWNER = "cvcingcvc-code"
OWNER_ID = 240276987
REF = "refs/heads/" + BRANCH
MAX_BYTES = 4096
MAX_ATTEMPTS = 3
ID = re.compile(r"DH-[0-9]{6}")
SHA = re.compile(r"[0-9a-f]{40}")
MURAL = dict(river=216, bloom=144, pond=216, procession=168, revel=288,
             flight=288, dusk=168)
SHOTS = dict(dunes=216, oasis=216, cliff=216, eaves=120, shrine=144, lotus=144,
             night=216, joinery=1, **MURAL)
RIGS = ('dunes','flight','revel','procession')
GOALS = {
    "model": ("geometry", "materials", "lighting", "camera", "rig"),
    "render": ("preview", "still", "uhd", "sequence"),
    "review": ("composition", "movement", "contact", "lighting"),
    "test": ("desktop", "touch", "retry", "release", "legacy"),
    "verify": ("reopen", "rebuild", "decode", "manifest"),
    "edit": ("timing", "titles", "sound"),
}
ERRORS = ("interrupted", "render_failed", "dependency", "storage", "network", "validation")
KEYS = {"schema", "id", "coordinator", "base", "kind", "target", "goal", "frames", "depends_on"}


class Refused(ValueError):
    """Untrusted input or unsafe transition. Never echo arbitrary inbox text."""


def require(condition, reason):
    if not condition:
        raise Refused(reason)


def canonical(obj):
    return json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode()


def digest(data):
    return hashlib.sha256(data).hexdigest()


def decode(raw):
    def unique(pairs):
        out = {}
        for k,v in pairs:
            require(k not in out, "duplicate JSON key")
            out[k] = v
        return out
    def invalid(_):
        raise Refused("nonfinite number")
    try:
        return json.loads(raw.decode("utf-8"), object_pairs_hook=unique, parse_constant=invalid)
    except (RecursionError, UnicodeError, json.JSONDecodeError, OverflowError, ValueError) as exc:
        raise Refused("invalid JSON") from exc


def task_id(value):
    require(isinstance(value,str) and ID.fullmatch(value) and value!='DH-000000', "invalid task id")
    return value


def parse(raw, filename_id, parent):
    require(0<len(raw)<=MAX_BYTES, "request size")
    req = decode(raw)
    require(type(req) is dict and set(req)==KEYS, "unexpected fields")
    require(type(req['schema']) is int and req['schema']==1, "schema")
    require(task_id(req['id']) == filename_id, "filename mismatch")
    require(req['coordinator']==OWNER, "unsupported coordinator")
    require(isinstance(parent,str) and SHA.fullmatch(parent) and req['base']==parent, "base must be parent")
    k,t,g = (req[name] for name in ('kind','target','goal'))
    require(all(isinstance(v,str) for v in (k,t,g)) and k in GOALS and g in GOALS[k], "operation")
    if k=='test':
        targets = ('web',)
    elif k=='edit' or g=='decode':
        targets = ('film','making')
    elif g=='manifest':
        targets = ('delivery',)
    else:
        targets = SHOTS
    require(t in targets, "target")
    require(not (g=='rig' and t not in RIGS), "rig target")
    f = req['frames']
    if k=='render':
        require(type(f) is list and len(f)==2 and all(type(i) is int for i in f)
                and 1<=f[0]<=f[1]<=SHOTS[t], "frame range")
        require(g not in ('still','uhd') or f[0]==f[1], "one frame required")
    else:
        require(f is None, "unexpected frames")
    deps = req['depends_on']
    require(type(deps) is list and len(deps)<=16 and all(task_id(dep)<filename_id for dep in deps)
            and deps==sorted(set(deps)), "dependencies must be distinct, sorted lower ids")
    return req


def identity(person):
    return isinstance(person,dict) and person.get("id")==OWNER_ID and person.get("login")==OWNER


def signed(commit, sha, parent):
    """Git attribution alone is not an authentication signal."""
    verification = (commit.get('commit') or {}).get('verification') or {}
    return (commit.get('sha')==sha and [p.get('sha') for p in commit.get('parents',[])]==[parent]
            and identity(commit.get('author')) and identity(commit.get('committer'))
            and verification.get('verified') is True and verification.get('reason')=='valid')


def receipt(events, sha, parent):
    for e in events:
        repo, p = e.get('repo') or {}, e.get('payload') or {}
        if (e.get('type')=='PushEvent' and repo.get('id')==REPO_ID and repo.get('name')==REPO
                and identity(e.get('actor')) and p.get('ref')==REF and p.get('head')==sha
                and p.get('before')==parent and str(e.get('id','')).isdigit()):
            return 'push:' + str(e['id'])
    return None


def key(req, revision):
    return digest(canonical([revision, req['kind'], req['target'], req['goal'], req['frames']]))


def equivalent(a, b):
    return a['key']==b['key']


def _same_target_conflict(first, second):
    return first==second or 'model' in (first,second)


def conflicts(a, b):
    """Same effort already in progress, or an overlapping frame range."""
    p, q = a['request'], b['request']
    if p['target']!=q['target']:
        return False
    if p['kind']==q['kind']=='render':
        if p['goal']!=q['goal']:
            return True
        x,y=p['frames'],q['frames']
        return x[0]<=y[1] and y[0]<=x[1]
    return _same_target_conflict(p['kind'],q['kind'])


def event(record, phase, now, **details):
    record['state'] = phase
    record['history'].append(dict(at=now, state=phase, attempt=record['attempt'], **details))


def _waiting_on(records, req):
    return next((dep for dep in req['depends_on']
                 if original(records,dep).get('state')!='done'), None)


def _mark_duplicate(records, r, now):
    """A later request must clear its own dependencies before referring to earlier work."""
    req = r['request']
    if _waiting_on(records,req):
        return False
    for j, other in sorted(records.items()):
        if j==req['id'] or other['state']=='duplicate' or not equivalent(r,other):
            continue
        # Simultaneously released requests follow the first id. On replay a
        # higher id may already own the work, but it must not be waiting on us.
        if j>req['id'] and other['state']=='queued' and (
                req['id'] in records or _waiting_on(records,other['request'])):
            continue
        r['duplicate_of'] = j
        event(r,'duplicate',now,original=j)
        return True
    return False


def admit(records, req, commit, raw, proof, revision, now):
    i = req['id']
    if i in records:
        old=records[i]
        require(old['commit']==commit and old['sha256']==digest(raw) and old['request']==req, "id reused")
        # A restart may see the completed dependency before the deferred receipt.
        if old['state']=='queued' and req['depends_on']:
            _mark_duplicate(records,old,now)
        return False
    r = dict(request=req, commit=commit, sha256=digest(raw), authority=proof, revision=revision,
             key=key(req, revision), attempt=0, history=[], completed=[], worker=None)
    if not _mark_duplicate(records,r,now):
        event(r,'queued',now)
    records[i] = r
    return True


def original(records, i):
    r = records.get(i, {})
    return records.get(r['duplicate_of'],{}) if r.get('state')=='duplicate' else r


def hold(records, i, active):
    r = records[i]
    p = r['request']
    if r['state'] not in ('queued','retry'):
        return r['state']
    dep = _waiting_on(records,p)
    if dep:
        return 'dependency:'+dep
    for item in active:
        if p['kind']=='render' and 'render' in item['kinds']:
            return 'renderer:'+item['id']
        if p['target'] in item['targets'] and any(
                _same_target_conflict(p['kind'],kind) for kind in item['kinds']):
            return 'production:'+item['id']
    for j, other in records.items():
        if j==i or other['state']=='duplicate':
            continue
        if other['state'] in ('claimed','running') and (
            conflicts(r,other) or p['kind']==other['request']['kind']=='render'
        ):
            return 'busy:'+j
    return None


def reuse(records, r):
    """Carry forward verified subsets, even if a prior job stopped halfway."""
    p = r['request']
    if p['kind']!='render':
        return
    a,b = p['frames']
    used = set(r['completed'])
    for j, other in sorted(records.items()):
        q = other['request']
        if (j==p['id'] or other['revision']!=r['revision'] or
                (q['kind'],q['target'],q['goal'])!=('render',p['target'],p['goal'])):
            continue
        keep = sorted(f for f in other['completed'] if a<=f<=b and f not in used)
        if keep:
            require(other.get('run') and other['run']==r.get('run',other['run']),
                    'incompatible frame configurations')
            r['run'] = other['run']
            r.setdefault('reused',[]).append(dict(id=j,frames=keep))
            used.update(keep)
    r['completed'] = sorted(used)


def candidates(records, active):
    return [i for i in sorted(records) if hold(records,i,active) is None]


def transition(records, i, action, now, *, active=(), reason=None, evidence=None, note=None):
    """Only A0 calls this after seeing the current remote state and the real work."""
    task_id(i)
    require(i in records, "unknown id")
    r = copy.deepcopy(records[i])
    old = r['state']
    if action=='claim':
        require(candidates(records,active)[:1]==[i], "not the next eligible id")
        require(r['attempt']<MAX_ATTEMPTS, "retry limit")
        reuse(records,r)
        r['attempt'] += 1
        r['worker'] = 'A0'
        event(r,'claimed',now)
    elif action=='start':
        require(old=='claimed' and r['worker']=='A0', "unconfirmed claim")
        pending = {**records,i:{**r,'state':'queued'}}
        require(hold(pending,i,active) is None, "new conflict after claim")
        event(r,'running',now)
    elif action in ('checkpoint','finish'):
        require(old=='running' and evidence and note, "missing running state or evidence")
        require(1<=len(note)<=280 and note.isprintable(), "invalid operator summary")
        new = set()
        if r['request']['kind']=='render':
            first,last = r['request']['frames']
            counted = [f for proof in evidence for f in proof.get('frames',[])]
            new = set(counted)
            require(len(counted)==len(new) and all(first<=f<=last for f in new),
                    "duplicate or out-of-range frames")
            require(new or action=='finish', "empty checkpoint")
            for proof in evidence:
                if proof.get('frames'):
                    require(proof.get('run') and proof['run']==r.get('run',proof['run']),
                            'render configuration changed')
                    r['run']=proof['run']
            require(set(r['completed']).isdisjoint(new), "repeat frame")
            r['completed']=sorted(new.union(r['completed']))
            if action=='finish':
                require(r['completed']==list(range(first,last+1)), "unverified frame interval")
        event(r,'done' if action=='finish' else 'running',now, summary=note, evidence=evidence)
    elif action=='fail':
        require(old in ('running','claimed') and reason in ERRORS, "invalid failure")
        state = 'blocked' if reason=='validation' or r['attempt']>=MAX_ATTEMPTS else 'retry'
        event(r,state,now, reason=reason)
    else:
        raise Refused("unknown transition")
    records[i] = r
    if action=='finish':
        # Dependencies always have smaller ids. Resolve a whole chain in one pass.
        for j, other in sorted(records.items()):
            if j>i and other['state']=='queued' and other['request']['depends_on']:
                _mark_duplicate(records,other,now)
    return r
