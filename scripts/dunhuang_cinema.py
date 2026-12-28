#!/usr/bin/env python3
"""Make one silent 540p navigation clip from the corresponding native Cycles take."""
import argparse
import fcntl
import json
from pathlib import Path
import subprocess
import sys

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
sys.path.insert(0,str(ROOT/'scripts'))
from coordination.relay import guard,atomic,load
from coordination.protocol import require,MURAL
from dunhuang_edit import BUILD,read_sources,sha
from dunhuang_review import snapshot

TARGET=BUILD/'web/cinema'
ARCHIVE=BUILD/'cinema'
GOP=12


def metadata(file,shot,cfg):
    report=json.loads(subprocess.check_output([
        'ffprobe','-v','error','-show_entries',
        'stream=codec_name,width,height,avg_frame_rate,duration_ts,time_base,color_space,color_primaries,color_transfer,pix_fmt:'
        'frame=best_effort_timestamp,key_frame','-of','json',str(file)]))
    stream,=report['streams']
    frames=report['frames']
    count=MURAL[shot]
    require(stream['codec_name']=='h264' and stream['avg_frame_rate']=='24/1' and
            stream['time_base']=='1/24000' and stream['duration_ts']==count*1000 and
            stream['color_space']==stream['color_primaries']==stream['color_transfer']=='bt709' and
            stream['pix_fmt']=='yuv420p' and
            (stream['width'],stream['height'])==(960,540) and
            len(frames)==count and all(f['best_effort_timestamp']==1000*i and
            f['key_frame']==int(i%GOP==0) for i,f in enumerate(frames)),'bad clip timeline')
    return dict(shot=shot,blend_sha256=cfg['blend_sha256'],sha256=sha(file),bytes=file.stat().st_size,
                width=960,height=540,frames=count,first=1,last=count,fps=24,codec='h264',
                audio=False,titles=False)


def encode(tmp,p,cfg,rows):
    cmd=['ffmpeg','-nostdin','-v','error','-n','-filter_threads','1','-f','rawvideo','-pix_fmt','rgb24',
         '-framerate','24','-video_size','1920x1080','-i','pipe:0','-an','-vf',
         'scale=960:540:flags=lanczos+accurate_rnd:out_color_matrix=bt709,format=yuv420p,setsar=1,'
         'setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
         '-c:v','libx264','-preset','slow','-tune','film','-crf','16','-threads','2',
         '-g',str(GOP),'-keyint_min',str(GOP),'-sc_threshold','0','-maxrate','4200k','-bufsize','4600k',
         '-video_track_timescale','24000','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
         '-movflags','+faststart',str(tmp)]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        try:
            for row in rows:
                proc.stdin.write(snapshot(p,cfg,row).tobytes())
        finally:
            proc.stdin.close()
        require(proc.wait()==0,'encoding failed')


def produce(shot):
    start=sum(list(MURAL.values())[:list(MURAL).index(shot)])+1
    (name,_,p,cfg,rows),=read_sources(start,start+MURAL[shot]-1)
    require(name==shot,'wrong shot')
    video=TARGET/(shot+'.mp4')
    info=TARGET/(shot+'.json')
    temp=ARCHIVE/(shot+'-encode.mp4')
    proof=ARCHIVE/(shot+'-source.json')
    for f in (video,info,temp,proof):
        require(f.resolve()==f,'unsafe path')
    source=dict(directory=p.name,capture=sha(p/'run.json'),receipt=sha(p/'frames.jsonl'),
                engine=sha(Path(__file__).resolve()),gop=GOP)
    if video.exists():
        require(load(proof)==source,'different source, preserve the existing clip')
        record=metadata(video,shot,cfg)
        if info.exists():
            require(record==load(info),'clip changed')
        else:
            require(record['sha256']==load(ARCHIVE/(shot+'-ready.json'))['sha256'],'check interrupted clip')
            atomic(info,record)
        return record
    require(not info.exists() and not temp.exists() and not proof.exists(),'review interrupted or missing files')
    atomic(proof,source)
    encode(temp,p,cfg,rows)
    record=metadata(temp,shot,cfg)
    atomic(ARCHIVE/(shot+'-ready.json'),record)
    temp.rename(video)
    atomic(info,record)
    return record


def main():
    guard()
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('shot',choices=MURAL)
    args=ap.parse_args()
    for p in (ARCHIVE,TARGET):
        require(p.resolve()==p,'local production folders only')
        p.mkdir(parents=True,exist_ok=True)
    path=ARCHIVE/'.encode.lock'
    require(path.resolve()==path,'unexpected lock')
    with path.open('a+') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        print(json.dumps(produce(args.shot)))


if __name__=='__main__':
    main()
