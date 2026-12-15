"""Read-only contact proof of moving objects in a verified edit. No resampling of the crop."""
import argparse, hashlib, json
from pathlib import Path
from PIL import Image
import cv2
from bt709 import Reader,DECODER


def strip(folder, stem, subject, lo, hi, ncols, size, track=None, index=None):
    load=lambda file:json.loads(file.read_text())
    movie=folder/stem
    check=load(folder/'check.json')
    take=load(folder/'run.json')
    w,h=take['size']
    if check['video']!=stem or check['sha256']!=hashlib.sha256(movie.read_bytes()).hexdigest():
        raise ValueError('Run verify_take on this clip')
    if not (check['first_frame']<=lo<=hi<check['first_frame']+check['count']):
        raise ValueError('Use source frame numbers inside this edit')
    dx,dy=size
    if dx>w or dy>h or min(dx,dy,ncols)<1:
        raise ValueError('Crop dimensions outside frame')
    data=load(track) if track else None
    if subject=='wing':
        if data['sha256']!=take['input_sha256']:raise ValueError('Flock for a different project')
        rows={r['frame']:r['screen_xy'][index] for r in data['frames_by_centre']}
    elif subject=='lamp':
        if data['sha256']!=check['track_sha256']:raise ValueError('Different camera')
        rows={r['frame']:r['lamp_centre'] for r in data['frames']}
    elif subject=='hotspot':
        flow=load(folder/'flow.json')['summary']
        if flow['size']!=[w,h] or flow['frames']!=check['count']:raise ValueError('Mismatched residuals')
        b=flow['excludes_border_px']
        centre=[(b+(u+.5)/count*(length-2*b))/length for u,length,count in
                zip(flow['hotspot']['peak_tile'],[w,h],flow['grid'])]
        rows={i:centre for i in range(lo,hi+1)}
    else:
        raise ValueError('Unrecognized subject')
    # Sequential decoding, even for input with B-frames and a nonzero start number.
    stream=Reader(movie,hi-check['first_frame']+1)
    n=min(hi-lo+1,ncols)
    result=Image.new('RGB',(n*dx+(n-1)*2,(1+(hi-lo)//n)*(dy+2)-2),(15,15,15))
    cells=[]
    try:
        for f in range(check['first_frame'],hi+1):
            ok,bgr=stream.read()
            if not ok or list(bgr.shape[:2])!=[h,w]:raise ValueError('Cannot decode the requested frame')
            if f<lo:continue
            x,y=rows[f]
            left=max(0,min(w-dx,round(x*w-dx/2)))
            top=max(0,min(h-dy,round(y*h-dy/2)))
            pix=bgr[top:top+dy,left:left+dx,::-1].copy()
            i=f-lo
            result.paste(Image.fromarray(pix),((i%n)*(dx+2),(i//n)*(dy+2)))
            cells.append(dict(frame=f,xy=rows[f],crop_px=[left,top,dx,dy]))
    finally:stream.release()
    return result,dict(movie_sha256=check['sha256'],subject=subject,index=index,columns=n,
                       cv2=cv2.__version__,decoder=DECODER,cells=cells)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('folder',type=Path)
    p.add_argument('movie')
    p.add_argument('out',type=Path,help='New path ending in .png')
    p.add_argument('subject',choices=['wing','lamp','hotspot'])
    p.add_argument('first',type=int)
    p.add_argument('last',type=int)
    p.add_argument('--columns',type=int,default=4)
    p.add_argument('--size',type=int,nargs=2,default=[144,144])
    p.add_argument('--track',type=Path)
    p.add_argument('--index',type=int,default=0)
    a=p.parse_args()
    if a.out.suffix!='.png':p.error('Use PNG')
    if a.subject!='hotspot' and not a.track:p.error('Use a verified subject JSON file')
    if a.out.exists() or a.out.with_suffix('.json').exists():raise FileExistsError(a.out)
    img,meta=strip(a.folder,a.movie,a.subject,a.first,a.last,a.columns,a.size,a.track,a.index)
    with a.out.open('xb') as fp:img.save(fp,format='PNG')
    with a.out.with_suffix('.json').open('x') as fp:print(json.dumps(meta,indent=2),file=fp)
