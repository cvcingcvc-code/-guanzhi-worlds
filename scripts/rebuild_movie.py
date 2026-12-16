"""Compare a full movie from Cycles frames against a relocated, Git-only re-edit."""
import argparse
from pathlib import Path
import json
from hashlib import sha256

import cv2
from PIL import Image
from bt709 import Reader,DECODER

ENTER={
    'making':[(68,575,163),(168,897,277),(242,618,176),(359,620,260),(456,874,226),(530,898,169)],
    'reel':[(100,475,116),(83+168,876,364),(93+336,336,131),(126+504,888,189),
            (103+672,507,286),(154+840,521,272)]}
SOURCE={'making':['PNG','H.264 plus PNG plates'],'reel':['graded camera PNGs','individually verified H.264 cuts']}


def digest(path):
    with path.open('rb') as fp:return sha256(fp.read()).hexdigest()


def read(folder,name):
    return json.loads((folder/(name+'.json')).read_bytes())


def verify(folder,edition,n):
    proof=read(folder,'check')
    plan=read(folder,'plan')
    movie=folder/proof['video']
    if (proof['count']!=n or proof['timestamps']!='exact' or proof['fps']!=24 or
        proof['sha256']!=digest(movie) or proof['comparison']!=digest(folder/'comparison.json')
        or proof.get('source_plan',proof.get('plan'))!=digest(folder/'plan.json') or
        plan['source']!=edition or plan.get('trial') or plan.get('ungraded')):
        raise ValueError('Unverified or trial edition '+str(folder))
    source=plan.pop('source')
    if 'mux' in plan:plan['mux'][-1]='{final}'
    return movie,proof,source,plan


def compare(kind,master,rebuild,out):
    cv2.setNumThreads(1)
    n=576 if kind=='making' else 1080
    edit=SOURCE[kind]
    a,pa,_,base=verify(master,edit[0],n)
    b,pb,_,new=verify(rebuild,edit[1],n)
    if base!=new:raise ValueError('Edit plan changed')
    if kind=='reel' and pa['score']!=pb['score']:raise ValueError('Sound timelines differ')
    left,right=Reader(a,n),Reader(b,n)
    sheet=Image.new('RGB',(3*2*196,2*136),'#142021')
    entries=[]
    try:
        for i in range(n):
            ok,ref=left.read()
            ready,test=right.read()
            if not ok or not ready or test.shape!=ref.shape or ref.shape!=(720,1280,3):
                raise ValueError(('Decode failed',i))
            delta=cv2.absdiff(ref,test)
            value=sum(cv2.mean(delta)[:3])/3
            entries.append(round(value,6))
            for j,(sample,x,y) in enumerate(ENTER[kind]):
                if sample!=i:continue
                for k,pix in enumerate((ref,test)):
                    patch=Image.fromarray(pix[y:y+132,x:x+192,::-1])
                    sheet.paste(patch,((2*(j%3)+k)*196+2,j//3*136+2))
    finally:
        left.release()
        right.release()
    out.mkdir(exist_ok=False,parents=True)
    png=out/'matched.png'
    sheet.save(png)
    report=dict(kind=kind,n=n,order=edit,movies=[pa['sha256'],pb['sha256']],fps=24,decoder=DECODER,
                difference='Full decoded RGB, mean absolute channel error in 8-bit code values for each frame, zero-based indices',
                file=digest(png),registration='192 by 132, pairs left to right. Source frame index and position from top left.',
                crops=ENTER[kind],plan='Equal except input kind and output path',
                max_frame=entries.index(max(entries)),max_mean=max(entries),average=sum(entries)/len(entries),per_frame=entries)
    (out/'review.json').write_text(json.dumps(report,indent=2)+'\n')
    for key in ('check','plan'):
        (out/(key+'.json')).write_bytes((rebuild/(key+'.json')).read_bytes())
    (out/'comparison.json').write_bytes((rebuild/'comparison.json').read_bytes())
    for key in ('max_frame','max_mean','average'):print(key,report[key])


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('kind',choices=list(ENTER))
    for name in ('master','rebuild','out'):cli.add_argument(name,type=Path)
    compare(**vars(cli.parse_args()))
