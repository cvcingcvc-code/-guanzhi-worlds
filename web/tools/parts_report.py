"""Check the interactive assembly readbacks against the published file inventory."""
from pathlib import Path
from statistics import median
from hashlib import sha256
from math import isclose,ceil
import argparse
import json


def report(src,package):
    inventory=json.loads(package.read_bytes())['entries']
    data=json.loads(src.read_bytes())
    assert data['labels']==['desk','pocket'] and data['repeat']==3 and data['mode']=='auto'
    for file,entry in data['files'].items():
        assert inventory['parts/'+file]==entry
    runs=data['runs']
    assert [(r['pass'],r['size']) for r in runs]==[(i,key) for i in [1,2,3] for key in data['labels']]
    result={}
    for size,key in zip(data['labels'],['bay','boat'],strict=True):
        group=[r for r in runs if r['size']==size]
        sums=[]
        for r in group:
            assert r['engine']=='cpu' and r['driver']=='WebAssembly' and r['key']==key and not r['error']
            asset=[row['path'] for row in r['requested'] if row['path'].endswith('.glb')]
            assert asset==['/assets/'+key+'.glb']
            for f in r['requested']:
                assert not f['cross'] and f['size']==inventory['parts'+f['path']]['bytes']
            assert r['payload']==sum(f['size'] for f in r['requested'])
            stats=dict(first_ms=r['first'])
            for action,axis in [('orbit','yaw'),('move','frame')]:
                take=r[action]
                samples=take['out']
                assert len(samples)==len({v[axis] for v in samples})==24
                delays=[v['ms'] for v in samples]
                assert all(t>0 for t in delays) and all(v['key']==key for v in samples)
                assert isclose(take['fps'],len(delays)*1000/sum(delays))
                assert take['p95']==sorted(delays)[ceil(.95*len(delays))-1]
                stats[action+'_fps']=take['fps']
                stats[action+'_p95_ms']=take['p95']
            sums.append(stats)
        assert len({r['payload'] for r in group})==1
        assert len({(r['width'],r['height']) for r in group})==1
        entry=result[size]=dict(study=key,viewport=[r['width'],r['height']],body_bytes=r['payload'])
        for field in sums[0]:
            values=[s[field] for s in sums]
            entry[field]=dict(median=round(median(values),3),span=[round(x,3) for x in (min(values),max(values))])
        print(size,key,entry['body_bytes'],[entry[k]['median'] for k in sums[0]])
    return dict(browser=data['browser'],sample_count=24,passes=3,package=sha256(package.read_bytes()).hexdigest(),
                observations=sha256(src.read_bytes()).hexdigest(),scenarios=result)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('src',type=Path)
    p.add_argument('package',type=Path)
    p.add_argument('out',type=Path)
    args=p.parse_args()
    stats=report(args.src,args.package)
    with args.out.open('x') as file:print(json.dumps(stats,indent=2),file=file)
