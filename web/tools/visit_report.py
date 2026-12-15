"""Recompute the browser performance table from sequential canvas readbacks and resource timing records."""
import argparse
import hashlib
import json
import math
import statistics
from pathlib import Path

DIST=Path(__file__).resolve().parents[1]/'dist'
ORDER=['axis','gallery','lantern','tea','arch','stern','axis','stern']
NAMES=['万重宫阙','风雪长廊','檐下灯','隔水问茶','桨声过拱','东廊听雨','回访中轴','回访东廊']


def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def visit(path,profile,dist):
    report=json.loads(path.read_bytes())
    if dist:
        for key,name in [('bundle','index.js'),('assets','manifest.json'),('stylesheet','viewer.css')]:
            if report[key]!=digest(dist/name):raise ValueError('Different build '+name)
        manifest=json.loads((dist/'manifest.json').read_bytes())
    if (report['profile']!=profile or report['cameras']!=ORDER or report['count']<12 or
        report['final']['state']['phase']!='destroyed' or report['final']['children']!=0):
        raise ValueError('Missing route or disposal '+str(path))
    rows=[]
    for index,(label,item) in enumerate(zip(ORDER,report['visits'],strict=True)):
        state=item['state']
        if (state['shot']!=label or item['shot']!=label or state['phase']!='ready' or item['errors'] or
            not state['visible'] or not item['frame']['rgba'][3] or item['initial']!=(index==0)):
            raise ValueError('Invalid displayed state '+label)
        times=item['history']
        delays=[]
        for a,b in zip(times,times[1:]):
            if (b['t']<=a['t'] or b['frames']!=a['frames']+1 or b['time']<=a['time']
                    or not a['rgba'][3] or not b['rgba'][3]):raise ValueError('Skipped or blank frame')
            delays.append(b['t']-a['t'])
        if len(delays)!=report['count'] or times[0]['pose']==times[-1]['pose']:
            raise ValueError('Incomplete motion')
        first=item['frame']['t']-item['start']
        rate=1000*len(delays)/sum(delays)
        p95=sorted(delays)[math.ceil(len(delays)*.95)-1]
        if any(abs(row-item[key])>.00051 for row,key in ((rate,'fps'),(p95,'p95_ms'),(first,'firstPixel'))):
            raise ValueError('Time discrepancies '+label)
        assets=[r for r in item['resources'] if r['path'].startswith('/assets/')]
        poster='/assets/'+state['scene']+'/'+label+'.webp'
        if sum(r['path']==poster for r in assets)!=1:raise ValueError('Missing poster')
        model=[r for r in assets if r['path']!=poster]
        if sum(r['path'].endswith('.glb') for r in model)!=1:raise ValueError('Unexpected model count')
        if dist:
            for r in assets:
                if manifest[r['path'][8:]]['bytes']!=r['body']:raise ValueError('Network body differs '+r['path'])
        n=sum(r['body'] for r in model)
        body=sum(r['body'] for r in assets)
        transfer=sum(r['transfer'] for r in assets)
        total=sum(r['transfer'] for r in item['resources'])
        if (n!=state['bytes'] or body!=item['assetEncoded'] or transfer!=item['assetTransferred']
                or total!=item['transferred']):raise ValueError('Incorrect asset accounting '+label)
        rows.append(dict(shot=label,canvas=item['canvas'],level=state['level'],engine=state['engine'],
                         payload=n,with_poster=body,asset_transfer=transfer,total_transfer=total,
                         first_ms=first,fps=rate,p95_ms=p95))
    return rows


def measure(paths,profile,dist):
    runs=[visit(p,profile,dist) for p in paths]
    headers=[json.loads(p.read_bytes()) for p in paths]
    for meta in headers:
        if any(meta[k]!=headers[0][k] for k in ('profile','options','browser','cpu','quota','count',
                'engine','quality','bundle','assets','stylesheet')):raise ValueError('Different settings')
    if len({m['date'] for m in headers})!=len(paths):raise ValueError('Duplicate recordings')
    table=[]
    for label,group in zip(NAMES,zip(*runs),strict=True):
        line=dict(group[0])
        for key in group[0]:
            values=[s[key] for s in group]
            if key in ('first_ms','fps','p95_ms'):
                line[key]=round(statistics.median(values),3)
                line[key+'_range']=[round(min(values),3),round(max(values),3)]
            elif any(v!=values[0] for v in values):raise ValueError('Different '+key+' for '+label)
        print('|'+label+'|'+str(line['payload'])+'|'+str(line['asset_transfer'])+'|'+
              str(line['total_transfer'])+'|'+f"{line['first_ms']:.1f}|{line['fps']:.2f}|{line['p95_ms']:.1f}|")
        table.append(line)
    return dict(profile=profile,browser=headers[0]['browser'],engine=headers[0]['engine'],
                quality=headers[0]['quality'],options=headers[0]['options'],intervals=headers[0]['count'],
                recordings=[digest(p) for p in paths],checked_build=bool(dist),visits=table)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('profile',choices=['desktop','touch'])
    cli.add_argument('out',type=Path)
    cli.add_argument('recordings',nargs='+',type=Path)
    cli.add_argument('--historical',action='store_true',help='Analyse previous builds without comparing to current assets')
    a=cli.parse_args()
    data=measure(a.recordings,a.profile,None if a.historical else DIST)
    with a.out.open('x') as f:print(json.dumps(data,ensure_ascii=False,indent=2),file=f)
