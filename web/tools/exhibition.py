"""Derive portfolio WebPs only from verified originals. Do not modify the source folder."""
from pathlib import Path
import sys,json,hashlib,io,argparse
from PIL import Image,features,__version__

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'scripts'))
from audit_frames import inspect

PLATES={
    'bend':('stills/river/J139Pprint','J-porcelain.png',1600),
    'landing':('stills/river/J132Pprint','J-weir.png',1600),
    'crown':('stills/snow/D','D-sky.png',1600),
    'walking':('stills/snow/E','C.png',1600),
    'sign':('stills/snow/P2','C-plaque.png',1600),
    'court-old':('breakdown/snow/old','A-rise-study.png',1280),
    'court-model':('breakdown/snow/model','A-rise.png',1280),
    'canal-old':('breakdown/river/J00-clay','J-stern-study.png',1280),
    'canal-model':('breakdown/river/J56-clay','J-stern-study.png',1280),
    'joinery':('breakdown/mingjian','bay-48.png',806),
    'skiff':('breakdown/skiff','skiff-48.png',924),
    'snow-surface':('breakdown/swatch-snow','Enamel.png',1120),
    'river-surface':('breakdown/swatch-river','Enamel.png',1120)
}


def publish(path,data):
    if path.exists():
        if path.read_bytes()!=data:raise ValueError('Different data at '+str(path))
    else:
        path.parent.mkdir(parents=True,exist_ok=True)
        with path.open('xb') as f:f.write(data)


def stage(destination):
    out=destination/'web/plates'
    files={}
    rows={}
    for key,(src,stem,width) in PLATES.items():
        folder=ROOT/'showcase'/src
        row,=[r for r in inspect(folder) if r['image']==stem]
        path=folder/stem
        rows[key]=row
        with Image.open(path) as image:
            w=min(width,image.width)
            size=(w,round(w*image.height/image.width))
            alpha=image.mode=='RGBA'
            rgb=image.convert('RGBA' if alpha else 'RGB')
            if size!=image.size:rgb=rgb.resize(size,Image.Resampling.LANCZOS)
            buf=io.BytesIO()
            rgb.save(buf,'WEBP',quality=91,method=5,exact=True)
        data=buf.getvalue()
        with Image.open(io.BytesIO(data)) as image:
            if image.size!=size or ('A' in image.mode)!=alpha:raise ValueError(key)
        name=key+'.webp'
        publish(out/name,data)
        files[name]=dict(size=size,alpha=alpha,bytes=len(data),sha256=hashlib.sha256(data).hexdigest(),
                         source=str(path.relative_to(ROOT)),png=row['sha256'])
    checks=[]
    for prefix,plate in [('court','snow/Aprint'),('canal','river/J133print')]:
        finished,=inspect(ROOT/'showcase/stills'/plate)
        for kind in ('old','model'):
            key=prefix+'-'+kind
            ref=rows[key]
            for param in ('eye','rotation','lens','shift'):
                if ref[param]!=finished[param]:raise ValueError((prefix,kind,param))
            checks.append(dict(key=key,final=finished['sha256'],source=ref['sha256'],**{
                tag:ref[tag] for tag in ('eye','rotation','lens','shift')}))
    result=dict(pillow=__version__,libwebp=features.version('webp'),quality=91,method=5,alignment=checks,files=files)
    publish(destination/'evidence/web/plates.json',(json.dumps(result,indent=2)+'\n').encode())


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--destination',type=Path,default=ROOT)
    stage(**vars(cli.parse_args()))
