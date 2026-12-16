"""Turn one checked Cycles plate into standard and light sRGB WebP textures. Preserve originals and receipts."""
import argparse,json,hashlib,sys,io
from pathlib import Path
from PIL import Image,features,__version__
import numpy as np

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'scripts'))
from audit_frames import inspect
from finish import PROFILES,print_color
from restore import catalog

def hash_bytes(s):return hashlib.sha256(s).hexdigest()

def bake(name,folder,out,quality,profile):
    image,=inspect(folder)
    meta=json.loads((folder/'run.json').read_text())
    record,=catalog()[name]
    if (meta['input_sha256']!=record['sha256'] or image['frame']!=84 or image['size'][0]*9!=image['size'][1]*16
        or max(abs(s) for s in image['shift'])>.000001):raise ValueError('Source does not match')
    graded=meta.get('finishing',{}).get('version')
    if profile and graded:raise ValueError('Only grade an original')
    if quality=='back' and meta.get('mode')!='behind':raise ValueError('Need the clean plate')
    if quality=='sky' and (meta.get('mode')!='sky' or meta.get('hidden')!=['*']):raise ValueError('Expected the sky only')
    if quality not in ('back','sky') and meta.get('scale',1.)!=1.:raise ValueError('Need original lens')
    source=folder/image['image']
    parameters={'poster':[(1600,91)],'front':[(1792,94),(1024,87)],'back':[(1088,90),(688,82)],'sky':[(416,95)]}[quality]
    out.mkdir(parents=True,exist_ok=True)
    entries={}
    with Image.open(source) as img:
        rgb=img.convert('RGB')
    if profile:rgb=Image.fromarray(print_color(np.asarray(rgb),PROFILES[profile]))
    for i,(width,q) in enumerate(parameters):
        w=min(width,rgb.width)
        ready=rgb if w==rgb.width else rgb.resize((w,w*9//16),Image.Resampling.LANCZOS)
        key=quality+('-light' if i else '')
        dest=out/(key+'.webp')
        buf=io.BytesIO()
        ready.save(buf,format='WEBP',method=5,quality=q,exact=True)
        encoded=buf.getvalue()
        with Image.open(io.BytesIO(encoded)) as check:
            if check.mode!='RGB' or check.size!=ready.size:raise ValueError('Changed texture size or format')
            error=np.abs(np.asarray(check,dtype=np.int16)-np.asarray(ready))
        row=dict(size=list(ready.size),q=q,bytes=len(encoded),sha256=hash_bytes(encoded),
                 mean_absolute_error=round(float(error.mean()),4),p99=int(np.percentile(error,99)))
        print(dest,row)
        with dest.open('xb') as f:f.write(encoded)
        entries[key]=row
    receipt=dict(project=name,asset=record['sha256'],frame=84,camera=image['camera'],eye=image['eye'],
                 rotation=image['rotation'],focal_mm=image['lens'],input_image=image['sha256'],
                 scale=meta.get('scale',1.),omitted=meta.get('hidden',[]),source=str(folder),version=graded or profile,
                 grade=PROFILES.get(profile),pillow=__version__,libwebp=features.version('webp'),files=entries)
    with (out/(quality+'.json')).open('x') as f: print(json.dumps(receipt,indent=2),file=f)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('name')
    parser.add_argument('folder',type=Path)
    parser.add_argument('out',type=Path)
    parser.add_argument('quality',choices=['poster','front','back','sky'])
    parser.add_argument('--profile',choices=[key for key in PROFILES if 'curves' in PROFILES[key]])
    bake(**vars(parser.parse_args()))
