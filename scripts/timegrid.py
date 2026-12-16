"""Pull actual frames from a verified encode for inspection, retaining outliers and their neighbours."""
import argparse,hashlib,json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from review_track import strip
import cv2
from bt709 import Reader,DECODER
import numpy as np


def contact(folder,target,cell=320):
    load=lambda name:json.loads((folder/name).read_text())
    proof=load('check.json')
    decode=load('decode.json')['summary']
    flow=load('flow.json')
    movie=folder/proof['video']
    if not (proof['sha256']==decode['sha256']==hashlib.sha256(movie.read_bytes()).hexdigest()):
        raise ValueError('Mismatched movie')
    n=int(proof['count'])
    first=proof['first_frame']
    w,h=load('run.json')['size']
    if n<12 or n!=flow['summary']['frames'] or [w,h]!=flow['summary']['size'] or first!=decode['start_frame']:
        raise ValueError('Use a verified sequence at least 12 frames long')
    peaks=dict(local_motion=flow['summary']['hotspot']['peak_frame'],
               whole_motion=flow['summary']['mean_abs']['peak_frame'],
               brightness=decode['largest_shift_frame'],delta=decode['peak_delta_frame'])
    show=set(peaks.values())|{1,n}
    while len(show)<12:
        # Fill the biggest gap, never duplicate a frame to complete a row.
        a,b=max(zip(sorted(show),sorted(show)[1:]),key=lambda x:x[1]-x[0])
        show.add((a+b)//2)
    if not 0<min(show)<=max(show)<=n or cell>w or cell%16:raise ValueError('Invalid sheet or frame')
    target.mkdir(parents=True,exist_ok=False)
    tile_h=cell*9//16
    header=22
    step=(cell+3,tile_h+header)
    sheet=Image.new('RGB',(step[0]*3+13,4*step[1]+16),'#10171b')
    font=ImageFont.load_default(size=13)
    draw=ImageDraw.Draw(sheet)
    stream=Reader(movie,n)
    cv2.setNumThreads(2)
    table=[]
    severe=peaks['brightness']
    hotspot=None
    prior=None
    try:
        for k in range(1,n+1):
            ok,img=stream.read()
            if not ok or list(img.shape[:2])!=[h,w]:raise ValueError('Missing frame')
            if k==severe-1:
                prior=cv2.cvtColor(img,cv2.COLOR_BGR2GRAY).astype(np.float32)
            if k==severe:
                changes=cv2.cvtColor(img,cv2.COLOR_BGR2GRAY).astype(np.float32)-prior
                grid=cv2.resize(changes,(16,9),interpolation=cv2.INTER_AREA)
                y,x=map(int,np.unravel_index(abs(grid).argmax(),grid.shape))
                hotspot=dict(frame=first+k-1,source_xy=[x,y],signed_delta=float(grid[y,x]),grid=[16,9])
            if k not in show:continue
            r,c=divmod(len(table),3)
            left,top=8+c*step[0],8+r*step[1]
            t=(k-1)/proof['fps']
            tags=[key for key,v in peaks.items() if v==k]
            label=f"{t:.3f}s    f{first+k-1:04}"+('    *' if tags else '')
            draw.text((left+1,top+1),label,fill=('#f1bb77' if tags else '#c1cfd2'),font=font)
            rgb=cv2.resize(img,(cell,tile_h),interpolation=cv2.INTER_AREA)[:,:,::-1]
            sheet.paste(Image.fromarray(rgb),(left,top+header))
            table.append(dict(source=first+k-1,time_s=round(t,5),flags=tags))
    finally:
        stream.release()
    sheet.save(target/'time.jpg',quality=94,subsampling=0)
    mid=peaks['local_motion']
    start=max(1,min(mid-4,n-7))+first-1
    shots,roi=strip(folder,movie.name,'hotspot',start,start+7,4,(min(176,w),min(126,h)))
    shots.save(target/'motion.png')
    payload=dict(movie_sha256=proof['sha256'],frames=table,decoder=DECODER,local_peak=roi,
                 brightest_signed_tile_on_largest_shift=hotspot,peak_indices_one_based=peaks)
    (target/'selection.json').write_text(json.dumps(payload,indent=2)+'\n')
    print(movie.name,peaks,hotspot)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path)
    parser.add_argument('target',type=Path)
    parser.add_argument('--width',type=int,default=320)
    a=parser.parse_args()
    contact(a.folder,a.target,a.width)
