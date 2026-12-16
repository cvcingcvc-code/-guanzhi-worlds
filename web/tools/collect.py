"""Match GLB cameras and lighting assets against the archived original before shipping them."""
import argparse,json,hashlib
from pathlib import Path
import numpy as np

NAMES={'S85':'snow/axis','S55':'snow/gallery','S82':'snow/lantern',
       'J56':'river/stern','J70':'river/arch','J80':'river/tea',
       'J91':'river/stern','J92':'river/arch',
       'J133':'river/stern','J134':'river/arch',
       'J82':'river/arch','J83':'river/tea'}


def digest(src):return hashlib.sha256(src.read_bytes()).hexdigest()
def read(file):return json.loads(file.read_text())

def link(source,path):
    if not source.is_file() or source.is_symlink() or path.is_symlink():raise ValueError(source)
    data=source.read_bytes()
    if path.exists():
        if path.read_bytes()!=data:raise ValueError(f'Different output at {path}. Preserve it and use a new target.')
    else:
        path.parent.mkdir(parents=True,exist_ok=True)
        with path.open('xb') as f:f.write(data)

def record(src,dest,entry):
    if src.stat().st_size!=entry['bytes'] or digest(src)!=entry['sha256']:raise ValueError('Changed source '+str(src))
    link(src,dest)

def collect(name,geometry,maps,assets,evidence,detail=None,sky=None):
    target=assets/NAMES[name]
    archive=evidence/name
    snapshot=read(Path('docs/snapshots')/(name+'.json'))
    camera=None
    for quality in ['fine','light']:
        stem=target.name+('-light' if quality=='light' else '')
        report=geometry/(quality+'.json')
        info=read(report)
        if info['source']!=snapshot['sha256'] or info['quality']!=quality or info['project']!=name:
            raise ValueError('Source or quality mismatch')
        if camera and info['camera']!=camera:raise ValueError('Two camera poses for one shot')
        camera=info['camera']
        if camera['frame']!=84 or info['encoding']['expanded']['numErrors']:raise ValueError('Invalid GLB')
        record(geometry/(quality+'.glb'),target.with_name(stem+'.glb'),info)
        link(report,archive/report.name)
    if (geometry/'sightlines.json').is_file():link(geometry/'sightlines.json',archive/'sightlines.json')
    eye=None
    if not maps:return
    layers=[('poster',maps,'poster'),('front',maps,'front'),('back',maps,'back')]
    if detail:layers.append(('back',detail,'detail'))
    if sky:layers.append(('sky',sky,'sky'))
    for kind,folder,slot in layers:
        report=folder/(kind+'.json')
        info=read(report)
        if info['asset']!=snapshot['sha256'] or info['project']!=name or info['frame']!=84:
            raise ValueError('Incorrect texture '+str(report))
        expected=np.array(info['eye'])[[0,2,1]]*[1.,1.,-1.]
        if (camera['name']!=info['camera'] or abs(camera['mm']*info['scale']-info['focal_mm'])>.0001
            or np.linalg.norm(expected-np.array(camera['matrix'])[:3,3])>.00001):
            raise ValueError('Mismatched projector')
        if eye and eye!=info['rotation']:raise ValueError('Changed viewing direction')
        eye=info['rotation']
        link(report,archive/(slot+'.json'))
        required={kind} if kind in ('poster','sky') else {kind,kind+'-light'}
        if set(info['files'])!=required:raise ValueError('Missing texture quality')
        for key,row in info['files'].items():
            published=key.replace(kind,slot,1)
            filename=target.name+('' if published=='poster' else '-'+published)+'.webp'
            record(folder/(key+'.webp'),target.with_name(filename),row)
    print('Verified',name,target)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('name',choices=NAMES)
    parser.add_argument('geometry',type=Path)
    parser.add_argument('maps',nargs='?',type=Path)
    parser.add_argument('--detail',type=Path,help='Additional behind-layer folder for the restored meshes')
    parser.add_argument('--sky',type=Path,help='Camera rays with foreground and terrain hidden')
    parser.add_argument('--assets',type=Path,default=Path('web/assets'))
    parser.add_argument('--evidence',type=Path,default=Path('evidence/web/geometry'))
    collect(**vars(parser.parse_args()))
