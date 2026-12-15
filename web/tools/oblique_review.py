"""Inspect the two limiting east gallery views next to same-pose Cycles crops. Never retouch the comparison."""
import argparse,hashlib,json,sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'scripts'))
from audit_frames import inspect
from finish import print_color,PROFILES

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()

def reference(side):
    screen=np.zeros((684,1216,3),dtype=np.uint8)
    mask=np.zeros((684,1216),dtype=bool)
    meta=[]
    for prefix in ('J133-','J133-upper-'):
        folder=Path('evidence/web/light')/(prefix+side)
        row,=inspect(folder)
        settings=json.loads((folder/'run.json').read_text())
        x,y,w,h=row['crop_xywh']
        if (row['film_size']!=[1216,684] or row['frame']!=84 or settings['hidden'] or
            row['camera']!='J-stern' or mask[y:y+h,x:x+w].any()):raise ValueError(folder)
        signature={k:row[k] for k in ['eye','rotation','lens','exposure','seed','samples','bounces']}
        if meta and signature!=meta[0]['camera']:raise ValueError('Crops do not share a camera')
        screen[y:y+h,x:x+w]=np.array(Image.open(folder/row['image']).convert('RGB'))
        mask[y:y+h,x:x+w]=True
        meta.append(dict(camera=signature,pose=settings['pose'],sha256=row['sha256'],rect=row['crop_xywh']))
    if not mask[:,960:].all() or mask[:,:960].any():raise ValueError('Source gap')
    return print_color(screen,PROFILES['R02'])[:,960:],meta

def review(out,studies):
    out.mkdir(exist_ok=False,parents=True)
    result=dict(profile='R02',order=['reference',studies[0].name,studies[-1].name],
                note='Unscaled crops in display RGB. The browser has procedural rain. The reference omits particles, blur and DOF.',sides={})
    for side in ('left','right'):
        ref,meta=reference(side)
        board=Image.new('RGB',(776,684),(241,236,224))
        board.paste(Image.fromarray(ref),(0,0))
        common=None
        trials={}
        for d in studies:
            proof=json.loads((d/'relight.json').read_text())
            shot=proof['passes']['candidate'][side]
            if common is not None and common!=shot['settings']:raise ValueError('Changed test pose')
            common=shot['settings']
            if ([common['pose'][k] for k in 'xyz']!=meta[0]['pose'] or common['time']!=0 or
                (common['width'],common['height'])!=(1216,684) or proof['shot']!='stern'):
                raise ValueError('Different view')
            path=d/shot['file']
            if sha(path)!=shot['sha256']:raise ValueError(path)
            im=Image.open(path).convert('RGB').crop((960,0,1216,684))
            if d==studies[0]:board.paste(im,(260,0))
            if d==studies[-1]:board.paste(im,(520,0))
            err=np.abs(np.asarray(im,dtype=np.int16)-ref)
            record=dict(sha256=shot['sha256'],bundle=proof['variant'],glb=proof['routes']['stern.glb']['candidate'])
            for title,tile in [('upper',err[:304]),('lower',err[304:]),('both',err)]:
                record[title]=dict(rgb_mae=round(float(tile.mean()),4),p95=round(float(np.percentile(tile,95)),2))
            trials[d.name]=record
            print(side,d.name,*[record[k]['rgb_mae'] for k in ('upper','lower','both')])
        dest=out/(side+'.png')
        board.save(dest)
        result['sides'][side]=dict(file=dest.name,sha256=sha(dest),inputs=meta,settings=common,trials=trials)
    with (out/'check.json').open('x') as f:print(json.dumps(result,indent=2),file=f)

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out',type=Path)
    cli.add_argument('studies',type=Path,nargs='+')
    args=cli.parse_args()
    if len(args.studies)<2:cli.error('Pass at least two real studies')
    review(**vars(args))
