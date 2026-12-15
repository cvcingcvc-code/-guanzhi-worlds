"""Compare the two pairs of 1080p prints. Display matched, unscaled crops without changing the source."""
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


def compare(out,case):
    left,right,grade,points=shots[case]
    printed=[]
    checks=[]
    for name in (left,right):
        base=Path('showcase/stills/river')/name
        dest=base.with_name(name+'print')
        raw,=inspect(base)
        row,=inspect(dest)
        profile=json.loads((dest/'receipt.json').read_text())
        if profile['profile']!=grade or row['size']!=[1920,1080] or row['frame']!=84:
            raise ValueError('Unexpected still')
        if raw['samples']!=36 or raw['bounces']!=4:raise ValueError('Different print quality')
        checks.append({k:raw[k] for k in ('camera','lens','eye','rotation','shift','samples','bounces',
            'seed','frame','exposure','size')})
        with Image.open(dest/row['image']) as im:printed.append(im.convert('RGB'))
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
        files=[sha(Path('showcase/stills/river')/(i+'print')/row['image']) for i in (left,right)],
        output=sha(dest),note='Identical sensor coordinates, no resizing. RGB differences indicate change only.')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out',type=Path)
    out=cli.parse_args().out
    out.mkdir(exist_ok=False,parents=True)
    save(out/'check.json',{i:compare(out,i) for i in shots})
