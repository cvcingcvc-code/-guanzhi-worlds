"""Measure the actual two stationary spans in a pair of H.264 assemblies."""
from pathlib import Path
import argparse,json,subprocess
from PIL import Image
import numpy as np
from present import sha,save,decode,probe


def inspect(folder):
    logged=json.loads((folder/'check.json').read_text())
    path=folder/logged['video']
    size=[logged['stream'][k] for k in ('width','height')]
    info=probe(path,48,expected_size=size)
    if info['sha256']!=logged['sha256']:raise ValueError('Changed film')
    marks=json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json','-select_streams','v:0',
                                      '-show_entries','frame=key_frame',str(path)]))['frames']
    raw=[v for k,v in enumerate(decode(path,size,48),1) if k in (1,7,42,43,48)]
    def gap(a,b):
        diff=np.abs(b.astype('int16')-a)
        return dict(mean=round(float(diff.mean()),6),peak=int(diff.max()),changed_pixels=int(diff.any(2).sum()))
    report=dict(sha256=info['sha256'],bytes=info['bytes'],first_to_seventh=gap(*raw[:2]),
                stop_to_next=gap(*raw[2:4]),stop_to_last=gap(raw[2],raw[-1]),
                keys=[k+1 for k,v in enumerate(marks) if v['key_frame']])
    return report,raw,sha(folder/'frames.jsonl')


def check(before,after,output):
    old,a,ref=inspect(before)
    new,b,test=inspect(after)
    if ref!=test:raise ValueError('Different sources')
    output.mkdir(exist_ok=False,parents=True)
    d=np.max(np.abs(a[2].astype('int16')-a[3]),axis=2)
    y,x=np.unravel_index(d.argmax(),d.shape)
    x=int(np.clip(x-94,0,d.shape[1]-188))
    y=int(np.clip(y-72,0,d.shape[0]-144))
    sheet=Image.new('RGB',(188*3,144*2))
    for i,set_ in enumerate([a,b]):
        for j,k in enumerate([2,3,4]):
            sheet.paste(Image.fromarray(set_[k][y:y+144,x:x+188]),(j*188,i*144))
    sheet.resize((sheet.width*2,sheet.height*2),Image.Resampling.NEAREST).save(output/'stop.png')
    save(output/'check.json',dict(frames_sha256=ref,previous=old,current=new,crop=[x,y,188,144],
                                  grid=[42,43,48],scale=2,locate='peak RGB change between previous frames 42 and 43'))
    print(old,new)


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    for name in ['before','after','output']:ap.add_argument(name,type=Path)
    check(**vars(ap.parse_args()))
