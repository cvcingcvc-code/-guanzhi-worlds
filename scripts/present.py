"""Small shared frame-accurate video I/O for the exhibition and the assembly studies."""
from pathlib import Path
from hashlib import sha256
from fractions import Fraction
import json, subprocess
from contextlib import contextmanager
import numpy as np

RATE=24
MATRIX=('scale=out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p,'
        'setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709')
BT=['-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709']


def sha(file):
    return sha256(Path(file).read_bytes()).hexdigest()


def probe(path,count,fps=RATE,expected_size=None,audio=False):
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json','-show_streams',str(path)]))
    streams=info['streams']
    if [s['codec_type'] for s in streams]!=(['video','audio'] if audio else ['video']):
        raise ValueError('Unexpected streams')
    video=streams[0]
    keys=['width','height','codec_name','pix_fmt','color_space','color_range','color_transfer',
          'color_primaries','time_base','avg_frame_rate']
    stream={k:video.get(k) for k in keys}
    if [stream[k] for k in keys[2:-2]]!=['h264','yuv420p','bt709','tv','bt709','bt709']:
        raise ValueError(stream)
    if expected_size and (stream['width'],stream['height'])!=tuple(expected_size):
        raise ValueError('Unexpected dimensions')
    pts=json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json','-select_streams','v:0',
                       '-show_entries','frame=pts',str(path)]))['frames']
    tick=Fraction(stream['time_base'])
    if (len(pts)!=count or int(video['nb_frames'])!=count or Fraction(stream['avg_frame_rate'])!=fps or
            any(f['pts']*tick*fps!=i for i,f in enumerate(pts))):
        raise ValueError('Cadence or count mismatch')
    out=dict(video=path.name,sha256=sha(path),bytes=path.stat().st_size,stream=stream,fps=fps,
             count=count,timestamps='exact',duration=count/fps)
    if audio:
        sound=streams[1]
        out['audio']={k:sound[k] for k in ('sample_rate','channels','codec_name','start_time','duration')}
        if (sound['codec_name']!='aac' or sound['channels']!=2 or int(sound['sample_rate'])!=48000 or
                abs(float(sound['start_time']))>.001 or abs(float(sound['duration'])-count/fps)>.022):
            raise ValueError('Sound format or length')
    return out


@contextmanager
def output(path,size,crf=15,fps=RATE,interval=48,keyframes=()):
    force=[]
    if keyframes:
        if any(n<0 or not isinstance(n,int) for n in keyframes):raise ValueError("Invalid frame index")
        force=["-force_key_frames","expr:"+"+".join(f"eq(n,{n})" for n in keyframes)]
    command=['ffmpeg','-v','error','-nostdin','-n','-f','rawvideo','-pix_fmt','rgb24',
             '-s','%dx%d'%tuple(size),'-framerate',str(fps),'-i','pipe:0','-vf',MATRIX,
             '-an','-c:v','libx264','-preset','slow','-crf',str(crf),'-threads','3','-g',str(interval),
             *force,*BT,'-movflags','+faststart',str(path)]
    with subprocess.Popen(command,stdin=subprocess.PIPE) as proc:
        yield proc.stdin,command
        proc.stdin.close()
        if proc.wait():raise RuntimeError('Video encode failed')


def decode(path,size,count):
    w,h=size
    command=['ffmpeg','-v','error','-nostdin','-threads','2','-i',str(path),'-an','-vf',
             'scale=in_color_matrix=bt709:flags=bicubic+accurate_rnd+full_chroma_int,format=rgb24',
             '-pix_fmt','rgb24','-threads','1','-f','rawvideo','pipe:1']
    with subprocess.Popen(command,stdout=subprocess.PIPE) as proc:
        for i in range(count):
            buf=proc.stdout.read(w*h*3)
            if len(buf)!=w*h*3:raise ValueError(('Short decode',i))
            yield np.frombuffer(buf,dtype=np.uint8).reshape(h,w,3)
        if proc.stdout.read(1) or proc.wait():raise ValueError('Extra frame or decode error')


def save(path,data):
    with path.open('x') as f:
        f.write(json.dumps(data,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
