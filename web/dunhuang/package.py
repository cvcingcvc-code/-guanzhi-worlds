"""Stage a portable exhibition and verify a readback using the existing deterministic ZIP helper."""
import argparse
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent/'tools'))
from portable import package, record


def payload(site):
    entries = json.loads((site/'manifest.json').read_text())
    files = {p.relative_to(site).as_posix() for p in site.rglob('*') if p.is_file()}
    if files != set(entries) | {'manifest.json'} or any(p.is_symlink() for p in site.rglob('*')):
        raise ValueError('Unexpected site tree')
    if sum(k.endswith('.glb') for k in entries) < 3:
        raise ValueError('Include at least two shots and one study')
    result = {}
    for name in files:
        data = (site/name).read_bytes()
        if name in entries and record(data) != entries[name]:
            raise ValueError('Bad site asset '+name)
        result['dunhuang/'+name] = data
    guide = 'MURAL_USAGE.md' if 'mural.js' in entries else 'USAGE.md'
    result['README.md'] = (HERE/guide).read_bytes()
    return result


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('site', type=Path)
    cli.add_argument('zip', type=Path)
    cli.add_argument('output', type=Path)
    cli.add_argument('--check', action='store_true')
    opts = cli.parse_args()
    package(opts.zip, opts.output, opts.check, payload=payload(opts.site))
