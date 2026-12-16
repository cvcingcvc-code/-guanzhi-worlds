"""Compare two bridge pilots and optionally the final shot at the same frame, lens, exposure and surface, with optional RGB crops."""
import argparse,json,hashlib
from pathlib import Path
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
PILOTS=ROOT/'evidence/motion/pilots'
FRAMES=[80,88,95,103]
ROI=(680,191,870,391)
KEYS='camera eye rotation lens shift frame size exposure view look samples seed bounces denoise engine device'.split()


def reel(name):
    return (ROOT/'showcase/films' if name=='J134' else PILOTS)/name


def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def records(project):
    path=reel(project)/'source'/'frames.jsonl'
    receipt=json.loads((reel(project)/'receipt.json').read_text())
    if (receipt['original_receipts']!=digest(path) or receipt['profile']!='R04'
        or receipt['print_receipts']!=digest(reel(project)/'frames.jsonl')):
        raise ValueError('Different timing or grade '+project)
    return {r['frame']:r for r in (json.loads(s) for s in path.read_text().splitlines())}


def compare(output=None,rgb=None,final=False):
    labels=['J70','J82']+(['J134'] if final else [])
    rows=[records(name) for name in labels]
    indices=sorted(set.intersection(*(set(row) for row in rows)))
    if indices!=list(range(80,104)):raise ValueError('Changed common interval')
    for i in indices:
        mismatch=[key for key in KEYS if any(rows[0][i][key]!=r[i][key] for r in rows[1:])]
        if mismatch:raise ValueError((i,mismatch))
    report=dict(frames=indices,identical_fields=KEYS,box_xyxy=ROI,samples=FRAMES,measurements={})
    for edition in ('source','R04'):
        subjects=[]
        for name in labels:
            folder=reel(name)
            if edition=='source':folder=folder/edition
            log=json.loads((folder/'light'/'patches.json').read_text())
            meta=json.loads((folder/'check.json').read_text())
            if (log['reference_frame']!=103 or log['movie']!=meta['sha256']
                or log['movie']!=digest(folder/meta['video']) or log['camera']!=meta['track_sha256']
                or log['first_frame']!=meta['first_frame'] or log['frame_count']!=meta['count']
                or any(not log['first_frame']<=i<log['first_frame']+log['frame_count'] for i in indices)):
                raise ValueError('Wrong take')
            if len(log['surfaces'])!=6:
                raise ValueError('Wrong reference')
            subjects.append(log)
        readings=[]
        for points in zip(*(log['surfaces'] for log in subjects),strict=True):
            a=points[0]
            if any(p[k]!=a[k] for p in points[1:] for k in ('xy','object','position')):
                raise ValueError('Surface moved')
            row=dict(xy=a['xy'],object=a['object'])
            for name,r,log in zip(labels,points,subjects,strict=True):
                values=[r['luma'][i-log['first_frame']] for i in indices]
                if None in values:raise ValueError('Surface not measured')
                row[name]=dict(at84=values[4],at103=values[-1],min=min(values),max=max(values),
                               span=round(max(values)-min(values),4))
            readings.append(row)
        report['measurements'][edition]=readings
    if output:output.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    if rgb:
        w,h=ROI[2]-ROI[0],ROI[3]-ROI[1]
        sheet=Image.new('RGB',((w+2)*4,(h+2)*len(labels)),'#d4d3cc')
        for k,project in enumerate(labels):
            for j,frame in enumerate(FRAMES):
                rec=rows[k][frame]
                path=ROOT/'build'/('reel-'+project)/rec['image']
                if hashlib.sha256(path.read_bytes()).hexdigest()!=rec['sha256']:raise ValueError(path)
                with Image.open(path) as im:
                    sheet.paste(im.convert('RGB').crop(ROI),(1+j*(w+2),1+k*(h+2)))
        sheet.save(rgb)
    for row in report['measurements']['R04']:print(row['xy'],*(row[k]['span'] for k in labels))


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--output',type=Path)
    p.add_argument('--rgb',type=Path)
    p.add_argument('--final',action='store_true',help='Include the issued J134 movie and its matched light probes')
    compare(**vars(p.parse_args()))
