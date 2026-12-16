"""Prepare a script-only, network-independent screening copy from the two verified PDFs and actual clips."""
from pathlib import Path
import argparse
import hashlib
import json
import re
import shutil

import fitz
from PIL import Image,features

from deliver import book_files,digest,ROOT,json_bytes

SOURCE=ROOT/'web/screen'
CLIPS=ROOT/'showcase/films'
SHORT=[1,2,4,8,10,11,13,14,15,17,18]
TOTAL={'defense':18,'portfolio':14}
TITLES={'reel':'双景合辑','process':'制作拆解','joinery':'明间装配','skiff':'乌篷船装配',
        'axis':'万重宫阙','gallery':'风雪长廊','lantern':'檐下灯','tea':'隔水问茶','arch':'桨声过拱','stern':'东廊听雨'}
MAP={'defense':{1:'reel',3:'process',4:'joinery',5:'lantern',7:'gallery',9:'skiff',10:'tea',
      11:'arch',12:'stern',13:'reel',16:'process'},
     'portfolio':{1:'reel',3:'axis',4:'lantern',5:'joinery',7:'process',8:'stern',9:'skiff',
        10:'arch',12:'tea',14:'reel'}}


def read(path):
    return json.loads(path.read_bytes())


def media(trial):
    folders=dict(joinery=CLIPS/'studies/joinery',skiff=CLIPS/'studies/skiff',tea=CLIPS/'J90',gallery=CLIPS/'B')
    if trial:
        folders.update(reel=ROOT/'evidence/motion/edit/ending',process=ROOT/'evidence/motion/making/E05/trial')
    else:
        folders.update(axis=CLIPS/'A',lantern=CLIPS/'C',arch=CLIPS/'J134',stern=CLIPS/'J133',
                       reel=CLIPS/'reel',process=CLIPS/'making')
    items={}
    for key,source in folders.items():
        proof=read(source/'check.json')
        path=source/proof['video']
        frames=proof['count']
        expected={'reel':240 if trial else 1080,'process':576,'skiff':48,'joinery':48}.get(key,168)
        if (digest(path)['sha256']!=proof['sha256'] or frames!=expected or proof['fps']!=24 or
            proof['timestamps']!='exact' or path.suffix!='.mp4' or bool(proof.get('audio'))!=(key=='reel')):
            raise ValueError('Unexpected clip '+key)
        title='片尾试剪' if trial and key=='reel' else TITLES[key]
        items[key]=(path,dict(title=title,seconds=frames//24,sound=key=='reel',
                              file='../exhibition/films/'+key+'.mp4',sha256=proof['sha256']))
    return items


def expose(path,key,stage,trial):
    count=TOTAL[key]
    files=book_files(path,key,count,trial)
    pdf=files[key+'/'+key+'.pdf']
    notes=(path/(key+'-notes.md')).read_text()
    slides=read(path/(key+'-layout.json'))['slides']
    script=re.split(r'^## (\d\d)　([^\n]+)\n\n',notes,flags=re.M)[1:]
    if len(script)!=count*3 or len(slides)!=count:raise ValueError('Notes length')
    art=[]
    with fitz.open(pdf) as doc:
        if len(doc)!=count:raise ValueError('PDF length')
        for num,page in enumerate(doc,1):
            index,title,raw=script[(num-1)*3:num*3]
            speech=raw.strip().split('\n\n')[0].strip()
            if (int(index)!=num or title!=slides[num-1]['title'] or len(speech)<10 or '](' in speech or
                abs(page.rect.width/page.rect.height-16/9)>.0001):
                raise ValueError(('Page mismatch',num))
            # Exact 16:9 raster matrix compensates for LibreOffice rounding the width to 960.009 pt.
            matrix=fitz.Matrix(1920/page.rect.width,1080/page.rect.height)
            image=page.get_pixmap(matrix=matrix,alpha=False,colorspace=fitz.csRGB)
            if (image.width,image.height)!=(1920,1080):raise ValueError(image.irect)
            filename=key+'-'+index+'.webp'
            rendered=stage/'pages'/filename
            rgb=image.samples
            pix=Image.frombytes('RGB',(image.width,image.height),rgb)
            pix.save(rendered,format='WEBP',lossless=True,quality=80,method=1,exact=True)
            with Image.open(rendered) as back:
                if back.size!=(1920,1080) or back.convert('RGB').tobytes()!=rgb:
                    raise ValueError('Changed slide '+filename)
            art.append(dict(page=num,title=title,notes=speech,image='pages/'+filename,
                            rgb=hashlib.sha256(rgb).hexdigest()))
    return dict(pdf=digest(pdf)['sha256'],slides=art)


