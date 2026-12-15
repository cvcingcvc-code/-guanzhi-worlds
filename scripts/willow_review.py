"""Compare the two compositing paths using the very same tracking field and Cycles samples."""
import argparse
import json
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
from audit_frames import inspect
from present import save,sha


def study(folder,result):
    rows=inspect(folder)
    frames=sorted(set(r['frame'] for r in rows))
    if frames!=list(range(151,159)) or any(r['size']!=[448,192] or r['samples']!=12 for r in rows):
        raise ValueError('Use twelve samples at full pixel size over 151..158')
    meta=json.loads((folder/'run.json').read_text())
    if meta['rect']!=[320,0,448,192] or meta['width']!=1280 or meta['camera']!='J-stern':
        raise ValueError('Wrong framing')
    cv2.setNumThreads(1)
    cv2.ocl.setUseOpenCL(False)
    src={r['image'][:-9]:{} for r in rows}
    for row in rows:
        file=folder/row['image']
        src[row['image'][:-9]][row['frame']]=cv2.imread(str(file))
    if any(sorted(seq)!=frames for seq in src.values()):raise ValueError('Missing channel')
    x,y,w,h=(112,0,224,128)
    grid=np.stack(np.meshgrid(np.arange(448),np.arange(192)),axis=-1).astype('float32')
    dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    luma=lambda im:cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
    keys=['old','weighted']
    clean={i:luma(img) for i,img in src['clean'].items()}
    metrics={k:[] for k in keys}
    for i in frames[1:-1]:
        glides={j:grid+dis.calc(clean[i],clean[j],None) for j in [i-1,i+1]}
        for key in keys:
            shot=src[key]
            a,b=[cv2.remap(luma(shot[j]),glides[j],None,cv2.INTER_LINEAR,
                                       borderMode=cv2.BORDER_REPLICATE).astype('float32') for j in glides]
            residual=np.abs(luma(shot[i])-.5*(a+b))[y+8:y+h-8,x+8:x+w-8]
            metrics[key].append(dict(frame=i,mean=float(residual.mean()),p95=float(np.percentile(residual,95)),
                          over25=int((residual>25).sum()),count=int(residual.size)))
    result.mkdir(exist_ok=False)
    report=dict(method='DIS medium on the common ungraded camera pass without atmosphere. Apply the same vectors to both composites, then measure OpenCV grayscale deltas against two aligned neighbours. Exclude 8 pixels on each edge.',
                limits='Sensitive to occlusion, parallax, blur and wind. Does not estimate the full motion picture.',
                input_log=sha(folder/'frames.jsonl'),origin=[320+x,y],dimensions=[w,h],frames=frames,opencv=cv2.__version__,
                composites=metrics,summary={})
    for key in keys:
        plate=Image.new('RGB',(w*4+6,2*h+2),'#20201f')
        for j,i in enumerate(frames):
            rgb=src[key][i][y:y+h,x:x+w,::-1]
            plate.paste(Image.fromarray(rgb),((j%4)*(w+2),(j//4)*(h+2)))
        path=result/(key+'.png')
        plate.save(path)
        entries=metrics[key]
        score=dict(median_mean=float(np.median([r['mean'] for r in entries])),
                   worst_mean=max(r['mean'] for r in entries),
                   fraction_gt25=sum(r['over25'] for r in entries)/sum(r['count'] for r in entries),
                   sheet=sha(path))
        report['summary'][key]=score
        print(key,score)
    save(result/'tracking.json',report)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder',type=Path)
    cli.add_argument('result',type=Path)
    study(**vars(cli.parse_args()))
