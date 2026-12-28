#!/usr/bin/env python3
"""Read-only, single-threaded 24 fps temporal review for the Dunhuang Cloud edit."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from fractions import Fraction
from statistics import median

for limit in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS'):
    os.environ[limit] = '1'
sys.dont_write_bytecode = True
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from coordination.protocol import Refused, require
from coordination.relay import atomic, guard

cv2.setNumThreads(1)
cv2.ocl.setUseOpenCL(False)
OUTPUT = ROOT/'build/dunhuang/diagnose'
DIRECTORIES = {
    'build': ('inspect', 'motion', 'M1', 'film', 'edit', 'making'),
    'showcase': ('film', 'making'),
    'evidence': ('within', 'revel', 'flight', 'river'),
}
LIMIT = 24*600
DEMUX = ['-threads', '1', '-protocol_whitelist', 'file', '-f', 'mov',
         '-enable_drefs', '0', '-use_absolute_path', '0', '-max_pixels', '8294400']
TAGS = ('black', 'repeat', 'near_repeat', 'flicker', 'motion_spike', 'possible_cut', 'cut')


def source_path(name):
    path = Path(name)
    require(not path.is_absolute() and '..' not in path.parts and len(path.parts) >= 4
            and path.parts[1] == 'dunhuang' and path.parts[2] in DIRECTORIES.get(path.parts[0], ())
            and path.suffix == '.mp4', 'expected a local project MP4')
    path = ROOT/path
    require(path.resolve() == path and path.is_file() and 12 <= path.stat().st_size <= 4*1024**3,
            'missing, linked or oversized video')
    with path.open('rb') as stream:
        require(stream.read(12)[4:8] == b'ftyp', 'expected MP4 file type')
    return path


def destination(name):
    require(re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]{0,63}', name), 'invalid review name')
    path = OUTPUT/name
    require(path.resolve() == path and not path.exists(), 'use a new local review name')
    return path


def timing(stream, pts):
    n = int(stream['nb_frames'])
    require(3 <= n <= LIMIT and len(pts) == n, 'expected 3 frames to 10 minutes')
    require(Fraction(stream['avg_frame_rate']) == Fraction(stream['r_frame_rate']) == 24,
            'expected constant 24 fps')
    tick = Fraction(stream['time_base'])
    pts = sorted(pts)  # B frames are not necessarily stored in presentation order.
    require(tick > 0 and len(set(pts)) == n and
            all(abs((p-pts[0])*tick-Fraction(i, 24)) <= tick/2 for i, p in enumerate(pts)),
            'timestamps do not land on a 24 fps grid')
    return n


def probe(path):
    argv = ['/usr/bin/ffprobe', '-v', 'error', *DEMUX, '-select_streams', 'v:0',
            '-read_intervals', f'%+#{LIMIT+1}', '-show_entries',
            'stream=codec_name,width,height,r_frame_rate,avg_frame_rate,time_base,nb_frames:packet=pts',
            '-of', 'json', str(path)]
    info = json.loads(subprocess.check_output(argv, timeout=120, stdin=subprocess.DEVNULL))
    stream, = info['streams']
    n = timing(stream, [p['pts'] for p in info['packets']])
    w, h = stream['width'], stream['height']
    require(stream['codec_name'] in ('h264', 'hevc') and min(w, h) >= 64 and
            max(w, h) <= 3840 and max(w, h) <= 4*min(w, h), 'unsupported video')
    size = [2*round(v*96/max(w, h)) for v in (w, h)]
    with path.open('rb') as file:
        sha = hashlib.file_digest(file, 'sha256').hexdigest()
    return dict(source=str(path.relative_to(ROOT)), sha256=sha, frames=n, fps=24,
                codec=stream['codec_name'], size=[w, h], analysis=size)


def decode(path, info, crc):
    """One native decode. Keep a frame checksum and a small RGB image per presentation time."""
    w, h = info['analysis']
    opts = ['-an', '-sn', '-dn', '-fps_mode', 'passthrough', '-c:v', 'rawvideo', '-threads', '1']
    argv = ['/usr/bin/ffmpeg', '-nostdin', '-n', '-v', 'error', '-xerror',
            '-filter_threads', '1', '-filter_complex_threads', '1', *DEMUX, '-noautorotate',
            '-i', str(path), '-filter_complex',
            f'[0:v:0]split=2[full][a];[a]scale={w}:{h}:flags=area[small]',
            '-map', '[full]', *opts, '-f', 'framecrc', str(crc),
            '-map', '[small]', *opts, '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1']
    with subprocess.Popen(argv, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE) as proc:
        try:
            for _ in range(info['frames']):
                raw = proc.stdout.read(w*h*3)
                require(len(raw) == w*h*3, 'truncated decoded frame')
                yield np.frombuffer(raw, np.uint8).reshape(h, w, 3)
            require(not proc.stdout.read(1) and proc.wait(timeout=30) == 0, 'decode mismatch')
        finally:
            if proc.poll() is None:
                proc.kill()


def measure(images, first):
    rows = []
    prev = None
    for f, image in enumerate(images, first):
        y = cv2.transform(image, np.array([[.2126, .7152, .0722]], np.float32))
        level = float(y.mean())
        small = cv2.resize(image, (16, 9), interpolation=cv2.INTER_AREA).astype(np.float32)
        hist = np.bincount((image >> 4).ravel(), minlength=16)/image.size
        row = dict(frame=f, mean=level, black=level <= 1.5 and int(image.max()) <= 4)
        if prev is not None:
            before, a, tiles, bins = prev
            delta = cv2.absdiff(before, image)
            flow = cv2.calcOpticalFlowFarneback(a, y, None, .5, 3, 15, 2, 5, 1.2, 0)
            moved = cv2.remap(image, grid + flow, None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            speed = cv2.magnitude(flow[:, :, 0], flow[:, :, 1])
            row.update(delta=float(delta.mean()), peak=int(delta.max()),
                       shift=level-rows[-1]['mean'], hist=.5*float(np.abs(hist-bins).sum()),
                       flow95=float(np.percentile(speed, 95)),
                       residual=float(cv2.absdiff(before, moved).mean()))
            if len(rows) > 1:
                # Is the centre frame a coherent, short-lived reversal, or is the new view stable?
                left, right = (tiles-older).mean(2), (tiles-small).mean(2)
                rows[-1]['reverse'] = float(np.mean(((left > 2) & (right > 2)) |
                                                    ((left < -2) & (right < -2))))
                row['reach'] = float(np.abs(older-small).mean())
            older = tiles
        else:
            grid = np.indices(y.shape, np.float32)[::-1].transpose(1, 2, 0).copy()
        rows.append(row)
        prev = image, y, small, hist
    return rows


def analyse(rows, checksums, cuts):
    n = len(rows)
    require(n == len(checksums) and n >= 3, 'native and scaled frame counts differ')
    require(all(rows[0]['frame'] < f <= rows[-1]['frame'] for f in cuts), 'cut outside interval')
    for i, r in enumerate(rows):
        r['tags'] = ['black'] if r['black'] else []
        if r['frame'] in cuts:
            r['tags'].append('cut')
        elif i and not r['black'] and not rows[i-1]['black']:
            if r['peak'] == 0 and checksums[i-1] == checksums[i]:
                r['tags'].append('repeat')
            elif r['delta'] <= .10 and r['peak'] <= 5:
                r['tags'].append('near_repeat')
    for i in range(1, n-1):
        p, r, q = rows[i-1:i+2]
        if p['black'] or r['tags'] or q['tags']:
            continue
        threshold = 3 if max(p['mean'], q['mean']) < 45 else 6
        if r['shift']*q['shift'] < 0 and min(abs(r['shift']), abs(q['shift'])) >= threshold and \
                r['reverse'] >= .56:
            r['tags'].append('flicker')
    for i in range(1, n):
        p, r = rows[i-1:i+1]
        r['skip'] = bool(r['tags'] or p['black'] or 'flicker' in p['tags'])
        if r['skip']:
            continue
        # A persistent palette change suggests a cut. Always surface it, never accept it silently.
        if (r['hist'] >= .31 and r['delta'] > 17 and r['residual'] > 12
                and r.get('reach', r['delta']) > 11 and (i == n-1 or rows[i+1]['reach'] > 11)):
            r['tags'].append('possible_cut')
            r['skip'] = True
    for i in range(1, n):
        r = rows[i]
        if r['skip']:
            continue
        neighbours = []
        for direction in (-1, 1):
            for step in range(1, 9):
                j = i+step*direction
                if not 0 < j < n or rows[j]['skip']:
                    break
                if step > 1:  # A single bad frame can produce two consecutive bad transitions.
                    neighbours.append(rows[j])
        if len(neighbours) < 4:
            continue
        for key, floor in [('flow95', 1.8), ('residual', 3.5), ('delta', 5.)]:
            values = [v[key] for v in neighbours]
            base = median(values)
            mad = median(abs(v-base) for v in values)
            limit = max(base*2.3, base+floor, base+7*mad)
            if r[key] > limit and r[key] > max(values)*1.2:
                r['tags'].append('motion_spike')
                r['cause'] = dict(metric=key, baseline=base, limit=limit)
                break
    return {tag: [r['frame'] for r in rows if tag in r['tags']] for tag in TAGS}


def report(path, destination, first, cuts):
    before = path.stat()
    info = probe(path)
    require(1 <= first <= 999999 and all(first < f < first+info['frames'] for f in cuts),
            'check the timeline frame numbers')
    destination.mkdir(parents=True)
    crc = destination/'native.framecrc'
    rows = measure(decode(path, info, crc), first)
    after = path.stat()
    require(os.path.samestat(before, after) and before.st_size == after.st_size and
            before.st_mtime_ns == after.st_mtime_ns and before.st_ctime_ns == after.st_ctime_ns,
            'source changed during inspection')
    checksums = [line.split(',')[5].strip() for line in crc.read_text().splitlines()
                 if line and not line.startswith('#')]
    events = analyse(rows, checksums, cuts)
    peaks = {}
    for key in ('flow95', 'residual', 'delta'):
        pairs = [(round(r[key], 4), r['frame']) for r in rows[1:] if not r['skip']]
        peaks[key] = [dict(frame=f, value=v) for v, f in sorted(pairs, reverse=True)[:3]]
    summary = dict(info, first=first, last=rows[-1]['frame'], events=events, peaks=peaks,
                   mean_range=[round(fn(r['mean'] for r in rows), 3) for fn in (min, max)])
    atomic(destination/'timeline.json', rows)
    return summary


def self_test():
    rng = np.random.default_rng(407)
    base = cv2.GaussianBlur(rng.integers(28, 210, (108, 192, 3), dtype=np.uint8), (7, 7), 1.6)

    def trial(change, cuts=()):
        clip = [np.roll(base, i, 1) for i in range(24)]
        change(clip)
        sums = [hashlib.sha256(a).digest() for a in clip]
        return analyse(measure(clip, 101), sums, cuts)

    def changed(fn):
        def edit(clip):
            clip[10] = fn(clip[10])
        return edit

    def dim(clip):
        clip[:] = [a//10 for a in clip]

    def pulse(clip):
        dim(clip)
        clip[10] += 4

    def repeat(clip):
        clip[10] = clip[9].copy()

    def almost(clip):
        repeat(clip)
        clip[10][0, 0, 0] += 1

    def cut(clip):
        clip[10:] = [a-46 for a in clip[10:]]

    results = dict(steady=trial(lambda clip: None), dark=trial(dim), night_flash=trial(pulse),
                   repeat=trial(repeat), near_repeat=trial(almost), black=trial(changed(np.zeros_like)),
                   flicker=trial(changed(lambda a: a+27)),
                   motion_spike=trial(changed(lambda a: np.roll(a, 6, 1))),
                   possible_cut=trial(cut), cut=trial(cut, (111,)))
    for key, events in results.items():
        target = 'flicker' if key == 'night_flash' else key
        frames = [111, 112] if target == 'motion_spike' else [111]
        require(all(values == (frames if k == target else []) for k, values in events.items()),
                f'unexpected result for {key}: {events}')
    denied = 0
    stream = dict(nb_frames=4, avg_frame_rate='24/1', r_frame_rate='24/1', time_base='1/24')
    for fn, arg in [(source_path, '/tmp/clip.mp4'), (source_path, 'build/dunhuang/M1/../clip.mp4'),
                    (source_path, 'https://example.invalid/a.mp4'), (source_path, 'build/dunhuang/M1/x.txt'),
                    (source_path, 'build/dunhuang/coordination/x.mp4'),
                    (destination, '../test'), (destination, 'a/b'), (destination, 'x;pwd'),
                    (lambda pts: timing(stream, pts), [0, 1, 3, 4]),
                    (lambda pts: timing(dict(stream, avg_frame_rate='25/1'), pts), [0, 1, 2, 3])]:
        try:
            fn(arg)
        except Refused:
            denied += 1
        else:
            raise Refused('a disallowed input passed')
    return dict(fixture=results, rejected=denied, fps=24, first=101)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('name', help='new review name in build/dunhuang/diagnose')
    parser.add_argument('source', nargs='?', help='project-relative MP4')
    parser.add_argument('--first', type=int, default=1, help='original frame number of the first frame')
    parser.add_argument('--cuts', type=int, nargs='+', default=[], help='first frame after each cut')
    parser.add_argument('--self-test', action='store_true')
    args = parser.parse_args()
    guard()
    require(Path.cwd().resolve() == ROOT, 'run from the Cloud project root')
    if os.nice(0) < 10:
        os.nice(10-os.nice(0))
    dest = destination(args.name)
    if args.self_test:
        require(not args.source and args.first == 1 and not args.cuts, 'self-test uses synthetic data only')
        result = self_test()
        dest.mkdir(parents=True)
    else:
        require(args.source and args.cuts == sorted(set(args.cuts)), 'expected MP4 and ordered cuts')
        result = report(source_path(args.source), dest, args.first, set(args.cuts))
    atomic(dest/'summary.json', result)
    print(json.dumps(result, ensure_ascii=False))


if __name__ == '__main__':
    main()
