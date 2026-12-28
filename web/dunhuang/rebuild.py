"""Recreate release GLBs from the self-contained projects without saving any .blend."""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ASSETS = HERE/'assets'
PROJECTS = ROOT/'showcase/dunhuang/projects'
FRAMES = ROOT/'evidence/dunhuang'
# Keys are internal, not shot numbers. The catalogue determines display order.
INPUTS = {
    'a': ('dunes', 'landscape/S06-dunes-0108.png', 108, ['--landscape']),
    'o': ('oasis', 'landscape/O09-oasis-0001.png', 1, ['--landscape']),
    'b': ('cliff-web', 'D14/cliff-0108.png', 108, ['--cliff']),
    'n': ('night', 'landscape/N04-night-0216.png', 216, ['--landscape']),
    'f': ('flight', 'flight/flight-0085.png', 85, ['--flight']),
    'river': ('river', 'river/R11-0001.png', 1, ['--mural','--stride','1']),
    'bloom': ('bloom', 'within/B05/bloom-0001.png', 1, ['--mural','--stride','1','--crop']),
    'revel': ('revel', 'within/T05/revel-0001.png', 1, ['--mural','--grid','--stride','1','--tolerance','.00025']),
    'procession': ('procession', 'within/P05/procession-0001.png', 1, ['--mural','--grid','--stride','1','--crop']),
    'pond': ('pond', 'within/M10/pond-0108.png', 1, ['--mural','--grid','--stride','1','--crop']),
    'dusk': ('dusk', 'within/N04/dusk-0001.png', 1, ['--mural','--stride','1','--crop']),
    'study': ('joinery', 'J10/joinery-0001.png', 1,
              ['--study','--rays','24','--radius','.55']),
}


def digest(path):
    with path.open('rb') as f:
        h = sha256()
        for chunk in iter(lambda: f.read(1024*1024), b''):
            h.update(chunk)
        return h.hexdigest()


def sources(assets):
    catalog = json.loads((assets/'catalog.json').read_text())
    receipt = json.loads((assets/'sources.json').read_text())
    for entry in [*catalog['scenes'], catalog['study'], *catalog.get('paintings',[])]:
        key = entry['key']
        name, png, frame, options = INPUTS[key]
        blend, still = PROJECTS/(name+'.blend'), FRAMES/png
        record = json.loads((assets/(key+'.json')).read_text())
        if frame != record['scene']['frame']:
            raise ValueError('Wrong frame for '+key)
        if entry.get('opening',1)>1:
            first = still.with_name(f'{key}-{frame:04}.png')
            if digest(first)!=receipt['posters'][key+'-arrival']['source']:
                raise ValueError('First view changed: '+str(first))
        for path, expected in [(blend,record['source']['blend']),
                               (still,receipt['posters'][key]['source']),
                               (assets/(key+'.glb'),record['sha256'])]:
            if digest(path) != expected:
                raise ValueError('Source changed: '+str(path))
        print('OK', key, name, frame, record['source']['blend'], flush=True)
        yield key, blend, still, frame, options


def build(assets, output, only):
    jobs = list(sources(assets))
    if not output:
        return
    if only and not set(only) <= {key for key,*_ in jobs}:
        raise ValueError('Choose a model present in the catalogue')
    raw = output/'models'
    raw.mkdir(parents=True, exist_ok=False)
    env = dict(os.environ, OMP_NUM_THREADS='1', OPENBLAS_NUM_THREADS='1',
               XDG_CACHE_HOME=str(output/'cache'), XDG_CONFIG_HOME=str(output/'config'))
    def run(*args):
        subprocess.run(args, check=True, cwd=ROOT, env=env)

    for key, blend, still, frame, options in jobs:
        if only and key not in only:
            for ext in ('.glb','.json'):
                shutil.copyfile(assets/(key+ext), raw/(key+ext))
        else:
            full = raw/(key+'-raw.glb')
            exporter = 'mural.py' if '--mural' in options else 'export.py'
            run(sys.executable, HERE/exporter, blend, full, '--frame', str(frame),
                *(opt for opt in options if opt not in ('--mural','--grid')))
            if '--grid' in options:
                rounded = raw/(key+'-rounded.glb')
                run(sys.executable, HERE/'round_morphs.py', full, rounded)
                full = rounded
            if '--flight' in options:
                pose = raw/(key+'-pose.glb')
                run('node', HERE/'pose.mjs', full, pose)
                full = pose
            run('node', HERE/'pack.mjs', full, raw/(key+'.glb'))
        shutil.copyfile(still, raw/(key+'.png'))
        if (assets/(key+'-arrival.webp')).is_file():
            shutil.copyfile(still.with_name(f'{key}-{frame:04}.png'),raw/(key+'-arrival.png'))
    result = output/'assets'
    run(sys.executable, HERE/'prepare.py', assets/'catalog.json', raw, result)
    # Differences are reported, never silently copied into the tracked release.
    diffs = [p.name for p in sorted(result.iterdir()) if digest(p) != digest(assets/p.name)]
    print('Different files:',diffs)
    if diffs:
        raise RuntimeError('Inspect the generated assets and tool versions')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('output', nargs='?', type=Path, help='Omit to verify sources without re-exporting')
    cli.add_argument('--assets', type=Path, default=ASSETS, help='Compare against these assets')
    cli.add_argument('--only', nargs='+', help='Regenerate only these keys, copying the remaining models')
    args = cli.parse_args()
    if args.output and args.output.exists():
        cli.error('Output path must not exist')
    if args.only and not args.output:
        cli.error('Rebuilding models requires an output path')
    build(args.assets.resolve(),args.output.resolve() if args.output else None,args.only)
