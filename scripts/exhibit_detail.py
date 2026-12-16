"""Compare two Cycles stills at matched physical size. Never generate a print master by resizing."""
import argparse
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageStat
from present import save,sha
from verify_print import audit

# Coordinates on the original 1920×1080 frame, from top left.
PLATES = {
    'S85': ('snow/A','T05',[('雁行',484,44),('正檐',804,314),('御阶',824,476),('宫门',816,870)]),
    'J132P': ('river/J132P','R02',[('桥额',429,285),('蓝布',1335,180),('蓑衣',1048,477),('橹尖',1339,882)])}
DIM = (256,152)


def read(path):
    return json.loads(path.read_bytes())


def load(folder,name,profile,scale):
    grade=folder.with_name(folder.name+'print')
    check=read(grade/'receipt.json')
    original=read(folder/'frames.jsonl')
    printed=read(grade/'frames.jsonl')
    setup=read(folder/'run.json')
    snapshot=read(Path('docs/snapshots')/(name+'.json'))
    if (check!=audit(folder,grade) or setup['input_sha256']!=snapshot['sha256'] or
            check['profile']!=profile or original['size']!=[1920*scale,1080*scale] or
            setup['motion_blur'] or setup['mode']!='beauty'):
        raise ValueError('Wrong camera master or print')
    with Image.open(grade/printed['image']) as im:
        if list(im.size)!=original['size'] or im.mode!='RGB':
            raise ValueError('Invalid image')
        return im.copy(),setup,original,printed['sha256']


def review(name,folder):
    source,grade,windows=PLATES[name]
    a,h1,x,d1=load(Path('showcase/stills')/source,name,grade,1)
    b,h2,y,d2=load(Path('showcase/exhibit')/name,name,grade,2)
    keys=['input_sha256','scene','blender','build','mode','post','motion_blur']
    if any(h1[k]!=h2[k] for k in keys):raise ValueError('Different project or processing')
    ignore={'size','seconds','cpu_seconds','rss_mib','bytes','sha256'}
    shared={k:v for k,v in x.items() if k not in ignore}
    if shared!={k:v for k,v in y.items() if k not in ignore}:
        raise ValueError('Different camera settings')
    folder.mkdir(parents=True,exist_ok=False)
    w,h=DIM
    sample=Image.new('RGB',(4*w+6,len(windows)*(2*h+6)-6),'#172022')
    low=a.resize(b.size,Image.Resampling.LANCZOS)
    small=b.resize(a.size,Image.Resampling.LANCZOS)
    cuts=[]
    for i,(label,u,v) in enumerate(windows):
        rect=(u,v,u+w,v+h)
        crop=tuple(c*2 for c in rect)
        for j,original in enumerate((low,b)):
            sample.paste(original.crop(crop),(j*(2*w+6),i*(2*h+6)))
        cuts.append(dict(label=label,rect1080=rect,rect2160=crop))
    sample.save(folder/'detail.png')
    error=ImageChops.difference(a,small)
    output=dict(model=h1['input_sha256'],matched=shared,profile=grade,still1080=d1,still2160=d2,
                rendering=[dict(size=r['size'],raw=r['sha256'],seconds=r['seconds'],rss=r['rss_mib']) for r in (x,y)],
                rows=cuts,sheet=sha(folder/'detail.png'),mean_absolute_rgb_at_1080=ImageStat.Stat(error).mean,
                method='Left is the 1080p print doubled with Lanczos for comparison only. Right is native 2160p, no filtering. '
                       'Mean absolute difference compares 1080p to the new render reduced using Lanczos. Includes noise and sampling.')
    save(folder/'detail.json',output)
    print(name,output['mean_absolute_rgb_at_1080'])


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('name',choices=list(PLATES))
    cli.add_argument('folder',type=Path)
    review(**vars(cli.parse_args()))
