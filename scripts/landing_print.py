"""Make matched, native-pixel comparisons for the physical-size Jiangnan print."""
from pathlib import Path
import argparse
import json
from PIL import Image
import numpy as np
from finish import print_color,PROFILES,digest
from exhibit_detail import load
from audit_frames import inspect
from present import save


def check_region():
    # The same border operation must reproduce already printed master pixels exactly.
    path=Path('showcase/exhibit/J132P')
    a,_,row,stamp=load(path,'J132P','R02',2)
    tests=[]
    with Image.open(path/row['image']) as raw:
        for r in [(2176,944,2592,1280),(880,596,1416,880),(0,0,140,175),(3666,1970,3840,2160)]:
            expected=np.asarray(a.crop(r))
            actual=print_color(np.asarray(raw.crop(r)),PROFILES['R02'],region=(*r[:2],*a.size))
            if not np.array_equal(expected,actual):raise ValueError('Cropped grade differs')
            tests.append(list(r))
    return dict(reference=stamp,equal_rects=tests)


def probes(sources,dest):
    rows=[]
    cols=[]
    common=None
    for src in sources:
        r,=inspect(src)
        setup=json.loads((src/'run.json').read_bytes())
        if r['camera']!='J-weir' or 'shutter' in r or r['frame']!=84 or r['engine']!='CYCLES':
            raise ValueError('Use the unblurred landing camera')
        keys=['eye','rotation','lens','shift','frame','size','exposure','view','look','mist','samples',
              'seed','bounces','denoise','engine','crop_xywh','film_size']
        now={k:r[k] for k in keys}
        if common is None:common=now
        if common!=now:raise ValueError('Different camera, rendering or border')
        u,v,w,h=r['crop_xywh']
        if setup['settings']['base']!='J132P' or [w,h]!=r['size']:raise ValueError(src)
        with Image.open(src/r['image']) as image:
            result=print_color(np.asarray(image),PROFILES['R02'],region=(u,v,*r['film_size']))
            cols.append(Image.fromarray(result))
        rows.append(dict(source=src.name,original=r['sha256'],setup=digest(src/'run.json')))
    dest.mkdir(parents=True,exist_ok=False)
    canvas=Image.new('RGB',((w+5)*len(cols)-5,h),'#192222')
    for i,col in enumerate(cols):canvas.paste(col,(i*(w+5),0))
    canvas.save(dest/'print.png')
    save(dest/'print.json',dict(common=common,matched=check_region(),columns=rows,
            grade='R02',sheet=digest(dest/'print.png')))
    print(w,h,len(cols),'native panels')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('dest',type=Path)
    cli.add_argument('sources',type=Path,nargs='+')
    probes(**vars(cli.parse_args()))
