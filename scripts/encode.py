"""Assemble the rendered sequence. Refuse partial or missing frames."""
import argparse
from pathlib import Path
import subprocess
import json

p=argparse.ArgumentParser()
p.add_argument('folder',type=Path)
p.add_argument('out',type=Path)
p.add_argument('--fps',type=int,default=24)
p.add_argument('--count',type=int,default=144)
a=p.parse_args()
for i in range(1,a.count+1):
    f=a.folder/f'{i:04}.png'
    if not f.exists() or f.read_bytes()[-8:-4]!=b'IEND':
        raise ValueError(f'Check {f}')
a.out.parent.mkdir(exist_ok=True,parents=True)
subprocess.run(['ffmpeg','-loglevel','warning','-y','-framerate',str(a.fps),
    '-start_number','1','-i',str(a.folder/'%04d.png'),'-frames:v',str(a.count),
    '-c:v','libx264','-threads','4','-crf','15','-preset','medium',
    '-vf','scale=out_color_matrix=bt709,format=yuv420p','-colorspace','bt709',
    '-color_primaries','bt709','-color_trc','bt709',
    '-movflags','+faststart',str(a.out)],check=True)
data=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames',
    '-show_entries','stream=codec_name,width,height,r_frame_rate,nb_read_frames,duration',
    '-of','json',str(a.out)]))['streams'][0]
assert int(data['nb_read_frames'])==a.count
print(data,a.out.stat().st_size)
