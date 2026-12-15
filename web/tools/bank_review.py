"""Audit a 13-pose browser sweep and preserve the exact source pixels in a lossless atlas."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image
import numpy as np


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def audit(src,dest):
    m=json.loads((src/'bank.json').read_text())
    if (m['xywh']!=[353,121,168,154] or m['canvas']!=[704,396] or
            m['config']['shot']!='stern' or not m.get('rewind')):
        raise ValueError('Expected the light east-gallery sweep')
    w,h=m['xywh'][2:]
    chart=Image.new('RGBA',(w*13,h*2))
    proof={'window_xywh':[436,213,16,18],'neighbour_xywh':[454,213,16,18],
           'space':'Pillow L, display bytes, no image resizing',
           'layout':'Columns are 13 left-to-right poses. Upper row original. Lower row trial.',
           'measure':'A very dark pixel is below 107/255 in the marked area of distant fog. '
                     'This diagnostic includes small changes in edge coverage. It is not an image grade.'}
    for row,label in enumerate(('old','trial')):
        frames=m['passes'][label]
        if len(frames)!=13:raise ValueError('Sweep is incomplete')
        values=[]
        for i,f in enumerate(frames):
            par=f['parameters']
            if (par!=m['passes']['old'][i]['parameters'] or par['time']!=0 or
                par['pose']!={'x':.70+.025*i,'y':-.81,'z':-.86}):
                raise ValueError('Changed camera, clock or quality')
            path=src/f['file']
            if digest(path)!=f['hash']:raise ValueError('Corrupt PNG')
            with Image.open(path) as frame:
                if frame.size!=(w,h):raise ValueError('Not a native-size fragment')
                chart.paste(frame.convert('RGBA'),(w*i,row*h))
                y=np.array(frame.convert('L'),dtype='int16')
            box=y[92:110,83:99]
            reference=y[92:110,101:117]
            values.append(dict(index=i,dark_px=int((box<107).sum()),
                darkest=int(box.min()),adjacent_min=int(reference.min()),median=float(np.median(box)),
                adjacent_median=float(np.median(reference)),avg_gap=float(np.mean(np.abs(box-reference)))))
        proof[label]=dict(entries=values,dark_px=sum(v['dark_px'] for v in values),
            poses_with_dark=sum(v['dark_px']>0 for v in values),
            peak_gap=max(v['adjacent_median']-v['darkest'] for v in values),
            mean_adjacent_gap=round(float(np.mean([v['avg_gap'] for v in values])),4))
        print(label,{k:v for k,v in proof[label].items() if k!='entries'})
    dest.mkdir(parents=True,exist_ok=False)
    chart.save(dest/'bank.png')
    (dest/'bank.json').write_bytes((src/'bank.json').read_bytes())
    proof['capture']=digest(dest/'bank.json')
    proof['atlas']=digest(dest/'bank.png')
    (dest/'edge.json').write_text(json.dumps(proof,indent=2)+'\n')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('src',type=Path)
    cli.add_argument('dest',type=Path)
    audit(**vars(cli.parse_args()))
