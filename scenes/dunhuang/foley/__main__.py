"""Generate the 68-second original stereo Foley premix. No music, mastering or sample files."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import subprocess

from . import CUTS, DURATION, EVIDENCE, FPS, N, RATE, ROOT, SPEED, SPF, WORK
from . import digest, one_cpu, output, read, write

one_cpu()
import numpy as np
import scipy
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
from .acoustics import smooth, stereo
from . import sources

SEED = 407192
STEPS = ('ridge', 'caravan', 'pooling', 'architecture', 'chamber', 'costumes', 'return', 'cast')


def meter(path):
    """Read input loudness. No samples from the measuring filter enter the mix."""
    args = ['ffmpeg','-hide_banner','-nostats','-nostdin','-threads','1','-filter_threads','1',
            '-i',str(path),'-af','loudnorm=I=-24:LRA=12:TP=-4:print_format=json','-f','null','-']
    report = subprocess.run(args, check=True, capture_output=True, text=True).stderr
    values = json.loads(report[report.rindex('{'):report.rindex('}')+1])
    return {k:float(values['input_'+k]) for k in ('i','tp','lra','thresh')}


def level(x):
    return round(float(10*np.log10(max(1.e-18, np.mean(x*x, dtype=np.float64)))), 3)


def metrics(x):
    return dict(rms_dbfs=[level(channel) for channel in x.T], mono_dbfs=level(x.mean(axis=1)),
                corr=round(float(np.corrcoef(x.T)[0,1]),5),
                peak=round(float(np.max(np.abs(x))),6))


def encode(filename, x):
    if filename.exists():
        raise FileExistsError(filename)
    if x.shape != (N, 2) or not np.isfinite(x).all() or x.dtype != np.float32:
        raise ValueError('Incomplete mix')
    wavfile.write(filename, RATE, x)
    hz, decoded = wavfile.read(filename)
    if hz!=RATE or decoded.dtype!=np.float32 or not np.array_equal(x,decoded):
        raise ValueError('Incorrect floating-point WAV readback')


def combine(folder, marks, stems):
    mix = stereo()
    levels = {}
    for index, label in enumerate(STEPS):
        a = stereo()
        rng = np.random.default_rng(SEED+101*index)
        if label == 'return':
            sources.ridge(a,rng,night=True)
            sources.backfill(a,rng,marks)
        elif label in ('ridge', 'chamber'):
            getattr(sources, label)(a,rng)
        else:
            getattr(sources,label)(a,rng,marks)
        mix += a
        levels[label] = metrics(a)
        print(label,levels[label],flush=True)
        if stems:
            encode(folder / (label+'.wav'), a)
    return mix, levels


def build(folder, source, *, stems=False, draft=False):
    paths = {s:source/(s+'.json') for s in ('dunes', 'oasis', 'night', 'flight', 'cliff')}
    if not draft:
        paths['eaves'] = source/'eaves.json'
    if any(path.resolve() != path for path in paths.values()):
        raise ValueError('Symbolic link in timing inputs')
    logs = {key:read(path) for key,path in paths.items()}
    for shot, data in logs.items():
        assert shot == data['shot'] and data['first_sample'] == CUTS[shot][0]*RATE
        assert data['frames'] == (CUTS[shot][1]-CUTS[shot][0])*FPS
        for event in data.get('events', data.get('contacts', [])):
            assert event['arrive'] == event['sample']+event['air_delay']
            assert abs(event['air_delay']-event['range_m']*RATE/SPEED) < .501
    track, groups = combine(folder, logs, stems)
    # One static infrasonic filter and a single linear gain. No bus compression or limiter.
    track = sosfilt(butter(2, 33., fs=RATE, btype='highpass', output='sos'), track, axis=0)
    fade = round(.092*RATE)
    w = smooth(np.linspace(0.,1.,fade))
    track[:fade] *= w[:,None]
    track[-fade:] *= w[::-1,None]
    track = track.astype('<f4')
    scratch = folder/'raw.wav'
    encode(scratch, track)
    before = meter(scratch)
    gain = min(-28.-before['i'], -7.-before['tp'])
    track *= np.float32(10**(gain/20.))
    if np.max(np.abs(track)) >= .99:
        raise ValueError('Overload')
    result = folder / 'foley.wav'
    encode(result, track)
    after = meter(result)
    if after['tp'] > -6.9:
        raise ValueError('High true peak')
    raw = track.tobytes()
    # Independent FFmpeg decoder in addition to SciPy's WAV reader.
    command = ['ffmpeg','-v','error','-nostdin','-threads','1','-i',str(result),
               '-f','f32le','-c:a','pcm_f32le','-threads','1','pipe:1']
    if subprocess.check_output(command) != raw:
        raise ValueError('FFmpeg decode mismatch')
    shots = {}
    for key,(start,end) in CUTS.items():
        x = track[start*RATE:end*RATE]
        record = dict(first_frame=1+start*FPS, frames=(end-start)*FPS, first_sample=start*RATE,
                      samples=len(x), **metrics(x))
        if start:
            first = start*RATE
            record['cut_abs_diff'] = np.abs(track[first]-track[first-1]).round(8).tolist()
        shots[key] = record
    scripts = {p.name:digest(p) for p in sorted(Path(__file__).parent.glob('*.py'))}
    report = dict(file=result.name, sha256=digest(result), pcm_sha256=sha256(raw).hexdigest(),
                  rate=RATE, frames=FPS*DURATION, fps=FPS, samples_per_frame=SPF,
                  per_channel=N, seconds=DURATION, format='pcm_f32le', channels=2,
                  nbytes=result.stat().st_size, groups_before_gain=groups, samples=metrics(track),
                  gaindb=round(gain, 4), before=before, after=after, shots=shots, seed=SEED,
                  sound_speed_m_s=SPEED, draft=draft, script_sha256=scripts,
                  source_sha256={key:digest(path) for key,path in paths.items()},
                  numpy=np.__version__, scipy=scipy.__version__, readback='SciPy and FFmpeg matched PCM',
                  meter='FFmpeg loudnorm input, i LUFS, lra LU, tp dBTP, thresh LUFS',
                  ffmpeg=subprocess.check_output(['ffmpeg','-version'],text=True).splitlines()[0])
    write(folder/'foley.json',report)
    print(result, after, report['pcm_sha256'], flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('take')
    parser.add_argument('--logs', help='Take folder in build tree. Default is archived evidence.')
    parser.add_argument('--stems', action='store_true', help='Also write pre-gain isolated passes')
    parser.add_argument('--draft', action='store_true', help='Exclude the unapproved bronze collisions')
    args = parser.parse_args()
    destination = output(args.take)
    if any(destination.iterdir()):
        parser.error('Choose a new folder')
    source = output(args.logs) if args.logs else EVIDENCE
    build(destination, source, stems=args.stems, draft=args.draft)
