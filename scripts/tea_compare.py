"""Validate comparable tea pictures and assemble unscaled contact prints without changing colour."""
import argparse,json,hashlib
from pathlib import Path
from PIL import Image
import numpy as np

BASE=Path(__file__).resolve().parents[1]/'evidence'/'jiangnan'


def plates(folder):
    meta=json.loads((folder/'run.json').read_text())
    rows={}
    for line in (folder/'frames.jsonl').read_text().splitlines():
        r=json.loads(line)
        file=folder/r['image']
        if (r['frame'] in rows or file.stat().st_size!=r['bytes'] or
            hashlib.sha256(file.read_bytes()).hexdigest()!=r['sha256']):
            raise ValueError(file)
        rows[r['frame']]=r
    return meta,rows


def pixels(src):
    with Image.open(src) as im:return im.convert('RGB')


def panel(out,sources,times,common,include,mode):
    opened=[plates(BASE/name) for name in sources]
    before,first=opened[0]
    width,height=first[times[0]]['size']
    printout=Image.new('RGB',((width+2)*len(sources)-2,(height+2)*len(times)-2),(28,26,24))
    result=[]
    for ix,(name,(meta,rows)) in enumerate(zip(sources,opened)):
        if any(before[k]!=meta[k] for k in common):raise ValueError(('setup',name))
        for iy,f in enumerate(times):
            row=rows[f]
            if any(first[f][k]!=row[k] for k in include):raise ValueError(('frame',name,f))
            picture=pixels(BASE/name/row['image'])
            if picture.size!=(width,height):raise ValueError('Different image size')
            printout.paste(picture,(ix*(width+2),iy*(height+2)))
            result.append(dict(frame=f,source=name,file=row['image'],sha256=row['sha256'],metres=row['focus']))
    dest=out/(mode+'.png')
    printout.save(dest)
    return dict(setup=common,per_frame=include,pictures=result,panel=hashlib.sha256(dest.read_bytes()).hexdigest())


def compare(out):
    out.mkdir(exist_ok=False,parents=True)
    cam=['frame','size','camera','lens','rotation','eye','fstop']
    visual=['seed','samples','bounces','exposure','view']
    identity=['build','blender']
    vapour=panel(out,[f'J{n}/vapour' for n in range(86,90)],[17,48,84],identity+visual+['full_size','motion_blur'],
        cam+['cup','crop_xywh','focus'],'vapour')
    focus=panel(out,['J89','J90-focus'],[96,116,143],identity,
        cam+visual+['mist','shift','look','engine','device','denoise'],'focus')
    a,b=[np.asarray(pixels(BASE/id/'J-after-0001.png'),dtype=np.int16) for id in ['J86','J87']]
    err=np.abs(a-b)
    anchor=dict(frame=1,compared=['J86','J87'],mean=float(err.mean()),peak=int(err.max()),
        nonzero_pixel_count=int((err.max(axis=2)>0).sum()))
    print(anchor)
    with (out/'reading.json').open('x') as fp:print(json.dumps(dict(vapour=vapour,focus=focus,equality=anchor),indent=2),file=fp)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('out',type=Path)
    compare(**vars(parser.parse_args()))
