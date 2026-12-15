"""Compare the two bridge pilots at the same frame, lens, exposure and surface, with optional RGB crops."""
import argparse,json,hashlib
from pathlib import Path
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
PILOTS=ROOT/'evidence/motion/pilots'
FRAMES=[80,88,95,103]
ROI=(680,191,870,391)
KEYS='camera eye rotation lens shift frame size exposure view look samples seed bounces denoise engine device'.split()


def records(project):
    path=PILOTS/project/'source'/'frames.jsonl'
    return {r['frame']:r for r in (json.loads(s) for s in path.read_text().splitlines())}


def compare(output=None,rgb=None):
    labels=['J70','J82']
    rows=[records(name) for name in labels]
    indices=sorted(set(rows[0])&set(rows[1]))
    if indices!=list(range(80,104)):raise ValueError('Changed common interval')
    for i in indices:
        mismatch=[key for key in KEYS if rows[0][i][key]!=rows[1][i][key]]
        if mismatch:raise ValueError((i,mismatch))
    report=dict(frames=indices,identical_fields=KEYS,box_xyxy=ROI,samples=FRAMES,measurements={})
    for edition in ('source','R04'):
        subjects=[]
        for name in labels:
            folder=PILOTS/name
            if edition=='source':folder=folder/edition
            log=json.loads((folder/'light'/'patches.json').read_text())
            if log['reference_frame']!=103 or log['movie']!=json.loads((folder/'check.json').read_text())['sha256']:
                raise ValueError('Wrong reference')
            subjects.append(log)
        readings=[]
        for a,b in zip(*(log['surfaces'] for log in subjects),strict=True):
            if (a['xy'],a['object'],a['position'])!=(b['xy'],b['object'],b['position']):
                raise ValueError('Surface moved')
            row=dict(xy=a['xy'],object=a['object'])
            for name,r,log in zip(labels,(a,b),subjects):
                values=[r['luma'][i-log['first_frame']] for i in indices]
                if None in values:raise ValueError('Surface not measured')
                row[name]=dict(at84=values[4],at103=values[-1],min=min(values),max=max(values),
                               span=round(max(values)-min(values),4))
            readings.append(row)
        report['measurements'][edition]=readings
    if output:output.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    if rgb:
        w,h=ROI[2]-ROI[0],ROI[3]-ROI[1]
        sheet=Image.new('RGB',((w+2)*4,(h+2)*2),'#d4d3cc')
        for k,project in enumerate(labels):
            for j,frame in enumerate(FRAMES):
                rec=rows[k][frame]
                path=ROOT/'build'/('reel-'+project)/rec['image']
                if hashlib.sha256(path.read_bytes()).hexdigest()!=rec['sha256']:raise ValueError(path)
                with Image.open(path) as im:
                    sheet.paste(im.convert('RGB').crop(ROI),(1+j*(w+2),1+k*(h+2)))
        sheet.save(rgb)
    for row in report['measurements']['R04']:print(row['xy'],row['J70']['span'],row['J82']['span'])


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--output',type=Path)
    p.add_argument('--rgb',type=Path)
    compare(**vars(p.parse_args()))
