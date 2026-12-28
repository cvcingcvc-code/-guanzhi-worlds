"""In-memory queue decisions. No relay, files, network or production records."""
from unittest import TestCase, main

if __package__:
    from . import protocol as p
else:
    import protocol as p


A,B,C,D = ('DH-%06d'%n for n in range(1,5))
NOW = '2026-12-28T00:00:00+00:00'
GOAL = dict(render='sequence', model='geometry', review='movement', verify='reopen')


def add(records, i, kind='render', *, deps=(), target='river', revision='v1'):
    req = dict(schema=1,id=i,base='a'*40,coordinator=p.OWNER,kind=kind,target=target,
               goal=GOAL[kind],frames=[1,3] if kind=='render' else None,depends_on=list(deps))
    raw = p.canonical(req)
    return p.admit(records,p.parse(raw,i,req['base']),'b'*40,raw,'push:123',revision,NOW)


def finish(records, i):
    for action in ('claim','start'):
        p.transition(records,i,action,NOW)
    proof = dict(path='fixture')
    if records[i]['request']['kind']=='render':
        proof.update(frames=[1,2,3],run='fixture')
    p.transition(records,i,'finish',NOW,evidence=[proof],note='fixture')


class Dependencies(TestCase):
    def test_same_work_waits_for_new_dependency(self):
        records = {}
        add(records,A)
        finish(records,A)
        add(records,B,'review')
        add(records,C,deps=[B])
        add(records,D,'verify',deps=[C])
        self.assertEqual(records[C]['key'],records[A]['key'])
        self.assertEqual(records[C]['state'],'queued')
        self.assertNotIn('duplicate_of',records[C])
        self.assertEqual(p.hold(records,C,[]),'dependency:'+B)
        self.assertEqual(p.hold(records,D,[]),'dependency:'+C)
        with self.assertRaises(p.Refused):
            p.transition(records,C,'claim',NOW)
        finish(records,B)
        self.assertEqual(p.candidates(records,[]),[D])
        receipt = records[C]['history'][-1]
        self.assertEqual((receipt['state'],receipt['original'],receipt['attempt']),
                         ('duplicate',A,0))
        self.assertEqual(p.original(records,C)['completed'],[1,2,3])

    def test_missing_or_blocked_dependency(self):
        records = {}
        add(records,A)
        finish(records,A)
        add(records,C,deps=[B])
        self.assertEqual(p.hold(records,C,[]),'dependency:'+B)
        add(records,B,'review')
        p.transition(records,B,'claim',NOW)
        p.transition(records,B,'fail',NOW,reason='validation')
        self.assertEqual(p.hold(records,C,[]),'dependency:'+B)
        self.assertEqual(p.candidates(records,[]),[])

    def test_chain_and_multiple_dependencies(self):
        records = {}
        add(records,A)
        add(records,B,'review')
        add(records,C,deps=[A,B])
        add(records,D,deps=[C])
        finish(records,A)
        self.assertEqual(p.hold(records,C,[]),'dependency:'+B)
        self.assertEqual(p.hold(records,D,[]),'dependency:'+C)
        finish(records,B)
        for i in (C,D):
            self.assertEqual(records[i]['duplicate_of'],A)
            self.assertEqual(p.original(records,i)['state'],'done')
        self.assertEqual(p.candidates(records,[]),[])

    def test_restore_after_partial_publication_is_idempotent(self):
        records = {}
        add(records,A)
        add(records,B,deps=[A])
        saved = p.canonical(records[B])
        finish(records,A)
        records[B] = p.decode(saved)
        for _ in range(2):
            self.assertFalse(add(records,B,deps=[A]))
        self.assertEqual([e['state'] for e in records[B]['history']],['queued','duplicate'])
        self.assertEqual(p.candidates(records,[]),[])

    def test_different_revision_remains_real_work(self):
        records = {}
        add(records,A)
        add(records,B,deps=[A],revision='v2')
        finish(records,A)
        self.assertEqual(p.candidates(records,[]),[B])
        self.assertEqual(p.transition(records,B,'claim',NOW)['completed'],[])

    def test_existing_owner_survives_out_of_order_replay(self):
        for completed in (False,True):
            records = {}
            add(records,B)
            if completed:
                finish(records,B)
            add(records,A)
            self.assertEqual(records[A]['duplicate_of'],B)
            self.assertEqual(p.candidates(records,[]),[] if completed else [B])

    def test_replay_never_aliases_a_dependency_to_its_waiter(self):
        records = {}
        add(records,B,deps=[A])
        add(records,A)
        self.assertEqual(p.candidates(records,[]),[A])
        finish(records,A)
        self.assertEqual(records[B]['duplicate_of'],A)
        self.assertEqual(p.candidates(records,[]),[])


class Production(TestCase):
    def test_active_work_matches_claims_in_both_directions(self):
        for active in GOAL:
            for incoming in GOAL:
                with self.subTest(active=active,incoming=incoming):
                    records = {}
                    add(records,A,active)
                    add(records,B,incoming,revision='v2')
                    busy = [dict(id='fixture',targets=['river'],kinds=[active])]
                    conflict = active==incoming or 'model' in (active,incoming)
                    self.assertEqual(p.hold(records,B,busy) is not None,conflict)
                    for action in ('claim','start'):
                        p.transition(records,A,action,NOW)
                        self.assertEqual(p.hold(records,B,[]) is not None,conflict)

    def test_global_renderer_and_unrelated_shots(self):
        records = {}
        add(records,A)
        add(records,B,'model')
        active = [dict(id='fixture',targets=['revel'],kinds=['render'])]
        self.assertEqual(p.hold(records,A,active),'renderer:fixture')
        self.assertEqual(p.candidates(records,active),[B])
        active[0]['kinds'] = ['review','model']
        self.assertEqual(p.candidates(records,active),[A,B])
        active[0]['targets'].append('river')
        self.assertEqual(p.candidates(records,active),[])

    def test_new_conflict_between_claim_and_start(self):
        records = {}
        add(records,A,'model')
        p.transition(records,A,'claim',NOW)
        active = [dict(id='fixture',targets=['river'],kinds=['render'])]
        with self.assertRaises(p.Refused):
            p.transition(records,A,'start',NOW,active=active)
        self.assertEqual(records[A]['state'],'claimed')
        self.assertEqual(p.transition(records,A,'start',NOW)['state'],'running')


if __name__=='__main__':
    main()
