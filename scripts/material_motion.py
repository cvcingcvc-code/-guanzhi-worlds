"""Reproject reference hits across a verified moving camera and inspect local shimmer.
Track a point, not a UV patch. Moving light, snow, occlusion and grazing specular
reflections can change a patch even with a stable material. Keep original pixels for review.
"""
import argparse,json,hashlib
from pathlib import Path
import numpy as np
import cv2
from bt709 import Reader,DECODER
from PIL import Image
from aisle import project


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def audit(folder,rig,anchors,out,side=80):
    load=lambda p:json.loads(p.read_text())
    meta=load(folder/'run.json')
    check=load(folder/'check.json')
    picks=load(anchors)
    track=load(rig)
    log={r['frame']:r for r in map(json.loads,(folder/'frames.jsonl').read_text().splitlines())}
    clip=folder/check['video']
    if (digest(clip)!=check['sha256'] or digest(rig)!=check['track_sha256']
        or picks['asset']!=meta['input_sha256'] or track['sha256']!=picks['asset']
        or picks['size']!=meta['size'] or track['camera']!=meta['camera']):
        raise ValueError('Mismatched video, track, camera or resolution')
    reference=picks['frame']
    if 'finishing' in meta:
        receipt=load(folder/'receipt.json')
        if receipt['print_receipts']!=digest(folder/'frames.jsonl') or receipt['movies'][-1]['sha256']!=check['sha256']:
            raise ValueError('Verify the source and presentation copies first')
        original=log[reference]['source_png']
    else:original=log[reference]['sha256']
    if picks['image']!=original:raise ValueError('Incorrect reference frame')
    if any(max(map(abs,r['shift']))>1.e-6 for r in log.values()):raise ValueError('Only centred cameras')
    points=picks['points']
    if any(not v.get('hit') or v.get('hidden_render') for v in points):raise ValueError('Choose visible hits')
    world=np.array([v['position'] for v in points])
    poses={v['frame']:v for v in track['trajectory']}
    frames=list(range(check['first_frame'],check['first_frame']+check['count']))
    w,h=meta['size']
    centres={f:project(poses[f],world)*[w,h]-.5 for f in frames}
    diff=np.abs(centres[reference]-np.array([v['xy'] for v in points]))
    if diff.max()>.06:raise ValueError(('Bad projection',diff.max()))
    if min(w,h)<side or len(frames)<4:raise ValueError('Incomplete shot')
    lumas=np.full((len(frames),len(points)),np.nan)
    details=[{} for p in points]
    cv2.setNumThreads(2)
    stream=Reader(clip,len(frames))
    try:
        for i,f in enumerate(frames):
            ok,image=stream.read()
            if not ok or list(image.shape[:2])!=[h,w]:raise ValueError('Bad frame')
            for j,(x,y) in enumerate(centres[f]):
                if min(x,y,w-1-x,h-1-y)<5:continue
                # Bilinear sampling only for the estimate. The contact proof is unscaled.
                rgb=cv2.getRectSubPix(image,(9,9),(float(x),float(y)),patchType=cv2.CV_32F)
                lumas[i,j]=np.mean(rgb,axis=(0,1))@np.array([.0722,.7152,.2126])
                a=max(0,min(int(round(x))-side//2,w-side))
                b=max(0,min(int(round(y))-side//2,h-side))
                details[j][f]=(image[b:b+side,a:a+side,::-1].copy(),[a,b])
    finally:stream.release()
    n=min(len(frames),8)
    sheet=Image.new('RGB',((side+2)*n-2,(side+2)*len(points)-2),(20,20,20))
    tags=[]
    for j,v in enumerate(points):
        data=lumas[:,j]
        err=np.abs(data[1:-1]-.5*(data[:-2]+data[2:]))
        keep=err[np.isfinite(err)]
        if not len(keep):raise ValueError('Hit never in frame for three consecutive samples')
        i=int(np.nanargmax(err))+1
        start=max(0,min(len(frames)-n,i-n//2))
        cells=[]
        for k,f in enumerate(frames[start:start+n]):
            if f in details[j]:
                arr,xy=details[j][f]
                sheet.paste(Image.fromarray(arr),(k*(side+2),j*(side+2)))
                cells.append(dict(frame=f,xy=xy,centre=centres[f][j].round(3).tolist()))
        entries=dict(xy=v['xy'],object=v['object'],material=v.get('material',''),position=v['position'],
                measured=int(np.isfinite(data).sum()),peak_frame=frames[i],
                median=round(float(np.median(keep)),4),p95=round(float(np.percentile(keep,95)),4),
                peak=round(float(keep.max()),4),cells=cells,
                luma=[round(float(val),3) if np.isfinite(val) else None for val in data])
        tags.append(entries)
        print(entries['material'],entries['measured'],entries['p95'],entries['peak_frame'],entries['peak'])
    out.mkdir(parents=True,exist_ok=False)
    sheet.save(out/'patches.png')
    report=dict(movie=check['sha256'],camera=check['track_sha256'],reference=picks['image'],anchors=digest(anchors),
                reference_frame=reference,first_frame=frames[0],frame_count=len(frames),crop_width=side,
                maximum_reprojection_error_px=float(diff.max()),opencv=cv2.__version__,decoder=DECODER,
                measure='Absolute difference of mean 709 luma in a moving 9x9 pixel window and the mean of its two temporal neighbours. Code values, 0 to 255.',
                limits='No occlusion rejection. Weather, camera parallax, moving shadows, compression and specular highlights contribute.',
                surfaces=tags)
    (out/'patches.json').write_text(json.dumps(report,ensure_ascii=False,allow_nan=False)+'\n')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for key in ['folder','rig','anchors','out']:parser.add_argument(key,type=Path)
    opts=parser.parse_args()
    audit(opts.folder,opts.rig,opts.anchors,opts.out)
