"""Compare fixed browser viewpoints in linear pixel coordinates. Retain unscaled crops."""
import argparse
from pathlib import Path
import hashlib
import json
import numpy as np
from PIL import Image


def compose(src,region,dest,against=None):
    record=json.loads((src/'relight.json').read_text())
    prior=None
    if against:
        # Both trials share the same original viewer. Require byte-identical
        # baseline images before attributing a change to geometry or shading.
        prior=json.loads((against/'relight.json').read_text())
        for key in ('browser','shot','platform','quality','width','bundle','glb'):
            if prior[key]!=record[key]:raise ValueError('Original differs at '+key)
        for label,entry in prior['passes']['old'].items():
            if entry['sha256']!=record['passes']['old'][label]['sha256']:
                raise ValueError('Unmatched original image at '+label)
    values=[]
    board=None
    x,y,w,h=region
    for n,side in enumerate(('left','mid','right')):
        imgs=[]
        for index,kind in enumerate(('old','candidate')):
            if prior and index==0:
                m=prior['passes']['candidate'][side]
                path=against/m['file']
            else:
                m=record['passes'][kind][side]
                path=src/m['file']
            if hashlib.sha256(path.read_bytes()).hexdigest()!=m['sha256']:raise ValueError(path)
            if m['settings']!=record['passes']['old'][side]['settings']:raise ValueError('Unmatched pose')
            im=Image.open(path).convert('RGB')
            if (x<0 or y<0 or w<1 or h<1 or x+w>im.width or y+h>im.height):raise ValueError(region)
            if board is None:board=Image.new('RGB',(w*3+8,h*2+4),(249,244,235))
            imgs.append(np.array(im,dtype=np.int16))
            board.paste(im.crop((x,y,x+w,y+h)),((w+4)*n,(h+4)*index))
        diff=np.abs(imgs[0]-imgs[1])
        crop=diff[y:y+h,x:x+w]
        values.append(dict(side=side,screen_rgb_mae=float(np.mean(diff)),crop_rgb_mae=float(np.mean(crop)),
            crop_pixels=int(w*h),rgb_max_difference_gte_20=int(np.sum(np.max(crop,axis=2)>=20))))
    dest.mkdir(exist_ok=False,parents=True)
    board.save(dest/'crops.png')
    (dest/'relight.json').write_bytes((src/'relight.json').read_bytes())
    proof=dict(region=region,comparisons=values,columns='left mid right',rows='old candidate',
               screen='RGB8 display bytes',sha256=hashlib.sha256((dest/'crops.png').read_bytes()).hexdigest())
    if prior:
        ref=(against/'relight.json').read_bytes()
        proof.update(rows='previous candidate, current candidate',reference=hashlib.sha256(ref).hexdigest())
        (dest/'reference.json').write_bytes(ref)
    (dest/'compare.json').write_text(json.dumps(proof,indent=2)+'\n')
    for v in values:print(v['side'],round(v['screen_rgb_mae'],3),round(v['crop_rgb_mae'],3))


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('src',type=Path)
    cli.add_argument('dest',type=Path)
    cli.add_argument('--against',type=Path,help='Check original and compare the two candidate rows')
    cli.add_argument('region',type=int,nargs=4,metavar=('X','Y','WIDTH','HEIGHT'))
    compose(**vars(cli.parse_args()))
