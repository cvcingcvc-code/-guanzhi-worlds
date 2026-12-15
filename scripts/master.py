"""Loss-checked assembly for an ordered Cycles take. Refuse interpolated, absent or repeated frames."""
from pathlib import Path
import argparse, hashlib, json, shutil, subprocess
from fractions import Fraction
from audit_frames import inspect
from check_motion import check


def encode(src,folder,stem,count,fps,crf,start=1,trajectory=None):
    frames=inspect(src)
    if len(frames)!=count or [f['frame'] for f in frames]!=list(range(start,start+count)):
        raise ValueError('Incomplete or reordered sequence')
    if count<2 or fps<1 or start<1:raise ValueError('Invalid time base or frame count')
    if not stem or Path(stem).name!=stem:raise ValueError('Invalid output stem')
    meta=json.loads((src/'run.json').read_text())
    if meta.get('fps',fps)!=fps:raise ValueError('Frame rate changed')
    camera=frames[0]['camera']
    if trajectory:
        track=json.loads(trajectory.read_text())
        if track['sha256']!=meta['input_sha256'] or track['camera']!=camera or track['fps']!=fps:
            raise ValueError('Trajectory does not match project')
        poses={sample['frame']:sample for sample in track['trajectory']}
        for row in frames:
            expected=poses[row['frame']]
            if (max(abs(a-b) for a,b in zip(row['eye'],expected['eye']))>.0001 or
                    abs(row['exposure']-expected['exposure'])>.0001 or
                    abs(row['lens']-expected['mm'])>.0001 or
                    abs(row.get('focus',expected['focus'])-expected['focus'])>.0001):
                raise ValueError('Frame does not match the saved rig, '+row['image'])
            if track['flake_cells']!=len(row.get('weather',{}).get('wind',[])):
                raise ValueError('Missing snow cell')

    if len({tuple(row['eye']) for row in frames})!=count:raise ValueError('Camera stationary or held')
    if any(row['image']!=f'{camera}-{n:04}.png' for n,row in enumerate(frames,start)):
        raise ValueError('Sequence names differ')
    for key in ('camera','exposure','samples','size','seed','view','look','lens','bounces','engine','device','denoise'):
        if any(row[key]!=frames[0][key] for row in frames):raise ValueError('Unexpected change to '+key)
    if any('weather' in row for row in frames):
        cells=len(frames[0].get('weather',{}).get('wind',[]))
        if not cells or not all(len(row.get('weather',{}).get('wind',[]))==cells for row in frames):
            raise ValueError('Missing weather data')
        if any(row['weather']['frame']!=row['frame'] for row in frames):raise ValueError('Detached FX')
        if any(any(a[2]<=b[2] for a,b in zip(first['weather']['wind'],last['weather']['wind']))
               for first,last in zip(frames,frames[1:])):
            raise ValueError('Vertical wind displacement out of order')
    folder.mkdir(exist_ok=False,parents=True)
    out=folder/(stem+'.mp4')
    args=['ffmpeg','-loglevel','error','-nostdin','-n','-threads','2','-framerate',str(fps),
          '-start_number',str(start),'-i',str(src/(camera+'-%04d.png')),'-frames:v',str(count),'-an',
          '-vf','scale=out_color_matrix=bt709,format=yuv420p,'
          'setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709','-color_range','tv','-colorspace','bt709',
          '-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','4','-preset','slow',
          '-crf',str(crf),'-movflags','+faststart',str(out)]
    subprocess.run(args,check=True)
    color,=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-of','json',
        '-show_entries','stream=color_space,color_range,color_transfer,color_primaries',str(out)]))['streams']
    if color!=dict(color_range='tv',color_space='bt709',color_transfer='bt709',color_primaries='bt709'):
        raise ValueError(('Incorrect output tags',color))
    data=check(str(out))
    data['summary']['color']=color
    summary=data['summary']
    if (summary['exact_repeats'] or Fraction(summary['r_frame_rate'])!=fps or
           int(summary['nb_frames'])!=count or abs(float(summary['duration'])-count/fps)>.001 or
           [summary['width'],summary['height']]!=frames[0]['size']):
        raise ValueError(summary)
    version=subprocess.check_output(['ffmpeg','-version'],text=True).splitlines()[0]
    summary.update(bytes=out.stat().st_size,sha256=hashlib.sha256(out.read_bytes()).hexdigest(),
                   ffmpeg=version,command=args,source_count=count,start_frame=start,
                   verified_camera_rig=bool(trajectory),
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
    p.add_argument('--first',type=int,default=1,help='Native frame number of the first input PNG')
    p.add_argument('--trajectory',type=Path,help='Compare the sequence against a motionqa report')
    p.add_argument('--fps',type=int,default=24)
    p.add_argument('--crf',type=int,default=15)
    a=p.parse_args()
    print(encode(a.src,a.out,a.stem,a.count,a.fps,a.crf,a.first,a.trajectory)['summary'])
