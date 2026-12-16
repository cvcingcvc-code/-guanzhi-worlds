"""Read the two full UHD landing masters, verify identical photography and extract a 1:1 inspection sheet."""
import argparse
from pathlib import Path
from PIL import Image
from exhibit_detail import load
from present import sha,save

NAMES=('J132P','J149P')
# Coordinates from the top left, both sides at native pixel size.
CROPS=(('听雨桥',880,596,536,284),('舟子',2124,932,536,352),
       ('两手与舷侧',2100,1191,536,326),('橹尖',2660,1720,536,308))


def review(dest,root=Path('showcase/exhibit')):
    pair=[load(root/k,k,'R02',2) for k in NAMES]
    (a,s1,x,d1),(b,s2,y,d2)=pair
    ignore={'seconds','cpu_seconds','rss_mib','bytes','sha256'}
    settings={k:v for k,v in x.items() if k not in ignore}
    if (settings!={k:v for k,v in y.items() if k not in ignore} or
        any(s1[k]!=s2[k] for k in ['blender','build','mode','post','motion_blur']) or
        (x['camera'],x['frame'],x['size'],x['samples'],x['bounces'])!=('J-weir',84,[3840,2160],36,4)):
        raise ValueError('Different photography')
    if d1==d2 or s1['input_sha256']==s2['input_sha256']:raise ValueError('Expected a different printed master')
    board=Image.new('RGB',(1078,sum(c[-1]+6 for c in CROPS)-6),'#152423')
    pos=0
    for label,u,v,w,h in CROPS:
        if w!=536 or u+w>a.width or v+h>a.height:raise ValueError(label)
        rect=(u,v,u+w,v+h)
        for j,im in enumerate([a,b]):
            board.paste(im.crop(rect),(j*(w+6),pos))
            if board.crop((j*(w+6),pos,j*(w+6)+w,pos+h)).tobytes()!=im.crop(rect).tobytes():
                raise ValueError('Resampled '+label)
        pos+=h+6
    dest.mkdir(parents=True,exist_ok=False)
    board.save(dest/'detail.png')
    save(dest/'detail.json',dict(model=s2['input_sha256'],original_model=s1['input_sha256'],profile='R02',
         matched=settings,reference2160=d1,still2160=d2,columns=NAMES,rows_xywh=CROPS,
         rendering=[dict(raw=r['sha256'],seconds=r['seconds'],rss=r['rss_mib']) for r in [x,y]],
         sheet=sha(dest/'detail.png')))
    print(*NAMES,board.size,sha(dest/'detail.png'))


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('dest',type=Path)
    cli.add_argument('--root',type=Path,default=Path('showcase/exhibit'),help='Directory with J132P, J149P and their print siblings')
    review(**vars(cli.parse_args()))
