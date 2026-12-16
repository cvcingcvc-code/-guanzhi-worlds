"""Test a tracked peak in the stair material by changing only the airborne rain at the same time."""
import argparse
import json
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
from studio import ROOT,sha,bpy,reopen,capture


def read(path):
    return json.loads(path.read_bytes())


def test(folder,out):
    project=ROOT/'checkpoints/J133.blend'
    original=ROOT/'showcase/films/J133/source'
    run=read(original/'run.json')
    if sha(project)!=run['input_sha256'] or read(folder/'run.json')['input_sha256']!=run['input_sha256']:
        raise ValueError('Project changed')
    measurement=original/'surfaces/patches.json'
    target=next(r for r in read(measurement)['surfaces'] if r['object']=='东3 · 街 · 踏垛')
    peak=target['peak_frame']
    assert peak==105
    centre=next(c['centre'] for c in target['cells'] if c['frame']==peak)
    receipts={r['frame']:r for r in map(json.loads,(original/'frames.jsonl').read_text().splitlines())}
    row=receipts[peak]
    assert row['size']==[1280,720]
    out=out.resolve()
    out.mkdir(parents=True,exist_ok=False)
    sc=reopen(project)
    sc.frame_set(peak)
    r=sc.render
    r.resolution_x,r.resolution_y=row['size']
    sc.cycles.samples=row['samples']
    sc.cycles.max_bounces=row['bounces']
    r.use_persistent_data=True
    r.use_border=r.use_crop_to_border=True
    x,y,w,h=crop=(1120,360,160,216)
    r.border_min_x=x/1280.
    r.border_max_x=(x+w)/1280.
    r.border_min_y=1.-(y+h)/720.
    r.border_max_y=1.-y/720.
    traces=[obj for obj in sc.objects if obj.get('air_effect') and obj.name.startswith('余雨') and not obj.hide_render]
    if not traces:raise ValueError('No airborne rain')
    records={}
    with (out/'frames.jsonl').open('x') as log:
        for k,hide in [('wet',False),('hidden',True)]:
            for obj in traces:obj.hide_render=hide
            bpy.context.view_layer.update()
            capture(sc,out,k,log,crop=crop)
            records[k]=cv2.imread(str(out/(k+'.png')))
    for record in map(json.loads,(out/'frames.jsonl').read_text().splitlines()):
        for key in ['eye','rotation','camera','lens','exposure','samples','seed','bounces','frame','look','view']:
            if record[key]!=row[key]:raise ValueError('Source mismatch '+key)
    five=[]
    files={}
    for f in range(peak-2,peak+3):
        path=folder/receipts[f]['image']
        data=cv2.imread(str(path))
        assert sha(path)==receipts[f]['sha256']
        files[f]=sha(path)
        five.append(data[y:y+h,x:x+w].copy())
    records['full']=five[2]
    def luma(bgr):
        sampled=cv2.getRectSubPix(bgr,(9,9),(centre[0]-x,centre[1]-y),patchType=cv2.CV_32F)
        return float(np.mean(sampled,axis=(0,1))@np.array([.0722,.7152,.2126]))
    diff=cv2.absdiff(records['wet'],records['hidden'])
    cv2.imwrite(str(out/'difference.png'),cv2.multiply(diff,(4,4,4,0)))
    report=dict(asset=sha(project),blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),crop=crop,
                source=sha(measurement),frame=peak,pixel=centre,streaks=[ob.name for ob in traces],
                motion_blur=r.use_motion_blur,files=files,display_neighbours=target['luma'][peak-3:peak+2],
                rgb_luma_9x9={k:luma(v) for k,v in records.items()},wet_vs_full_mean=float(cv2.absdiff(records['wet'],records['full']).mean()),
                changed_gt10=int(np.sum(diff.max(axis=2)>10)),diff_peak=int(diff.max()))
    # Top row is the five archived frames. Bottom row gives the complete source, both
    # controls, and their absolute difference at 4x. Keep the final cell empty.
    sheet=Image.new('RGB',(w*5,h*2+4),'#172426')
    for i,im in enumerate(five+list(records[k] for k in ['full','wet','hidden'])+[cv2.imread(str(out/'difference.png'))]):
        sheet.paste(Image.fromarray(im[:,:,::-1]),((i%5)*w,(i//5)*(h+4)))
    sheet.save(out/'step.png')
    report.update(difference_sha256=sha(out/'difference.png'),comparison_sha256=sha(out/'step.png'))
    (out/'run.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    print(report['rgb_luma_9x9'],report['changed_gt10'],report['diff_peak'])


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('input',type=Path)
    p.add_argument('out',type=Path)
    a=p.parse_args()
    test(a.input,a.out)
