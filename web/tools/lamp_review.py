"""Verify neighbouring lights are unchanged. Check full images, offsets and hashes."""
import argparse,hashlib,json
from pathlib import Path
import numpy as np
from PIL import Image


def read(folder,side):
    receipt=folder/'relight.json'
    record=json.loads(receipt.read_text())
    row=record['passes']['candidate'][side]
    pic=folder/row['file']
    if record['shot']!='stern' or hashlib.sha256(pic.read_bytes()).hexdigest()!=row['sha256']:raise ValueError(pic)
    return row,np.asarray(Image.open(pic).convert('RGB'),dtype=np.int16)


def compare(baseline,candidate):
    results={}
    for view,x,y in (('left',1013,262),('mid',1021,270),('right',1082,258)):
        data,a=read(baseline,view)
        other,b=read(candidate,view)
        if data['settings']!=other['settings'] or a.shape!=b.shape:raise ValueError('Different camera')
        delta=np.abs(a-b).max(axis=-1)
        s=b.shape[1]/1216
        box=[int(t*s) for t in [x-20,y-21,x+20,y+21]]
        u,v,r,t=box
        mask=np.zeros_like(delta,dtype=bool)
        if view!='mid':mask[v:t,u:r]=True
        inside=(delta>=15)&mask
        if view!='mid' and not inside.any():raise ValueError('Missing distant paper')
        outside=int(np.count_nonzero(delta[~mask]))
        if outside:raise ValueError(('Changed pixels outside lamp',view,outside))
        values=b[inside]
        results[view]=dict(source=data['sha256'],result=other['sha256'],settings=data['settings'],
                           bounds=box if view!='mid' else None,changed_elsewhere=outside,
                           changed=int(np.count_nonzero(delta)),change_ge_15=int(inside.sum()),
                           mean_updated_rgb=values.mean(axis=0).round(3).tolist() if len(values) else None)
    return results


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('prior',type=Path)
    parser.add_argument('current',type=Path)
    parser.add_argument('receipt',type=Path)
    args=parser.parse_args()
    proof=compare(args.prior,args.current)
    with args.receipt.open('x') as fp:print(json.dumps(proof,indent=2),file=fp)
    print('Verified',args.prior,args.current,[v['changed'] for v in proof.values()])
