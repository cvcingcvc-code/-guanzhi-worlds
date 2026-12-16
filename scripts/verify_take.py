"""Independent checks of saved camera evaluation, receipts, frame timing and decoded delivery."""
import argparse
from pathlib import Path
import hashlib,json,math,subprocess
from statistics import median
from fractions import Fraction


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def ordered_total(values):
    # Replay the exact left-to-right binary64 additions used by Python 3.11.
    # Python 3.12 changed sum() for floats. The stored camera records are compared exactly.
    total=0.0
    for item in values:total+=item
    return total


def q_xyz(x,y,z):
    cx,cy,cz=map(lambda v:math.cos(v/2),(x,y,z))
    sx,sy,sz=map(lambda v:math.sin(v/2),(x,y,z))
    return [cx*cy*cz+sx*sy*sz,sx*cy*cz-cx*sy*sz,cx*sy*cz+sx*cy*sz,cx*cy*sz-sx*sy*cz]


def match_camera(rows,track,meta):
    if meta['camera']!=track['camera'] or meta['input_sha256']!=track['sha256']:
        raise ValueError('Different camera or project')
    samples={r['frame']:r for r in track['trajectory']}
    rates=[]
    errors=[]
    turns=[]
    focus=[]
    for i,r in enumerate(rows):
        pose=samples[r['frame']]
        errors.append(math.dist(r['eye'],pose['eye']))
        # Normalize both before comparing because the archived pose is float32.
        a=q_xyz(*r['rotation'])
        b=pose['quaternion']
        half=ordered_total(x*y for x,y in zip(a,b))/(math.hypot(*a)*math.hypot(*b))
        turns.append(math.degrees(2*math.acos(min(1.,abs(half)))))
        focus.append(abs(r.get('focus',pose['focus'])-pose['focus']))
        if i:
            rates.append(math.dist(r['eye'],rows[i-1]['eye'])*track['fps'])
    if max(errors)>1e-4 or max(turns)>.001 or max(focus)>1e-4 or min(rates)<=0:
        raise ValueError('Recorded rig drift or repeated pose')
    return dict(max_position_delta_m=max(errors),max_rotation_delta_deg=max(turns),
                max_focus_delta_m=max(focus),min_speed=min(rates),max_speed=max(rates),
                median_speed=median(rates),distance_m=ordered_total(rates)/track['fps'])


def report(folder,movie,trajectory):
    track=json.loads(trajectory.read_text())
    meta=json.loads((folder/'run.json').read_text())
    rows=[json.loads(s) for s in (folder/'frames.jsonl').read_text().splitlines()]
    decoded=json.loads((folder/'decode.json').read_text())['summary']
    src=folder/movie
    if sha(src)!=decoded['sha256'] or src.stat().st_size!=decoded['bytes']:raise ValueError('Video mismatch')
    if len(rows)!=decoded['source_count'] or len({r['sha256'] for r in rows})!=len(rows):
        raise ValueError('Check frame log')
    first=decoded['start_frame']
    if [r['frame'] for r in rows]!=list(range(first,first+len(rows))):raise ValueError('Non-consecutive logs')
    if any(r['exposure']!=meta['exposure'] or r['camera']!=meta['camera'] or r['size']!=meta['size'] for r in rows):
        raise ValueError('Unexpected exposure, camera or dimensions')
    stats=match_camera(rows,track,meta)
    timing=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0',
               '-of','json','-show_entries','frame=pts:stream=time_base,pix_fmt,color_space,codec_name',str(src)]))
    stream,=timing['streams']
    tick=Fraction(stream['time_base'])
    times=[int(f['pts'])*tick for f in timing['frames']]
    if len(times)!=len(rows) or any(t*Fraction(meta['fps'])!=i for i,t in enumerate(times)):
        raise ValueError('Presentation timestamps out of order or uneven')
    return dict(video=src.name,sha256=sha(src),track_sha256=sha(trajectory),first_frame=first,
                count=len(rows),fps=meta['fps'],timestamps='exact',stream=stream,camera=stats,
                exposure=meta['exposure'],min_frame_seconds=min(r['seconds'] for r in rows),
                median_frame_seconds=median(r['seconds'] for r in rows),max_frame_seconds=max(r['seconds'] for r in rows),
                max_rss_mib=max(r['rss_mib'] for r in rows))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path)
    parser.add_argument('movie')
    parser.add_argument('trajectory',type=Path)
    parser.add_argument('--out',type=Path)
    opts=parser.parse_args()
    data=report(opts.folder,opts.movie,opts.trajectory)
    value=json.dumps(data,indent=2)
    if opts.out:
        with opts.out.open('x') as fp:print(value,file=fp)
    print(value)
