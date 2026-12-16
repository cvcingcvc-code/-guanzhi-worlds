"""Sequential display decoder for the cloud master's limited-range BT.709 streams."""
from __future__ import annotations
import json
import subprocess
from pathlib import Path
import numpy as np


DECODER='ffmpeg, scale in_color_matrix=bt709 in_range=tv to full BGR 8-bit'


class Reader:
    """Read checked 4:2:0 MP4 clips without the default 601 conversion in cv2.VideoCapture."""
    def __init__(self, movie: Path, count: int):
        stream,=json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json',
            '-select_streams','v:0','-show_entries','stream=width,height,color_space,color_range,pix_fmt',
            str(movie)]))['streams']
        if (stream.get('color_space'),stream.get('color_range'),stream.get('pix_fmt'))!=('bt709','tv','yuv420p'):
            raise ValueError(f'Expected a limited-range BT.709 4:2:0 master, received {stream}')
        self.w,self.h=stream['width'],stream['height']
        if count<1:raise ValueError('Empty clip')
        self.remaining=count
        self.proc=subprocess.Popen(['ffmpeg','-v','error','-nostdin','-threads','2','-i',str(movie),
            '-map','0:v:0','-frames:v',str(count),'-filter_threads','1','-vf',
            'scale=in_color_matrix=bt709:in_range=tv:out_range=pc:flags=accurate_rnd+full_chroma_int,format=bgr24',
            '-f','rawvideo','-threads','1','-'],stdout=subprocess.PIPE)
        self.eof=False

    def read(self):
        size=self.w*self.h*3
        data=self.proc.stdout.read(size)
        if not data:
            self.eof=True
            if self.proc.wait():raise RuntimeError('Decode failed')
            return False,None
        if len(data)!=size:raise ValueError('Truncated RGB frame')
        self.remaining-=1
        return True,np.frombuffer(data,dtype=np.uint8).reshape(self.h,self.w,3)

    def release(self):
        if self.remaining and self.proc.poll() is None:self.proc.kill()
        self.proc.stdout.close()
        if self.proc.wait() and not self.remaining:raise RuntimeError("Decode failed")
