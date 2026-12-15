"""Compare pairs of 1080p images. Display matched, unscaled crops without changing the source."""
from pathlib import Path
import json,argparse
from PIL import Image
import numpy as np
from audit_frames import inspect
from present import sha,save

shots={
    'K06':('J56','J91','R02',[(493,0),(1074,158),(968,471)]),
    'K07':('J82','J92','R04',[(414,0),(718,87),(723,422)]),
}


wardrobe={
    'M01':('J91','J133','R02',[(930,461),(441,6),(1504,357)]),
    'M02':('J92','J134','R04',[(706,464),(639,131),(1018,596)]),
}
shore={
    'M03':('J117P','J132P','R02',[(984,443),(984,631),(1276,850)]),
    'M04':('J112P','J132H','R02',[(615,0),(987,0),(1099,689)]),
}
eaves={'M05':('J132H','J139P','R02',[(10,0),(122,305),(134,457)])}
paint={'P01':('P','P2',None,[(371,49),(818,395),(357,766)]),
       'P02':('P','P2',None,[(768,165),(1261,489),(1401,809)])}
groups={'air':shots,'shoulder':wardrobe,'landing':shore,'paint':paint,'eaves':eaves}


def compare(out,case,series='air'):
    left,right,grade,points=groups[series][case]
    printed=[]
    checks=[]
    files=[]
    snow=series=='paint'
    for name in (left,right):
        base=Path('showcase/stills')/('snow' if snow else 'river')/name
        raw,=inspect(base)
        dest=base if snow else base.with_name(name+'print')
        if snow:
            row=raw
            if row['camera']!='C-plaque':raise ValueError('Unexpected camera')
        else:
            row,=inspect(dest)
            profile=json.loads((dest/'receipt.json').read_text())
            if profile['profile']!=grade:raise ValueError('Different profile')
        if row['size']!=[1920,1080] or row['frame']!=(1 if snow else 84):
            raise ValueError('Unexpected still')
        files.append(sha(dest/row['image']))
        if raw['samples']!=36 or raw['bounces']!=4:raise ValueError('Different print quality')
        checks.append({k:raw[k] for k in ('camera','lens','eye','rotation','shift','samples','bounces',
            'seed','frame','exposure','size')})
        with Image.open(dest/row['image']) as im:printed.append(im.convert('RGB'))
        if series in ('paint','eaves'):
            checks[-1].update({k:raw[k] for k in ('engine','view','look','denoise','mist')})
    if checks[0]!=checks[1]:raise ValueError('Different cameras or sampling')
    w,h=384,188
    graph=Image.new('RGB',(w*2+8,len(points)*(h+8)-8),(21,39,41))
    panels=[]
    for i,(x,y) in enumerate(points):
        region=(x,y,x+w,y+h)
        patches=[im.crop(region) for im in printed]
        for j,pane in enumerate(patches):graph.paste(pane,(j*(w+8),i*(h+8)))
        absdiff=np.abs(np.asarray(patches[1],dtype='int16')-np.asarray(patches[0]))
        panels.append(dict(box=list(region),mean_abs_rgb=float(absdiff.mean()),max_channel=int(absdiff.max())))
    dest=out/(case+'.png')
    with dest.open('xb') as f:graph.save(f,'PNG')
    return dict(versions=[left,right],profile=grade,region=panels,params=checks[0],
        files=files,
        output=sha(dest),note='Identical sensor coordinates, no resizing. RGB differences indicate change only.')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out',type=Path)
    cli.add_argument('--series',choices=groups,default='air')
    args=cli.parse_args()
    out=args.out
    out.mkdir(exist_ok=False,parents=True)
    save(out/'check.json',{i:compare(out,i,args.series) for i in groups[args.series]})
