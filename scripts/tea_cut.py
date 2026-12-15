"""Track visible focus landmarks across the cloud/runner cut, preserving native pixels for review."""
import argparse,json,hashlib
from pathlib import Path
from PIL import Image
import cv2
import numpy as np
from present import save,sha
from restore import catalog


def frames(paths):
    project,=catalog()['J90']
    ids=range(96,131)
    rows={}
    for folder in paths:
        if json.loads((folder/'run.json').read_text())['input_sha256']!=project['sha256']:
            raise ValueError('Different project')
        for line in (folder/'frames.jsonl').read_text().splitlines():
            record=json.loads(line)
            k=record['frame']
            if k not in ids:continue
            if (k in rows or record['camera']!='J-after' or record['size']!=[1280,720] or
                record['samples']!=12 or record['bounces']!=3):
                raise ValueError(k)
            path=folder/record['image']
            if record['sha256']!=sha(path):raise ValueError(path)
            rows[k]=(record,path)
    if sorted(rows)!=list(ids):raise ValueError('Expected 35 frames')
    return rows,project['sha256']


def panel(paths,out):
    items,original=frames(paths)
    focus=Path('evidence/jiangnan/J90/qa/focus.json')
    station=json.loads(focus.read_text())
    if station['project']!=original or station['pull']!=[92,129]:raise ValueError('Different lens')
    index={r['frame']:r for r in station['frames']}
    frames_to_show=[96,102,106,111,116,118,119,120,121,125,129,130]
    # Rectangles are fixed around each projected world landmark. No optical alignment.
    places={'lid':(-78,-50,156,104),'tea':(-81,-67,162,106),'lamp':(-65,-49,130,108)}
    chart=Image.new('RGB',(len(frames_to_show)*166-4,3*112-4),'#182324')
    series=[]
    cv2.setNumThreads(1)
    cv2.ocl.setUseOpenCL(False)
    for k,(record,path) in sorted(items.items()):
        with Image.open(path) as src:im=src.convert('RGB')
        y=np.array(im.convert('L'))
        data=dict(frame=k,source_rgb=hashlib.sha256(im.tobytes()).hexdigest(),
                  mean_y=float(y.mean()),focus_m=index[k]['focus_m'],regions={})
        for n,(key,(dx,dy,w,h)) in enumerate(places.items()):
            x0,y0=index[k][key]
            x,y1=round(1280*x0)+dx,round(720*y0)+dy
            if min(x,y1,1280-x-w,720-y1-h)<0:raise ValueError('Crop')
            part=y[y1:y1+h,x:x+w]
            # Luma contrast at a one-pixel scale, only a locator. The lamp emerges from behind the arch.
            rms=float(np.std(part.astype(np.float32)-cv2.GaussianBlur(part.astype(np.float32),(5,5),1.)))
            data['regions'][key]=dict(xywh=[x,y1,w,h],highpass_std=rms,
                                      estimated_diameter_px=index[k].get(key+'_blur_px'))
            if k in frames_to_show:
                chart.paste(im.crop((x,y1,x+w,y1+h)),(166*frames_to_show.index(k)+(162-w)//2,n*112+(108-h)//2))
        series.append(data)
    out.mkdir(parents=True,exist_ok=False)
    chart.save(out/'pull.png')
    save(out/'frames.json',dict(project=original,tracking=sha(focus),ranges=[96,130],selected=frames_to_show,
        rows=list(places),native_px=sha(out/'pull.png'),series=series,
        method='Unscaled, ungraded RGB. The focal distance and centre projections use the saved lens and scene. '
               'Standard deviation of luma minus a 5x5 Gaussian (sigma one) varies with both sharpness and subject content.'))
    for v in series:
        if v['frame'] in frames_to_show:
            print(v['frame'],round(v['focus_m'],3),round(v['mean_y'],3),*[round(p['highpass_std'],2) for p in v['regions'].values()])


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('out',type=Path)
    parser.add_argument('paths',type=Path,nargs='+')
    args=parser.parse_args()
    panel(args.paths,args.out)
