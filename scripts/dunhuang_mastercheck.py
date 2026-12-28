#!/usr/bin/env python3
"""Compare the encoded mural cut to the logged native rasters and the archived stereo mix."""
import argparse
from fractions import Fraction
from functools import lru_cache
import hashlib
import json
import math
import os
from pathlib import Path
import re
import subprocess
import sys

sys.dont_write_bytecode = True
for key in ('OMP_NUM_THREADS', 'MKL_NUM_THREADS', 'OPENBLAS_NUM_THREADS'):
    os.environ[key] = '1'
import cv2
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from coordination.protocol import MURAL, Refused, decode, digest, require
from coordination.relay import guard, atomic, load

cv2.setNumThreads(1)
cv2.ocl.setUseOpenCL(False)
BUILD = ROOT/'build/dunhuang'
PROOF = ROOT/'evidence/dunhuang'
SHOW = ROOT/'showcase/dunhuang'
MIX = SHOW/'film/together.flac'
CUT = ROOT/'scenes/dunhuang/cut.json'
TOTAL = sum(MURAL.values())
RES = (1920, 1080)
FPS, RATE, SPF = 24, 48000, 2000
MOV = ['-protocol_whitelist', 'file', '-f', 'mov', '-enable_drefs', '0',
       '-use_absolute_path', '0', '-max_pixels', str(1920*1088)]
FLAC = ['-protocol_whitelist', 'file', '-f', 'flac']
FFMPEG = ['/usr/bin/ffmpeg', '-v', 'error', '-nostdin', '-xerror', '-filter_threads', '1', '-threads', '1']


def local(path, maximum=1024**3):
    require(path.resolve() == path and path.is_relative_to(ROOT) and
            path.is_file() and 0 < path.stat().st_size <= maximum, 'missing, linked or oversized input')
    return path


def sha(path):
    with local(path).open('rb') as file:
        return hashlib.file_digest(file, 'sha256').hexdigest()


def lines(path):
    return [decode(line) for line in local(path, 4_194_304).read_bytes().splitlines()]


def inspect_streams(path, count, size, source=False):
    info = ['codec_type', 'codec_name', 'width', 'height', 'pix_fmt', 'time_base', 'duration_ts',
            'channel_layout', 'channels', 'sample_rate', 'start_time', 'nb_frames', 'avg_frame_rate',
            'r_frame_rate', 'color_space', 'color_transfer', 'color_primaries', 'color_range']
    argv = ['/usr/bin/ffprobe', '-v', 'error', '-threads', '1', *(FLAC if source else MOV),
            '-show_entries', 'stream='+','.join(info), '-of', 'json', str(local(path))]
    streams = json.loads(subprocess.check_output(argv, stdin=subprocess.DEVNULL, timeout=120))['streams']
    require(len(streams) == (1 if source else 2), 'unexpected streams')
    if not source:
        video = streams[0]
        require(video['codec_name'] == 'h264' and (video['width'], video['height']) == size
                and video['pix_fmt'] == 'yuv420p' and video.get('color_range') == 'tv' and
                all(video.get(k) == 'bt709' for k in ('color_space', 'color_transfer', 'color_primaries')),
                'expected limited-range BT.709 H.264 4:2:0')
        require(Fraction(video['avg_frame_rate']) == Fraction(video['r_frame_rate']) == FPS and
                int(video['nb_frames']) == count and float(video['start_time']) == 0 and
                Fraction(video['time_base'])*video['duration_ts']*FPS == count, 'unexpected picture timing')
    audio = streams[-1]
    require(audio['codec_name'] == ('flac' if source else 'aac') and audio['channels'] == 2
            and audio['channel_layout'] == 'stereo' and int(audio['sample_rate']) == RATE
            and float(audio.get('start_time', 0)) == 0, 'unexpected audio layout, rate or start')
    duration = Fraction(audio['time_base'])*audio['duration_ts']*RATE
    require(abs(duration-count*SPF) <= (0 if source else 48), 'audio edit span differs from picture')
    return streams


def pcm(path, expected, source=False):
    argv = [*FFMPEG, *(FLAC if source else MOV), '-i', str(local(path)), '-map', '0:a:0',
            '-af', 'atrim=end_sample='+str(expected+2048), '-vn', '-sn', '-dn',
            '-threads', '1', '-c:a', 'pcm_f32le', '-f', 'f32le', 'pipe:1']
    data = subprocess.check_output(argv, stdin=subprocess.DEVNULL, timeout=180)
    return np.frombuffer(data, '<f4').reshape(-1, 2)