def files_under(folder):
    return {file.relative_to(folder).as_posix():digest(file) for file in sorted(folder.rglob('*')) if file.is_file()}


def assemble(out,defense,portfolio,trial):
    out.mkdir(parents=True,exist_ok=False)
    stage=out/'screen'
    (stage/'pages').mkdir(parents=True)
    picked=media(trial)
    for key,(path,_) in picked.items():
        dest=out/'exhibition/films'/(key+'.mp4')
        dest.parent.mkdir(exist_ok=True,parents=True)
        shutil.copyfile(path,dest)
    packages={key:expose(folder,key,stage,trial) for key,folder in [('defense',defense),('portfolio',portfolio)]}
    for key,book in packages.items():
        for slide in book['slides']:
            cue=MAP[key].get(slide['page'])
            if cue in picked:slide['movie']=cue
    data=dict(trial=trial,short=SHORT,books=packages,media={k:row for k,(_,row) in picked.items()})
    (stage/'book.js').write_text('const guanzhiBooks = '+json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
    refresh(out)


def refresh(out):
    stage=out/'screen'
    raw=(stage/'book.js').read_text()
    data=json.loads(raw.removeprefix('const guanzhiBooks = '))
    if not data['trial'] and (out/'screen.json').exists():raise FileExistsError('Start a new release build')
    controls={}
    catalogue=read(ROOT/'evidence/web/portable/package.json')
    for key,entry in catalogue['entries'].items():
        name=key.removeprefix('guanzhi/')
        if name not in ('index.js','viewer.css','manifest.json','THIRD_PARTY.md') and not name.startswith('assets/'):
            continue
        source=ROOT/'web/dist'/name
        if digest(source)!=entry:raise ValueError('Different viewer '+name)
        dest=out/'exhibition'/name
        dest.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(source,dest)
        controls[name]=entry
    for name in ('index.html','show.css','show.js'):
        shutil.copyfile(SOURCE/name,stage/name)
    shutil.copyfile(ROOT/'web/site/mark.svg',stage/'mark.svg')
    shutil.copyfile(ROOT/'scripts/screen_host.py',out/'serve.py')
    report=dict(trial=data['trial'],viewer=controls,host=digest(out/'serve.py'),webp=features.version('webp'),script=digest(Path(__file__).resolve())['sha256'],pymupdf=fitz.VersionBind,
                pdfs={k:book['pdf'] for k,book in data['books'].items()},frames=[1920,1080],short=SHORT,
                media={k:v['sha256'] for k,v in data['media'].items()},files=files_under(stage))
    (out/'screen.json').write_bytes(json_bytes(report))
    print(len(report['files']),'screen assets',sum(x['bytes'] for x in report['files'].values()),'bytes,',
          len(report['media']),'linked films')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out',type=Path,help='New bundle root including exhibition/films and screen')
    cli.add_argument('--study',nargs=2,type=Path,metavar=('DEFENSE','PORTFOLIO'),help='Two verified proof directories')
    cli.add_argument('--refresh',action='store_true',help='Update interface assets only in a pilot')
    opt=cli.parse_args()
    if opt.refresh:refresh(opt.out)
    elif opt.study:assemble(opt.out,*opt.study,True)
    else:assemble(opt.out,ROOT/'showcase/defense',ROOT/'showcase/portfolio',False)
