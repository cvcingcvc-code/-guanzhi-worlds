"""Test the handoff between decoded study video, original transparent renders and the WebP on the page."""
from pathlib import Path
import argparse,json
from PIL import Image, ImageColor
import numpy as np

from assemble_study import PAPER,flatten
from present import sha,decode,probe,save

ROOT=Path(__file__).resolve().parents[1]
PROJECTS={'skiff':('Skiff','skiff','skiff'),'joinery':('Mingjian','mingjian','bay')}


def over(im,base):
    with Image.open(im) as src:
        src=src.convert('RGBA')
    return Image.alpha_composite(Image.new('RGBA',src.size,base),src).convert('RGB')


def close(a,b):
    diff=np.abs(a.astype('int16')-b.astype('int16'))
    return dict(mean=round(float(diff.mean()),4),p95=int(np.percentile(diff,95)),
                peak=int(diff.max()))


def check(key,src,out):
    asset,folder,prefix=PROJECTS[key]
    movie=ROOT/'showcase/films/studies'/key
    still=ROOT/'showcase/breakdown'/folder
    plate=ROOT/'web/plates'/(key+'.webp')
    receipt=json.loads((movie/'check.json').read_text())
    first=json.loads((movie/'run.json').read_text())
    thumb=json.loads((ROOT/'evidence/web/plates.json').read_text())['files'][plate.name]
    if (sha(plate)!=thumb['sha256'] or sha(still/'run.json')!=first['receipt'] or
            receipt['project']!=json.loads((still/'run.json').read_text())['sha256'] or
            receipt['background']!=PAPER):raise ValueError('Plate source mismatch')
    path=movie/receipt['video']
    meta=probe(path,48)
    if meta['sha256']!=receipt['sha256']:raise ValueError('Movie digest mismatch')
    size=tuple(meta['stream'][v] for v in ['width','height'])
    log={r['frame']:r for r in map(json.loads,(movie/'frames.jsonl').read_text().splitlines())}
    grid=Image.new('RGB',(4*268,round(268*size[1]/size[0])),PAPER)
    stats=[]
    holds=[None,None]
    def display(image,col):
        grid.paste(image.resize((268,grid.height),Image.Resampling.LANCZOS),(col*268,0))
    def fit(im):return np.asarray(im.resize(size,Image.Resampling.LANCZOS))
    for index,view in enumerate(decode(path,size,48),1):
        if index in [1,42]:holds[index>1]=view
        if index in (1,7,24,42,48):
            raw=log[receipt['frames'][index-1]['source']]
            file=src/raw['image']
            if sha(file)!=raw['sha256']:raise ValueError('Missing input')
            measured=dict(frame=index,source=raw['frame'],decode_error=close(view,np.asarray(flatten(file))),
                          paper_rgb=view[12,12,:].tolist())
            if index==24:
                display(over(file,'#1a2323'),0)
                display(flatten(file),1)
            if index in [1,48]:
                end=still/(prefix+'-%02d.png'%index)
                measured['compared_to_print']=close(view,fit(flatten(end)))
            if index in [7,48]:
                measured['hold']=close(view,holds[index>7])
            if index==48:
                page=over(plate,PAPER)
                measured['compared_to_webp']=close(view,fit(page))
                display(Image.fromarray(view),2)
                display(page,3)
            stats.append(measured)
    out.mkdir(exist_ok=False,parents=True)
    grid.save(out/'handoff.png')
    report=dict(asset=asset,movie_sha256=meta['sha256'],print_sha256=sha(end),webp_sha256=sha(plate),
                size=size,background=PAPER,grid=['24 dark','24 light','48 H264','48 poster'],
                error='All RGB components at video size. Different samples and anti-aliasing expected.',measurements=stats)
    save(out/'handoff.json',report)
    print(asset,stats[-1])


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('key',choices=PROJECTS)
    parser.add_argument('src',type=Path)
    parser.add_argument('out',type=Path)
    check(**vars(parser.parse_args()))