def reference_mix():
    record = load(PROOF/'score/Mix02.json')
    require(record['flac'] == sha(MIX) and record['samples'] == TOTAL*SPF and
            record['hz'] == RATE and record['shot_frames'] == MURAL, 'expected the approved Mix02')
    inspect_streams(MIX, TOTAL, RES, source=True)
    ref = pcm(MIX, TOTAL*SPF, source=True)
    require(len(ref) == TOTAL*SPF and np.isfinite(ref).all(), 'incomplete FLAC master')
    return ref, record['flac']


def planes(path, indices, size):
    """Decode the native limited-range YUV planes. No color conversion or frame interpolation."""
    require(indices == sorted(set(indices)) and all(type(i) is int and 0 <= i < TOTAL for i in indices),
            'invalid selection')
    select = 'select='+'+'.join(f'eq(n\\,{i})' for i in indices)
    argv = [*FFMPEG, *MOV, '-noautorotate', '-i', str(local(path)), '-map', '0:v:0',
            '-an', '-sn', '-dn', '-vf', select, '-fps_mode', 'passthrough', '-pix_fmt', 'yuv420p',
            '-threads', '1', '-c:v', 'rawvideo', '-f', 'rawvideo', 'pipe:1']
    w, h = size
    count = w*h
    with subprocess.Popen(argv, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE) as proc:
        try:
            for i in indices:
                raw = proc.stdout.read(count*3//2)
                require(len(raw) == count*3//2, 'incomplete picture')
                data = np.frombuffer(raw, np.uint8)
                y = data[:count].reshape(h, w)
                uv = data[count:].reshape(2, h//2, w//2)
                yield i, (y, uv[0], uv[1])
            require(not proc.stdout.read(1) and proc.wait(timeout=60) == 0, 'unmatched picture count')
        finally:
            if proc.poll() is None:
                proc.kill()


def dbfs(x):
    return round(20*math.log10(max(1e-8, float(x))), 4)


def rms(x):
    return float(np.sqrt(np.mean(np.square(x, dtype=np.float64))))


def align(ref, got, lo, hi):
    """Search for common stereo delay. Positive means that the decoded audio is late."""
    radius = min(6000, (hi-lo)//3)
    start, end = max(lo-radius, 0), min(len(got), hi+radius)
    a = ref[lo:hi].astype(np.float64)
    b = got[start:end].astype(np.float64)
    lags = np.arange(-radius, radius+1)
    step = lo-start+lags
    l0, l1 = np.maximum(-step, 0), np.minimum(len(a), len(b)-step)
    r0, r1 = l0+step, l1+step
    n = (l1-l0)[:, None]
    require(np.all(n>0), 'empty correlation window')
    fft_size = 1 << (len(a)+len(b)-2).bit_length()
    product = np.fft.rfft(a[::-1], fft_size, axis=0)*np.fft.rfft(b, fft_size, axis=0)
    xy = np.fft.irfft(product, fft_size, axis=0)[step + len(a)-1]

    def sums(x, i0, i1):
        c = np.vstack((np.zeros((1, 2)), np.cumsum(x, axis=0)))
        return c[i1]-c[i0]

    u, v = sums(a, l0, l1), sums(b, r0, r1)
    aa = np.maximum(sums(a*a, l0, l1)-u*u/n, 0)
    bb = np.maximum(sums(b*b, r0, r1)-v*v/n, 0)
    denom = np.sqrt(aa*bb).sum(axis=1)
    score = (xy-u*v/n).sum(axis=1)/np.maximum(denom, 1e-12)
    peak = int(np.argmax(score))
    diff = int(lags[peak])
    same, best = float(score[radius]), float(score[peak])
    measured, flag = dbfs(rms(a)), None
    if measured < -64:
        diff = None
    elif best < .78:
        flag = 'low_correlation'
    elif abs(diff) > 24 and best-same > .012:
        flag = 'offset'
    elif same < .78:
        flag = 'weak_match'
    return dict(offset_samples=diff, offset_ms=None if diff is None else round(diff/48, 4),
                zero=round(same, 6), best=round(best, 6),
                reference_dbfs=measured, decoded_dbfs=dbfs(rms(got[lo:hi])), flag=flag)


def checks_audio(reference, decoded, spans, first, close=()):
    """Samples refer to the trimmed movie. Check the unshifted signal before allowing any padding."""
    n = len(reference)
    require(n>0 and len(decoded)>0 and decoded.ndim == 2 and decoded.shape[1] == 2 and
            np.isfinite(decoded).all(), 'expected finite stereo samples')
    issues = []
    pads = len(decoded)-n
    if not 0 <= pads < 1024:
        issues.append('sample_count')
    audio = np.zeros_like(reference)
    audio[:min(len(decoded), n)] = decoded[:n]
    channels = {}
    for i, name in enumerate(('L','R')):
        a, b = reference[:, i], audio[:, i]
        ref, actual = dbfs(rms(a)), dbfs(rms(b))
        full = int(np.count_nonzero(np.abs(b)>=1))
        if full:
            issues.append('clipping_'+name)
        if ref > -65 and abs(ref-actual) > 1.3:
            issues.append('level_'+name)
        channels[name] = dict(reference_dbfs=ref, decoded_dbfs=actual,
                              peak_dbfs=dbfs(np.max(np.abs(b))),
                              mix_peak_dbfs=dbfs(np.max(np.abs(a))), rail_samples=full)
    side_a, side_b = reference[:, 0]-reference[:, 1], audio[:, 0]-audio[:, 1]
    width, actual_width = dbfs(rms(side_a)*.5), dbfs(rms(side_b)*.5)
    if width > -64 and abs(width-actual_width) > 4:
        issues.append('stereo_width')
    same_error = rms(reference-audio)
    swapped = rms(reference-audio[:, ::-1])
    if width > -64 and swapped < .8*same_error:
        issues.append('swapped')
    silent = []
    for i in range(0, n, 1000):
        a, b = rms(reference[i:i+1000]), rms(audio[i:i+1000])
        if a > .001 and b < a*.085:
            silent.append(i//1000+1)
    if any(j == i+1 for i,j in zip(silent, silent[1:])):
        issues.append('missing_audio')
    endpoints = {}
    for key, section in [('head',slice(0,SPF)), ('tail',slice(-SPF,None))]:
        a, b = reference[section], audio[section]
        endpoints[key] = [dbfs(rms(a)), dbfs(rms(b)), dbfs(rms(a-b))]
        if max(endpoints[key][:2]) > -62 and abs(endpoints[key][0]-endpoints[key][1]) > 3:
            issues.append('boundary_'+key)
    probes = {}
    size = min(n, 19200, max(6000, n//2))

    def mark(label, t):
        low = min(max(0, t-size//2), n-size)
        probes.setdefault((low,low+size), {})[label] = t

    mark('head',0)
    mark('tail',n)
    for name, t in close:
        mark(name, t)
    for shot, a, b in spans:
        lo, hi = (a-first)*SPF, (b-first+1)*SPF
        if lo:
            mark('cut_'+shot,lo)
        mark('middle_'+shot,(lo+hi)//2)
        # Strong short attacks in the source only. Never pick just the best matching decoded areas.
        trans = np.diff(reference[lo:hi],axis=0,prepend=reference[lo:lo+1]).reshape(-1,500,2)
        power = (trans**2).mean(axis=(1,2))
        order = np.argsort(power)[::-1]
        centres = []
        for idx in order:
            if all(abs(int(idx)-old)>=48 for old in centres):
                centres.append(int(idx))
                mark('attack_'+shot+'_'+str(len(centres)), lo+int(idx)*500+250)
            if len(centres)==2:
                break
    windows = []
    for (lo, hi), why in sorted(probes.items()):
        w = align(reference,audio,lo,hi)
        if w['flag']:
            issues.append(w['flag'])
        windows.append(dict(frame=first+(lo+hi)//(2*SPF), begin=lo, end=hi, cues=why, **w))
    return dict(expected_samples=n, decoded_samples=len(decoded), trailing_samples=pads,
                channels=channels, side_dbfs=[width,actual_width], rmse_dbfs=dbfs(same_error),
                swapped_rmse_dbfs=dbfs(swapped), quiet_half_frames=silent, ends_dbfs=endpoints,
                windows=windows, issues=sorted(set(issues)))


def reduce(image, x=8):
    h, w = image.shape
    return cv2.resize(image, (w//x, h//x), interpolation=cv2.INTER_AREA)


def luma(rgb):
    return cv2.transform(np.asarray(rgb, np.float32), np.array([[.2126, .7152, .0722]], np.float32))


def ssim(a, b):
    """SSIM with equal weights for the non-overlapping 8x8 blocks."""
    x, y = reduce(a), reduce(b)
    c = (2*x*y+6.5025)/(x*x+y*y+6.5025)
    s = (2*(reduce(a*b)-x*y)+58.5225)/(reduce(a*a)+reduce(b*b)-x*x-y*y+58.5225)
    return float((c*s).mean())


def edges(y):
    return cv2.magnitude(*(cv2.Sobel(y, cv2.CV_32F, i, 1-i, scale=.125) for i in (0, 1)))


def compare_image(raw, reference, clean, neighbours):
    y, cb, cr = raw
    ref = luma(reference)
    actual = (y.astype(np.float32)-16)*(255/219)
    expected_cb = 128 + reduce(reference[:, :, 2]-ref, 2)*(224/(255*1.8556))
    expected_cr = 128 + reduce(reference[:, :, 0]-ref, 2)*(224/(255*1.5748))
    chroma = max(rms(cb-expected_cb), rms(cr-expected_cr))
    psnr = -dbfs(rms(actual-ref)/255.)
    structure = ssim(ref, actual)
    sharp = edges(ref)
    mask = sharp >= 12
    ratio = float(edges(actual)[mask].sum()/sharp[mask].sum()) if mask.sum() >= 64 else None
    issues = []
    if chroma > 8 or psnr < 26 or structure < .87 or (ratio is not None and ratio < .55):
        issues.append('degradation')
    title_gain = None
    if clean is not None:
        base = luma(clean)
        overlay = ref-base
        ink = np.abs(overlay) > 6
        if ink.sum() > 256:
            title_gain = float(((actual-base)[ink]*overlay[ink]).sum()/(overlay[ink]**2).sum())
            if title_gain < .60 or title_gain > 1.45:
                issues.append('lettering')
    tiny, target = reduce(actual, 4), reduce(ref, 4)
    own = rms(tiny-target)
    others = {i: round(rms(tiny-b), 5) for i, b in neighbours.items()}
    if others and min(others.values()) + .18 < own*.8:
        issues.append('wrong_frame')
    return dict(psnr_y=round(psnr, 3), ssim8=round(structure, 6), chroma_rmse=round(chroma, 4),
                edge_ratio=None if ratio is None else round(ratio, 5),
                title_gain=None if title_gain is None else round(title_gain, 5),
                expected_rmse=round(own, 5), neighbour_rmse=others, issues=issues)




def overlay(base, n):
    def ramp(t):
        x = min(1., max(0., t/17.))
        return x*x*(3-2*x)
    if 11 <= n <= 93:
        title, x, y, opacity = 'silk', 1457, 138, ramp(n-10)*ramp(94-n)
    elif 1432 <= n <= TOTAL:
        title, x, y, opacity = 'signature', 1390, 924, ramp(n-1431)
    else:
        return base
    layer = plate(title).copy()
    dst = base.convert('RGBA')
    a = layer.getchannel('A')
    shadow = Image.new('RGBA', layer.size, '#1b1110')
    shadow.putalpha(a.point([round(v*.55*opacity) for v in range(256)]))
    pad = Image.new('RGBA', (layer.width+44, layer.height+44))
    pad.alpha_composite(shadow, (22,22))
    dst.alpha_composite(pad.filter(ImageFilter.GaussianBlur(6)), (x-22,y-18))
    layer.putalpha(a.point([round(v*opacity) for v in range(256)]))
    dst.alpha_composite(layer, (x,y))
    return dst.convert('RGB')


@lru_cache(maxsize=2)
def plate(name):
    # Use archived transparent impressions, independent from the editor's font rasterizer.
    fingerprints = {'silk':'63f205067d915bd214e88ccf99ce449a4120dc5354a57f3d18bf0ad185dd9296',
                    'signature':'99c7d31254d679ade6b4c3402bb5b8cb804b6484bfe6c135f27209bef084c918'}
    p = PROOF/'titles/L02'/(name+'.png')
    require(name in fingerprints and sha(p) == fingerprints[name], 'unexpected L02 plate')
    with Image.open(p) as sheet:
        require(sheet.mode == 'RGBA' and sheet.format == 'PNG', 'expected RGBA title')
        return sheet.copy()


def approved_prefix(path, expected):
    # A partial edit may be made while a later frame is rendering. Verify the exact earlier log.
    h = hashlib.sha256()
    rows = {}
    for line in local(path, 4_194_304).read_bytes().splitlines(keepends=True):
        h.update(line)
        row = decode(line)
        f = row['frame']
        require(type(f) is int and f not in rows, 'ambiguous frame record')
        rows[f] = row
        if h.hexdigest() == expected:
            return rows
    raise Refused('source log at edit time does not match the capture')


def intervals(first, last):
    require(type(first) is int and type(last) is int and 1 <= first <= last <= TOTAL, 'invalid interval')
    offset = 0
    for shot, length in MURAL.items():
        a, b = max(first, offset+1), min(last, offset+length)
        if a <= b:
            yield shot, a, b
        offset += length


def sources(folder, mix_sha):
    src = load(folder/'sources.json')
    enc = load(folder/'encoded.json')  # The settings array is inert and is never executed.
    rasters = folder/'rasters.jsonl'
    movie = local(folder/'picture.mp4')
    require(sha(movie) == enc['sha256'] and movie.stat().st_size == enc['bytes'] and
            sha(rasters) == enc['raster_log'], 'picture or raster record mismatch')
    require(src['sound'] == mix_sha and src['edl'] == sha(CUT) and src['fps'] == FPS
            and src['lettering'] == sha(PROOF/'titles/L02/notes.json'), 'source selection mismatch')
    cut = load(CUT)
    first, last = src['first'], src['last']
    spans = list(intervals(first, last))
    log = lines(rasters)
    require(list(cut) == list(MURAL) and len(log) == last-first+1 and
            len(src['clips']) == len(spans), 'incomplete edit list')
    offsets = {}
    off = 0
    for name, length in MURAL.items():
        offsets[name] = off
        off += length
    index = {}
    for clip, (name, a, b) in zip(src['clips'], spans):
        selected = cut[name]
        base = offsets[name]
        take = selected['take']
        require(re.fullmatch(r'[A-Z][0-9]{2}-[A-Za-z0-9-]+', take)
                and (clip['shot'], clip['take'], clip['offset'], clip['first'], clip['last'])
                == (name, take, base, a-base, b-base), 'incorrect shot boundary')
        folder_in = BUILD/'dailies'/take
        capture = load(folder_in/'run.json')
        expected_sha = load(PROOF/'projects'/(name+'.json'))['sha256']
        require(capture == clip['capture'] and capture['shot'] == name and capture['fps'] == FPS
                and capture['engine'] == 'CYCLES' and (capture['width'], capture['height']) == RES and
                capture['samples'] == selected['samples'] and capture['bounces'] == selected['bounces'] and
                capture['blend_sha256'] == expected_sha == sha(SHOW/'projects'/(name+'.blend')),
                'capture does not match archived source')
        daily = approved_prefix(folder_in/'frames.jsonl', clip['receipt_sha256'])
        for f in range(a,b+1):
            row, original = log[f-first], daily[f-base]
            file = f'{name}-{f-base:04d}.png'
            require((row['n'],row['shot'],row['local']) == (f,name,f-base) and
                    original['file'] == file and original['camera'] == capture['camera'] and
                    row['before'] == original['rgb'], 'raster is not from the stated frame')
            index[f] = (folder_in/file, original['sha256'], row)
    return index, spans, dict(first=first, last=last, preset=src['preset'], picture=sha(movie),
                              mix=mix_sha, rasters=enc['raster_log'], lettering=src['lettering'],
                              editor=src['source'], editor_current=sha(ROOT/'scripts/dunhuang_edit.py'))


def raster(index, frame):
    path, expected, row = index[frame]
    require(sha(path) == expected, 'sampled source PNG changed')
    with Image.open(path) as base:
        require(base.size == RES and base.mode == 'RGB' and base.format == 'PNG', 'not an HD RGB source')
        require(digest(base.tobytes()) == row['before'], 'source pixels differ from record')
        im = overlay(base, frame)
        require(digest(im.tobytes()) == row['after'], 'lettering or prepared raster differs from record')
        return np.asarray(im), None if im is base else np.asarray(base)


def picture_checks(path, index, spans):
    first, last = min(index), max(index)
    # Every continuous segment, including partial edits, plus both title ramps.
    selected = set()
    for _, a, b in spans:
        selected.update((a, (a+b)//2, b))
        if b-a < 12:
            selected.update(range(a,b+1))
        if b-a >= 96:
            selected.update(((3*a+b)//4, (a+3*b)//4))
    selected.update(f for f in (10, 18, 28, 56, 86, 94, 1431, 1440, 1449) if first <= f <= last)

    @lru_cache(maxsize=8)
    def small(f):
        return reduce(luma(raster(index,f)[0]), 4)

    results = []
    for i, raw in planes(path, sorted(f-first for f in selected), RES):
        f = first+i
        im, base = raster(index, f)
        near = {j:small(j) for j in (f-1,f+1) if first <= j <= last}
        result = compare_image(raw, im, base, near)
        results.append(dict(frame=f, shot=index[f][2]['shot'], local=index[f][2]['local'], **result))
    return results


def cues(first, last):
    folder = PROOF/'foley/mural'
    record = load(folder/'mural.json')
    require(record['sha256'] == load(PROOF/'score/Mix02.json')['ambience'], 'unknown M08 ambience')
    start = (first-1)*SPF
    events = []
    for shot, _, _ in intervals(first,last):
        file = folder/(shot+'.json')
        require(sha(file) == record['source_sha256'][shot], 'unverified foley event timing')
        chosen = []
        for row in sorted(load(file)['events'], key=lambda e:e['range_m']):
            t = row['arrive']-start
            if 0 <= t < (last-first+1)*SPF and all(abs(t-p)>14400 for p in chosen):
                chosen.append(t)
                events.append((shot+'_'+row['kind']+'_'+str(row['frame']), t))
                if len(chosen) >= 3:
                    break
    return events


def fixture(frame):
    """An original, moving calibration pattern. Never uses a project still."""
    y, x = np.indices((216, 384))
    w = np.floor(32*np.cos(.08*x + .045*y - .47*frame))
    image = np.stack((98+w, 135+w, 155-w), axis=-1).astype('u1')
    cv2.circle(image, (45+10*frame,86), 38, (223,88,55), -1)
    for i in range(4):
        cv2.line(image, (5+10*frame,106+9*i), (135+10*frame,159+9*i), (253,213,123), 3)
    return image


def prepare_test(path, first, count):
    begin = (first-1)*SPF
    argv = [*FFMPEG, '-n', '-protocol_whitelist', 'pipe', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
            '-video_size', '384x216', '-framerate', '24', '-i', 'pipe:0',
            '-threads', '1', *FLAC, '-i', str(MIX), '-map', '0:v:0', '-map', '1:a:0',
            '-vf', 'scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p,'
            'setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
            '-af', f'atrim=start_sample={begin}:end_sample={begin+count*SPF},asetpts=PTS-STARTPTS',
            '-c:v', 'libx264', '-threads:v', '1', '-crf', '16', '-colorspace', 'bt709',
            '-color_range', 'tv', '-color_primaries', 'bt709', '-color_trc', 'bt709',
            '-c:a', 'aac', '-threads:a', '1', '-b:a', '256k', '-map_metadata', '-1', str(path)]
    pixels = b''.join(fixture(i).tobytes() for i in range(count))
    subprocess.run(argv, input=pixels, check=True, timeout=180)


def self_test(path, mix, fingerprint):
    first, last = 205, 228
    count = last-first+1
    prepare_test(path, first, count)
    streams = inspect_streams(path, count, (384,216))
    spans = list(intervals(first, last))
    reference = mix[(first-1)*SPF:last*SPF]
    audio = pcm(path, len(reference))
    actual = checks_audio(reference, audio, spans, first, cues(first,last))
    require(not actual['issues'], 'clean AAC failed '+str(actual['issues']))
    trial = audio[:len(reference)]
    bad = {}
    for name, copy in [('offset',np.roll(trial, SPF, axis=0)),
                       ('swapped',trial[:, ::-1]), ('sample_count',trial[:-SPF]),
                       ('missing_audio',trial.copy()), ('clipping_L',trial.copy())]:
        if name == 'missing_audio':
            copy[16000:24000] = 0
        if name == 'clipping_L':
            copy[1200:1220,0] = 1.
        report = checks_audio(reference, copy, spans, first)
        require(name in report['issues'], 'missed '+name)
        bad[name] = report['issues']
        if name == 'offset':
            offsets = [row['offset_samples'] for row in report['windows']]
            require(max(abs(d-SPF) for d in offsets) < 5, 'wrong delay direction')
            bad['late_samples'] = offsets
    proofs = []
    for frame, raw in planes(path, [0,11,12,23], (384,216)):
        ref = fixture(frame)
        near = {i:reduce(luma(fixture(i)),4) for i in (frame-1,frame+1) if 0 <= i < count}
        good = compare_image(raw, ref, None, near)
        proofs.append(dict(frame=first+frame, **good))
        require(not good['issues'], 'clean picture failed '+str(good))
        if frame != 11:
            continue
        wrong = compare_image(raw, fixture(frame+1), None, {frame:reduce(luma(ref),4)})
        soft = compare_image((cv2.GaussianBlur(raw[0],(21,21),5),*raw[1:]),ref,None,{})
        ink = ref.copy()
        ink[25:130,261:273] = [240,211,148]
        missing = compare_image(raw, ink, ref, {})
        for name, report in [('wrong_frame',wrong),('degradation',soft),('lettering',missing)]:
            require(name in report['issues'], 'missed '+name)
            bad[name] = report
    return dict(first=first, last=last, type='calibration', streams=streams, mix=fingerprint,
                audio=actual, pictures=proofs, negative=bad, passed=True)


def inspect_edit(folder, mix, fingerprint):
    index, spans, metadata = sources(folder, fingerprint)
    start, last = min(index), max(index)
    path = folder/'picture.mp4'
    stream_info = inspect_streams(path, len(index), RES)
    sample = mix[(start-1)*SPF:last*SPF]
    sound = checks_audio(sample, pcm(path, len(sample)), spans, start, cues(start,last))
    pictures = picture_checks(path, index, spans)
    require(sha(path) == metadata['picture'], 'movie changed during analysis')
    issues = {p['frame']:p['issues'] for p in pictures if p['issues']}
    return dict(**metadata, type='edit', spans=spans, streams=stream_info,
                pictures=pictures, audio=sound, image_issues=issues,
                passed=not issues and not sound['issues'])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('take', help='approved edit name, or fixture with --self-test')
    parser.add_argument('output', help='new name under build/dunhuang/mastercheck')
    parser.add_argument('--self-test', action='store_true')
    args = parser.parse_args()
    guard()
    require(Path.cwd().resolve() == ROOT, 'run at the project root')
    if os.nice(0) < 11:
        os.nice(11-os.nice(0))
    require(all(re.fullmatch('[A-Za-z][A-Za-z0-9-]{1,35}', key) for key in (args.take,args.output)),
            'use plain project and check names')
    out = BUILD/'mastercheck'/args.output
    require(out.resolve() == out and not out.exists(), 'choose an unused output')
    folder = BUILD/'edit'/args.take
    if args.self_test:
        require(args.take == 'fixture', 'synthetic test only')
    else:
        require(folder.resolve() == folder and folder.is_dir(), 'invalid edit source')
    mix, fingerprint = reference_mix()
    if args.self_test:
        import tempfile
        out.mkdir(parents=True)
        with tempfile.TemporaryDirectory(dir=out) as temp:
            report = self_test(Path(temp)/'test.mp4', mix, fingerprint)
    else:
        report = inspect_edit(folder, mix, fingerprint)
        out.mkdir(parents=True)
    report['take'] = args.take
    atomic(out/'report.json', report)
    print(json.dumps(dict(passed=report['passed'], frames=[report['first'],report['last']],
                          picture_samples=len(report['pictures']), image_issues=report.get('image_issues',{}),
                          windows=len(report['audio']['windows']), audio_issues=report['audio']['issues'])))
    require(report['passed'], 'review flags in report.json')


if __name__ == '__main__':
    main()
