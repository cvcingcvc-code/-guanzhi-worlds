"""Loss-checked assembly for an ordered Cycles take. Refuse interpolated, absent or repeated frames."""
from pathlib import Path
import argparse, hashlib, json, shutil, subprocess
from fractions import Fraction
from audit_frames import inspect
from check_motion import check


def encode(src,folder,stem,count,fps,crf):
    frames=inspect(src)
    if len(frames)!=count or [f['frame'] for f in frames]!=list(range(1,count+1)):
        raise ValueError('Incomplete or reordered sequence')
    camera=frames[0]['camera']
    if len({tuple(row['eye']) for row in frames})!=count:raise ValueError('Camera stationary or held')
    if any(row['image']!=f'{camera}-{n:04}.png' for n,row in enumerate(frames,1)):
        raise ValueError('Sequence names differ')
    for key in ('camera','exposure','samples','size','seed','view','look','lens'):
        if any(row[key]!=frames[0][key] for row in frames):raise ValueError('Unexpected change to '+key)
    if 'weather' in frames[0]:
        if any(row['weather']['frame']!=row['frame'] for row in frames):raise ValueError('Detached FX')
        if any(any(a[2]<=b[2] for a,b in zip(first['weather']['wind'],last['weather']['wind']))
               for first,last in zip(frames,frames[1:])):
            raise ValueError('Vertical wind displacement out of order')
    folder.mkdir(exist_ok=False,parents=True)
    out=folder/(stem+'.mp4')
    args=['ffmpeg','-loglevel','error','-nostdin','-n','-threads','2','-framerate',str(fps),
          '-start_number','1','-i',str(src/(camera+'-%04d.png')),'-frames:v',str(count),'-an',
          '-vf','scale=out_color_matrix=bt709,format=yuv420p','-color_range','tv','-colorspace','bt709',
          '-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','4','-preset','slow',
          '-crf',str(crf),'-movflags','+faststart',str(out)]
    subprocess.run(args,check=True)
    data=check(str(out))
    summary=data['summary']
    if (summary['exact_repeats'] or Fraction(summary['r_frame_rate'])!=fps or
           int(summary['nb_frames'])!=count or abs(float(summary['duration'])-count/fps)>.001 or
           [summary['width'],summary['height']]!=frames[0]['size']):
        raise ValueError(summary)
    version=subprocess.check_output(['ffmpeg','-version'],text=True).splitlines()[0]
    summary.update(bytes=out.stat().st_size,sha256=hashlib.sha256(out.read_bytes()).hexdigest(),
                   ffmpeg=version,command=args,source_count=count,
                   uncompressed_png_bytes=sum(f['bytes'] for f in frames),render_seconds=sum(f['seconds'] for f in frames))
    (folder/'decode.json').write_text(json.dumps(data,indent=2)+'\n')
    for f in ['frames.jsonl','run.json']:
        shutil.copyfile(src/f,folder/f)
    return data


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('src',type=Path)
    p.add_argument('out',type=Path)
    p.add_argument('stem')
    p.add_argument('count',type=int)
    p.add_argument('--fps',type=int,default=24)
    p.add_argument('--crf',type=int,default=15)
    a=p.parse_args()
    print(encode(a.src,a.out,a.stem,a.count,a.fps,a.crf)['summary'])
