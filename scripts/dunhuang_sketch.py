#!/usr/bin/env python3
"""A short sound check. Cut only existing low-resolution Cycles movements with their own audio."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from coordination.relay import guard
from coordination.protocol import MURAL,require

CUTS=[
    ('river',75,24,'river/R11m-doe.mp4'),
    ('bloom',65,24,'within/B05/motion/motion.mp4'),
    ('pond',10,72,'within/M10/motion/motion.mp4'),
    ('procession',112,24,'within/P05/motion/motion.mp4'),
    ('revel',151,24,'within/T05/motion/motion.mp4'),
    ('flight',16,48,'flight/depart.mp4'),
    ('flight',248,32,'flight/return.mp4'),
    ('dusk',23,56,'within/N04/motion/motion.mp4'),
]


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def streams(path):
    return json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames',
        '-show_entries','stream=codec_name,width,height,avg_frame_rate,nb_read_frames,duration,sample_rate,channels',
        '-of','json',str(path)]))['streams']


def main():
    guard()
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('name')
    ap.add_argument('--mix',help='local mix name, defaults to archived film sound')
    args=ap.parse_args()
    require(all(re.fullmatch('[A-Za-z][A-Za-z0-9-]{1,24}',x) for x in (args.name,args.mix or 'Final')),
            'local folder only')
    out=ROOT/'build/dunhuang/edit'/args.name
    src=ROOT/'evidence/dunhuang'
    sound=(ROOT/'build/dunhuang/score'/args.mix if args.mix else ROOT/'showcase/dunhuang/film')/'together.flac'
    require(out.resolve()==out and not out.exists() and sound.resolve()==sound and sound.is_file(),
            'use a fresh output name and local mix')
    out.mkdir(parents=True)
    result=out/'sketch.mp4'
    args=['ffmpeg','-nostdin','-n','-v','error','-filter_complex_threads','1','-i',str(sound)]
    filters=['[0:a]asplit='+str(len(CUTS))+''.join(f'[tap{i+1}]' for i in range(len(CUTS)))]
    info={'mix':digest(sound),'cuts':[]}
    join=''
    offsets={}
    frames=0
    for name,count in MURAL.items():
        offsets[name]=frames
        frames+=count
    total=0
    for i,(shot,first,number,loc) in enumerate(CUTS,1):
        path=src/loc
        require(path.resolve()==path and path.is_file(),'expected original movement study')
        s=streams(path)[0]
        require(s['avg_frame_rate']=='24/1' and int(s['nb_read_frames'])==number and
                0<first<=MURAL[shot]-number+1,'incorrect movement study')
        args+=['-threads','1','-i',str(path)]
        a=(offsets[shot]+first-1)*2000
        b=a+number*2000
        filters.extend([
            f'[{i}:v]setpts=PTS-STARTPTS,scale=448:252:flags=lanczos,setsar=1,fps=24,format=yuv420p[v{i}]',
            f'[tap{i}]atrim=start_sample={a}:end_sample={b},asetpts=PTS-STARTPTS,'
            f'afade=t=in:ss=0:ns=1104,afade=t=out:ss={b-a-1824}:ns=1824[a{i}]'])
        join+=f'[v{i}][a{i}]'
        info['cuts'].append(dict(shot=shot,source=loc,sha256=digest(path),first=first,
            start_sample=a,end_exclusive=b,probe=s,start_frame=1+total))
        total+=number
    filters.append(join+f'concat=n={len(CUTS)}:v=1:a=1[v][a]')
    subprocess.run(args+['-filter_complex',';'.join(filters),'-map','[v]','-map','[a]',
        '-c:v','libx264','-preset','medium','-crf','14','-threads','2',
        '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
        '-c:a','aac','-b:a','224k','-ar','48000','-movflags','+faststart',str(result)],check=True)
    video,audio=streams(result)
    require(int(video['nb_read_frames'])==total and video['avg_frame_rate']=='24/1' and
            audio['sample_rate']=='48000' and audio['channels']==2 and
            abs(float(audio['duration'])-total/24)<.002,'invalid montage')
    info.update(sha256=digest(result),video=video,audio=audio)
    (out/'sketch.json').write_text(json.dumps(info,indent=2)+'\n')
    print(video,audio)


if __name__=='__main__':
    main()
