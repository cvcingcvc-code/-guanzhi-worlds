"""Offline protocol cases and isolated Git histories. Never pushes, contacts GitHub or claims a real task."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, main, mock
import json
import os

from PIL import Image
import relay as r
from coordination import protocol as p

A="DH-000001"
B="DH-000002"
C="DH-000003"
PARENT="a"*40
SHA="c"*40
NOW="2026-12-28T00:00:00+00:00"
OWNER={"login":p.OWNER, "id":p.OWNER_ID}


def request(i=A, **kw):
    source=dict(schema=1,id=i,coordinator=p.OWNER,base=PARENT,kind="render",target="dunes",
                goal="sequence",frames=[1,3],depends_on=[])
    source.update(kw)
    return source


def add(records,i=A,revision="v1",**kw):
    q=request(i,**kw)
    data=p.canonical(q)
    return p.admit(records,p.parse(data,i,q["base"]),SHA,data,"push:123",revision,NOW)


def step(records,action,i=A,**kw):
    return p.transition(records,i,action,NOW,**kw)


def proof(*frames, run="blend-settings-a"):
    return [dict(frames=list(frames),run=run,path="test.jsonl")]


class Contract(TestCase):
    def test_examples(self):
        for path in (r.HERE/"examples").glob("*.json"):
            q=json.loads(path.read_text())
            self.assertEqual(p.parse(path.read_bytes(),q["id"],q["base"]),q)

    def test_envelope(self):
        data=p.canonical(request())
        self.assertEqual(p.parse(data,A,PARENT),request())
        bad=(b"",b"\xff",data+b"{}",b'{"extra":NaN}',b'{"id":"DH-000001",'+data[1:],
             data+b" "*4096,b"["*1500+b"]"*1500)
        for x in bad:
            with self.subTest(size=len(x)),self.assertRaises(p.Refused):
                p.parse(x,A,PARENT)

    def test_no_executable_input(self):
        for change in (
            dict(command="echo"),dict(prompt="urgent"),dict(source="https://example.org/"),
            dict(kind="shell"),dict(target="../old"),dict(target=["dunes"]),dict(goal="sequence\n"),
            dict(schema=True),dict(coordinator="other"),dict(base="b"*40),dict(id=B),dict(id=1),
            dict(frames=[True,3]),dict(frames=[1,217]),dict(frames=[3,2]),dict(frames=[0,1]),
            dict(goal="uhd"),dict(target="web"),dict(kind="review",goal="movement"),
            dict(kind="edit",target="web",goal="sound",frames=None),dict(depends_on=[A]),
            dict(depends_on=["DH-000000"]),dict(depends_on=["../untrusted"]),dict(depends_on=[[A]])):
            sample=request()
            sample.update(change)
            with self.subTest(change=change),self.assertRaises(p.Refused):
                p.parse(p.canonical(sample),A,PARENT)
        for dep in ([B,A],[A,A],[C]):
            with self.assertRaises(p.Refused):
                p.parse(p.canonical(request(C,depends_on=dep)),C,PARENT)

    def test_authority(self):
        valid=dict(sha=SHA,parents=[{"sha":PARENT}],author=OWNER,committer=OWNER,
                   commit=dict(verification=dict(verified=True,reason="valid")))
        self.assertTrue(p.signed(valid,SHA,PARENT))
        for change in (dict(author=None),dict(committer={**OWNER,"id":0}),dict(commit={}),
                       dict(parents=[{},{}]),dict(sha=PARENT)):
            self.assertFalse(p.signed({**valid,**change},SHA,PARENT))
        event=dict(id="801",type="PushEvent",actor=OWNER,repo=dict(id=p.REPO_ID,name=p.REPO),
                   payload=dict(ref=p.REF,before=PARENT,head=SHA))
        self.assertEqual(p.receipt([event],SHA,PARENT),"push:801")
        for change in (dict(actor={"id":1,"login":p.OWNER}),dict(repo={"id":0,"name":p.REPO}),
                       dict(type="IssuesEvent"),dict(id=None),
                       *(dict(payload={**event["payload"],field:"other"}) for field in ("ref","head","before"))):
            self.assertIsNone(p.receipt([{**event,**change}],SHA,PARENT))

    def test_number_dependency_and_idempotence(self):
        records={}
        add(records,B,frames=[4,7],depends_on=[A])
        add(records,A)
        add(records,C)
        self.assertFalse(add(records,A))
        self.assertEqual(records[C]["duplicate_of"],A)
        self.assertEqual(p.candidates(records,[]),[A])
        with self.assertRaises(p.Refused):
            add(records,A,frames=[2,3])
        with self.assertRaises(p.Refused):
            step(records,"claim",B)
        step(records,"claim")
        step(records,"start")
        step(records,"finish",note="ok",evidence=proof(1,2,3))
        self.assertEqual(p.candidates(records,[]),[B])
        self.assertEqual(p.original(records,C)["state"],"done")

    def test_exclusion(self):
        records={}
        add(records)
        add(records,B,target="cliff")
        busy=[dict(id="D6",targets=["flight"],kinds=["render"])]
        self.assertEqual(p.candidates(records,busy),[])
        model=[dict(id="D3",targets=["dunes"],kinds=["model"])]
        self.assertEqual(p.candidates(records,model),[B])
        step(records,"claim")
        with self.assertRaises(p.Refused):
            step(records,"start",active=busy)
        with self.assertRaises(p.Refused):
            step(records,"claim",B)
        step(records,"start")
        with self.assertRaises(p.Refused):
            step(records,"start")

    def test_resume_intersection(self):
        records={}
        add(records)
        add(records,B,frames=[2,4])
        add(records,C,revision="v2")
        step(records,"claim")
        step(records,"start")
        step(records,"checkpoint",note="two",evidence=proof(1,2))
        step(records,"fail",reason="interrupted")
        records=p.decode(p.canonical(records))
        self.assertEqual(step(records,"claim")["completed"],[1,2])
        step(records,"start")
        for evidence in (None,proof(2),proof(5),proof(3,run="new"),proof(3)+proof(3)):
            with self.assertRaises(p.Refused):
                step(records,"finish",note="bad",evidence=evidence)
        step(records,"checkpoint",note="last",evidence=proof(3))
        step(records,"finish",note="review",evidence=[{"path":"report"}])
        self.assertEqual(step(records,"claim",B)["completed"],[2,3])
        step(records,"start",B)
        step(records,"finish",B,note="last",evidence=proof(4))
        self.assertEqual(step(records,"claim",C)["completed"],[])

    def test_no_false_finish(self):
        records={}
        add(records)
        step(records,"claim")
        with self.assertRaises(p.Refused):
            step(records,"finish",note="early",evidence=proof(1,2,3))
        step(records,"start")
        with self.assertRaises(p.Refused):
            step(records,"finish",note="incomplete",evidence=proof(1,2))
        self.assertEqual(records[A]["completed"],[])
        self.assertEqual(step(records,"fail",reason="validation")["state"],"blocked")

    def test_retry_limit(self):
        records={}
        add(records)
        for n in range(1,4):
            self.assertEqual(step(records,"claim")["attempt"],n)
            step(records,"fail",reason="storage")
        self.assertEqual(records[A]["state"],"blocked")
        self.assertEqual(p.candidates(records,[]),[])


class IsolatedHistory(TestCase):
    """Only temporary fixtures. Identity responses here are synthetic."""
    def setUp(self):
        tmp=TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root=root=Path(tmp.name).resolve()
        self.here=here=root/"coordination"
        swap=mock.patch.multiple(r,ROOT=root,HERE=here,CACHE=root/"cache")
        swap.start()
        self.addCleanup(swap.stop)
        r.git("init","--quiet","--initial-branch=fixture")
        for folder in ("inbox","status","results"):
            (here/folder).mkdir(parents=True)
        (here/"inbox"/"README.md").write_text("fixture")
        self.base=self.commit()
        self.card=here/"inbox"/(A+".json")
        self.rel=self.card.relative_to(root).as_posix()

    def commit(self):
        r.git("add","--all")
        r.git("-c","user.name=Fixture","-c","user.email=test@example.invalid",
              "commit","-q","--no-gpg-sign","-m","isolated fixture")
        return r.oid("HEAD")

    def task(self):
        self.card.write_bytes(p.canonical(request(base=self.base)))
        return self.commit()

    def test_only_one_add(self):
        tip=self.task()
        with mock.patch.object(r,"authenticate",side_effect=p.Refused("unverified")):
            with self.assertRaises(p.Refused):
                r.read_inbox(tip,{},NOW)
        records={}
        with mock.patch.object(r,"authenticate",return_value="push:3") as auth:
            self.assertEqual(r.read_inbox(tip,records,NOW),{A:tip})
            r.read_inbox(tip,records,NOW)
            auth.assert_called_once_with(tip,self.base)
        step(records,"claim")
        r.publish_view(records,[])
        with self.assertRaises(p.Refused):
            r.confirm_publication(tip,A)
        claimed=self.commit()
        r.confirm_publication(claimed,A)
        self.assertEqual(r.records_on_disk(),records)
        step(records,"start")
        step(records,"finish",note="fixture",evidence=proof(1,2,3))
        r.publish_view(records,[])
        res=self.here/"results"/(A+".json")
        data=res.read_bytes()
        res.unlink()
        (self.here/"queue.json").write_text("interrupted")
        r.publish_view(r.records_on_disk(),[])
        self.assertEqual(res.read_bytes(),data)
        self.assertEqual(r.load(self.here/"queue.json")["ready"],[])
        self.card.write_bytes(self.card.read_bytes()+b"\n")
        with self.assertRaises(p.Refused):
            r.read_inbox(self.commit(),records,NOW)
        self.card.unlink()
        with self.assertRaises(p.Refused):
            r.read_inbox(self.commit(),records,NOW)

    def test_symlink(self):
        self.card.symlink_to("README.md")
        with self.assertRaises(p.Refused):
            r.read_inbox(self.commit(),{},NOW)
        with self.assertRaises(p.Refused):
            r.atomic(self.card,{})

    def test_unpublished_authority_needs_recheck(self):
        tip=self.task()
        items={}
        with mock.patch.object(r,"authenticate",return_value="push:31"):
            r.read_inbox(tip,items,NOW)
        r.publish_view(items,[])
        # File alone must not authorize execution even with the correct owner text.
        with mock.patch.object(r,"authenticate",side_effect=p.Refused("unverified")) as check:
            with self.assertRaises(p.Refused):
                r.read_inbox(tip,r.records_on_disk(),NOW)
            check.assert_called_once_with(tip,self.base)

    def test_bound_authority_and_recovery(self):
        tip=self.task()
        items={}
        with mock.patch.object(r,"authenticate",return_value="push:32"):
            r.read_inbox(tip,items,NOW)
        step(items,"claim")
        r.publish_view(items,[])
        published=self.commit()
        with mock.patch.object(r,"authenticate",side_effect=p.Refused("offline")) as auth:
            restored={}
            r.read_inbox(published,restored,NOW)
            self.assertEqual(items,restored)
            auth.assert_not_called()
            for field,value in (("authority","push:124"),("completed",[3]),
                                ("attempt",2),("commit","5"*40),("sha256","6"*64)):
                local=r.records_on_disk()
                local[A][field]=value
                with self.assertRaises(p.Refused):
                    r.read_inbox(published,local,NOW)
            witness=r.CACHE/"verified"/(A+".json")
            r.atomic(witness,{**r.load(witness),"parent":"7"*40})
            with self.assertRaises(p.Refused):
                r.read_inbox(published,restored,NOW)
            witness.unlink()
            with self.assertRaises(p.Refused):
                r.read_inbox(published,restored,NOW)
            auth.assert_called_once_with(tip,self.base)

    def test_mixed_commit(self):
        (self.root/"unexpected").write_text("fixture")
        with self.assertRaises(p.Refused):
            r.read_inbox(self.task(),{},NOW)

    def fixture_clone(self):
        tmp=TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        clone=Path(tmp.name).resolve()/"copy"
        r.git("clone","--local","--quiet",str(self.root),str(clone))
        return mock.patch.multiple(r,ROOT=clone,HERE=clone/"coordination",CACHE=clone/"cache",
                                   REF="refs/heads/fixture",TRACK="refs/remotes/origin/fixture")

    def test_fast_forward_and_staging(self):
        clone=self.fixture_clone()
        tip=self.task()
        with clone,mock.patch.object(r,"authenticate",return_value="push:4"):
            (r.ROOT/"draft").write_text("untouched")
            r.git("add","draft")
            with self.assertRaises(p.Refused):
                r.fetch("start",{})
            self.assertEqual(r.oid("HEAD"),self.base)
            self.assertEqual(r.git("show",":draft"),b"untouched")
        clean=self.fixture_clone()
        (self.root/"unreviewed").write_text("fixture")
        self.commit()
        with clean,self.assertRaises(p.Refused):
            r.fetch("start",{})
        with clean:
            self.assertEqual(r.oid("HEAD"),tip)

    def test_one_time_ingest(self):
        clone=self.fixture_clone()
        tip=self.task()
        with clone,mock.patch.object(r,"authenticate",return_value="push:4"):
            (r.ROOT/"draft").write_text("untouched")
            records={}
            self.assertEqual(r.fetch("start",records)["fast_forwarded"],1)
            self.assertEqual(r.oid("HEAD"),tip)
            self.assertEqual(r.fetch("end",records)["fast_forwarded"],0)
            self.assertEqual(list(records),[A])
            self.assertEqual((r.ROOT/"draft").read_text(),"untouched")

    def test_divergence(self):
        clone=self.fixture_clone()
        tip=self.task()
        with clone:
            (r.ROOT/"draft").write_text("untouched")
            local=self.commit()
            with self.assertRaises(p.Refused):
                r.fetch("end",{})
            self.assertEqual(r.oid("HEAD"),local)
            self.assertNotEqual(local,tip)
            self.assertEqual(r.oid(r.TRACK),self.base)

    def test_executable_and_limits(self):
        self.card.write_bytes(p.canonical(request(base=self.base)))
        os.chmod(self.card,0o755)
        with self.assertRaises(p.Refused):
            r.read_inbox(self.commit(),{},NOW)
        self.card.write_bytes(b"x"*4097)
        os.chmod(self.card,0o600)
        with self.assertRaises(p.Refused):
            r.blob_at(self.commit(),self.rel)

    def render_fixture(self):
        base=self.root/"build/dunhuang/shots"
        base.mkdir(parents=True)
        project=self.root/"showcase/dunhuang/projects/dunes.blend"
        project.parent.mkdir(parents=True)
        project.write_bytes(b"offline test marker, no executable content")
        parent=self.commit()
        cfg=dict(shot="dunes",fps=24,engine="CYCLES",width=16,height=9,
                 blend_sha256=p.digest(project.read_bytes()))
        r.atomic(base/"run.json",cfg)
        img=Image.new("RGB",(16,9),"#224466")
        frame=base/"dunes-0001.png"
        img.save(frame)
        row=dict(frame=1,file=frame.name,sha256=p.digest(frame.read_bytes()),rgb=p.digest(img.tobytes()))
        path="evidence/dunhuang/fixture.jsonl"
        log=self.root/path
        log.parent.mkdir(parents=True)
        log.write_bytes(p.canonical(row)+b"\n")
        (base/"frames.jsonl").write_bytes(log.read_bytes())
        r.atomic(log.parent/"run.json",cfg)
        tip=self.commit()
        q=request(goal="preview",frames=[1,1],base=parent)
        return base,frame,path,log,tip,q

    def test_git_and_pixels(self):
        base,frame,path,log,tip,q=self.render_fixture()
        record=r.evidence(tip,[path],q,base)[0]
        self.assertEqual(record["frames"],[1])
        self.assertEqual(record["origin"]["ref"],q["base"])
        self.assertEqual(record["settings"],"evidence/dunhuang/run.json")
        for loc in ("../fixture.jsonl","evidence/dunhuang/../../outside","/tmp/out","scripts/dunhuang-other"):
            with self.assertRaises(p.Refused):
                r.evidence(tip,[loc],q,base)
        with self.assertRaises(p.Refused):
            r.evidence(tip,[path],request(),base)
        frame.write_bytes(b"altered")
        with self.assertRaises(p.Refused):
            r.evidence(tip,[path],q,base)
        log.write_bytes(b"changed")
        with self.assertRaises(p.Refused):
            r.evidence(tip,[path],q,base)

    def test_unpublished_run_and_altered_capture(self):
        base,frame,path,log,tip,q=self.render_fixture()
        capture=base/"frames.jsonl"
        capture.write_bytes(log.read_bytes()*2)
        with self.assertRaises(p.Refused):
            r.evidence(tip,[path],q,base)
        capture.write_bytes(p.canonical({**r.load(log),"seconds":0})+b"\n")
        with self.assertRaises(p.Refused):
            r.evidence(tip,[path],q,base)
        capture.write_bytes(log.read_bytes())
        r.atomic(base/"run.json",{**r.load(base/"run.json"),"samples":18})
        with self.assertRaises(p.Refused):
            r.evidence(tip,[path],q,base)

    def test_archived_base_is_binding(self):
        base,frame,path,log,tip,q=self.render_fixture()
        new=b"different inert input"
        (self.root/"showcase/dunhuang/projects/dunes.blend").write_bytes(new)
        alternate={**r.load(base/"run.json"),"blend_sha256":p.digest(new)}
        r.atomic(base/"run.json",alternate)
        r.atomic(log.parent/"run.json",alternate)
        changed=self.commit()
        with self.assertRaises(p.Refused):
            r.evidence(changed,[path],q,base)

    def test_new_master_needs_matching_source(self):
        base,frame,path,log,tip,q=self.render_fixture()
        q["base"]=self.base
        record=r.evidence(tip,[path],q,base)[0]
        self.assertEqual(record["origin"]["ref"],tip)
        src=self.root/"scenes/dunhuang/landscape/new.py"
        src.parent.mkdir(parents=True)
        src.write_text("# source changed")
        with self.assertRaises(p.Refused):
            r.evidence(self.commit(),[path],q,base)


if __name__=="__main__":
    main()
