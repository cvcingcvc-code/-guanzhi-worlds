"""Wind, ground, reed, wood and silk. Stand-alone non-musical effects at picture rate."""
from hashlib import sha256
import json
import os
from pathlib import Path

from coordination.relay import ROOT, guard

RATE = 48000
FPS = 24
SPF = RATE // FPS
DURATION = 68
N = RATE * DURATION
SPEED = 343.
CUTS = {
    'dunes': (0, 9), 'oasis': (9, 18), 'cliff': (18, 27),
    'eaves': (27, 32), 'niche': (32, 38), 'lotus': (38, 44),
    'flight': (44, 56), 'night': (56, 65), 'title': (65, 68)
}
EVIDENCE = ROOT / 'evidence/dunhuang/foley'
PROJECTS = ROOT / 'showcase/dunhuang/projects'
WORK = ROOT / 'build/dunhuang/foley'


def digest(path):
    with Path(path).open('rb') as fp:
        return sha256(fp.read()).hexdigest()


def read(path):
    if Path(path).resolve() != Path(path) or not Path(path).is_file():
        raise ValueError('Expected a regular timing file in the checkout')
    return json.loads(Path(path).read_text())


def write(path, data, *, compact=False):
    if Path(path).resolve() != Path(path) or not Path(path).is_relative_to(WORK):
        raise ValueError('Expected an output in the Foley build area')
    with Path(path).open('x', encoding='utf-8') as fp:
        json.dump(data, fp, ensure_ascii=False, allow_nan=False, sort_keys=True,
                  indent=None if compact else 2, separators=(',', ':') if compact else None)
        fp.write('\n')


def output(tag):
    guard()
    if Path.cwd().resolve() != ROOT:
        raise ValueError('Run at the checkout root')
    if not tag or tag in {'.', '..'} or Path(tag).name != tag:
        raise ValueError('Expected a take name')
    folder = WORK / tag
    if folder.resolve() != folder:
        raise ValueError('Symbolic link in output directory')
    folder.mkdir(exist_ok=True, parents=True)
    return folder


def one_cpu():
    """Keep the shared Cycles production queue on the other cores."""
    if hasattr(os, 'sched_getaffinity'):
        os.sched_setaffinity(0, {max(os.sched_getaffinity(0))})
    for key in ['OPENBLAS_NUM_THREADS', 'OMP_NUM_THREADS', 'MKL_NUM_THREADS', 'NUMEXPR_NUM_THREADS']:
        os.environ[key] = '1'
