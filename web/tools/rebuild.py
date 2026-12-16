"""Re-extract the six GLB pairs, bake the archived Cycles plates and compare actual bytes with the web release."""
import argparse
import json
import subprocess
from pathlib import Path
from collect import NAMES,collect,digest,link
from texture import bake

# print, clean front if different, broad background, optional object layer, sky, grade of raw plates
SHOTS={
    'S82':('snow/C',None,'S82rail','S82stone',None,None),
    'J134':('river/J134print','J134front','J134quay','J134','J134sky','R04'),
    'J133':('river/J133print','J133front','J133quay','J133edge','J133sky','R02'),
    'J83':('river/J83print',None,'J83',None,None,'R02'),
    'S55':('snow/Bprint','S55front','S55',None,None,'T04'),
    'S85':('snow/Aprint',None,'S85B',None,None,'T05'),
}
RELEASE=Path('web/assets')


def execute(out,project,plates):
    original,clean,background,extra,sky,profile=SHOTS[project]
    geometry=out/'meshes'/project
    maps=out/'maps'/project
    assets=out/'assets'
    logs=out/'receipts'
    still=Path('showcase/stills')/original
    print('Extracting',project,flush=True)
    subprocess.run(['web/tools/export.sh',project,geometry],check=True)
    bake(project,still,maps,'poster',None)
    bake(project,plates/clean if clean else still,maps,'front',profile if clean else None)
    bake(project,plates/background,maps,'back',profile)
    if extra:bake(project,plates/extra,maps/'detail','back',profile)
    if sky:bake(project,plates/sky,maps,'sky',profile)
    collect(project,geometry,maps,assets,logs,maps/'detail' if extra else None,maps if sky else None)
    if project=='S85':
        subprocess.run(['scripts/cloud.sh','web/tools/flock.py',out/'flight'],check=True)
        link(out/'flight/flock.bin',assets/'snow/flock.bin')

def compare(out,project):
    logs=out/'receipts'
    assets=out/'assets'
    if project=='S85':
        original=out/'flight/flock.bin'
        # The vertex test also needs flock.json in the same temporary directory.
        if digest(original)!=digest(assets/'snow/flock.bin'):raise ValueError('Changed flock')
        subprocess.run(['node','web/tests/flock.mjs',out/'meshes'/project,original,logs/'flight.json'],check=True)
    prefix=Path(NAMES[project])
    expected={f.relative_to(RELEASE) for f in (RELEASE/prefix.parent).glob(prefix.name+'*')}
    if project=='S85':expected.add(Path('snow/flock.bin'))
    rebuilt={f.relative_to(assets) for f in (assets/prefix.parent).glob(prefix.name+'*')}
    if project=='S85':rebuilt.add(Path('snow/flock.bin'))
    if expected!=rebuilt or not rebuilt:raise ValueError(f'Changed asset list {expected ^ rebuilt}')
    files={}
    for path in sorted(expected):
        item=assets/path
        files[str(path)]=dict(bytes=item.stat().st_size,sha256=digest(item),matches=item.read_bytes()==(RELEASE/path).read_bytes())
    path=logs/(project+'.json')
    if path.exists():
        if json.loads(path.read_text())!=files:raise ValueError('Stored comparison differs '+project)
    else:
        with path.open('x') as file:print(json.dumps(files,indent=2),file=file)
    return files


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out',type=Path)
    cli.add_argument('shots',nargs='*',help='Default is all six shots')
    cli.add_argument('--plates',type=Path,default=Path('evidence/web/light'))
    cli.add_argument('--verify',action='store_true',help='Recheck completed files without rebuilding')
    args=cli.parse_args()
    shots=args.shots or list(SHOTS)
    if set(shots)-set(SHOTS) or len(set(shots))!=len(shots):cli.error('Unknown or duplicate shot')
    out=args.out
    if not args.verify:out.mkdir(parents=True,exist_ok=False)
    files={}
    for shot in shots:
        if not args.verify:execute(out,shot,args.plates)
        files.update(compare(out,shot))
    if set(shots)==set(SHOTS) and set(files)!={str(f.relative_to(RELEASE)) for f in RELEASE.rglob('*') if f.is_file()}:
        raise ValueError('Incomplete release')
    report=dict(plates=str(args.plates),projects=shots,bytes=sum(f['bytes'] for f in files.values()),
                identical=sum(row['matches'] for row in files.values()),count=len(files),files=files)
    summary=out/'check.json'
    if summary.exists():
        if json.loads(summary.read_text())!=report:raise ValueError('Previous manifest differs')
    else:
        with summary.open('x') as file:print(json.dumps(report,indent=2),file=file)
    print('Binary matches',report['identical'],'/',len(files))
    if report['identical']!=len(files):raise ValueError([k for k,v in files.items() if not v['matches']])


if __name__=='__main__':main()
