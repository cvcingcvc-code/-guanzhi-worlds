"""Decode every frame and flag unusual temporal changes for visual review."""
import json
import subprocess
from pathlib import Path
import sys
import numpy as np

def check(path):
    probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json',
        '-show_entries','stream=codec_type,width,height,r_frame_rate,nb_frames,duration',path]))
    stream=next(s for s in probe['streams'] if s['codec_type']=='video')
    w,h=stream['width'],stream['height']
    stats=[]
    previous=None
    with subprocess.Popen(['ffmpeg','-v','error','-threads','3','-i',path,
            '-f','rawvideo','-pix_fmt','gray','-'],stdout=subprocess.PIPE) as proc:
        while True:
            data=proc.stdout.read(w*h)
            if not data:
                break
            frame=np.frombuffer(data,dtype=np.uint8).reshape(h,w).astype(np.int16)
            if previous is not None:
                diff=np.abs(frame-previous)
                stats.append([len(stats)+2,float(frame.mean()),float(frame.mean()-previous.mean()),
                              float(diff.mean()),float((diff>45).mean())])
            previous=frame
        if proc.wait()!=0:
            raise ValueError('decode error')
    assert len(stats)+1==int(stream['nb_frames'])
    mat=np.array(stats)
    stream.update(largest_mean_shift=float(np.max(abs(mat[:,2]))),
                  largest_shift_frame=int(mat[np.argmax(abs(mat[:,2])),0]),
                  median_delta=float(np.median(mat[:,3])),
                  peak_delta=float(mat[:,3].max()),
                  peak_delta_frame=int(mat[mat[:,3].argmax(),0]),
                  max_changed_fraction_gt45=float(mat[:,4].max()),
                  exact_repeats=int((mat[:,3]==0).sum()))
    print(json.dumps(stream,indent=2))
    return dict(summary=stream, columns=['frame','mean','mean_shift','mad','fraction_gt45'],pairs=stats)

if __name__=='__main__':
    result=check(sys.argv[1])
    Path(sys.argv[2]).write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
