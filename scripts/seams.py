"""Audit both sides of every render transfer in a finished moving shot, before and after grading."""
import argparse,json,statistics
from pathlib import Path
from PIL import Image
from present import sha,decode,save
from reassemble import plan


def read(path):
    return json.loads(path.read_text())


def authenticate(name,folder):
    note=plan(name)
    if note['missing'] or note['count']!=168:raise ValueError('All 168 transfer frames are required')
    shots=note['entries']
    src=folder/'source'
    header=read(src/'run.json')
    track=read(folder/'receipt.json')
    if track['count']!=168 or track['original_receipts']!=sha(src/'frames.jsonl') or track['print_receipts']!=sha(folder/'frames.jsonl'):
        raise ValueError('Different print source')
    used={r['frame']:r for r in map(json.loads,(src/'frames.jsonl').read_text().splitlines())}
    for part in shots:
        if header['input_sha256']!=part['asset']:raise ValueError('Incorrect project')
        path=Path('evidence/motion/transfers')/name/str(part['run'])
        original=sorted(map(json.loads,(path/'frames.jsonl').read_text().splitlines()),key=lambda v:v['frame'])
        for row,rgb in zip(original,read(path/'rgb.json')['frames_sha256'],strict=True):
            data=used[row['frame']]
            if (data.get('original_png_sha256',data['sha256'])!=row['sha256'] or
                data.get('rgb_sha256',rgb)!=rgb):
                raise ValueError('Wrong render at frame '+str(row['frame']))
            for key in ('eye','rotation','focus','lens','fstop','exposure','seed','samples','bounces','camera','size'):
                if data[key]!=row[key]:raise ValueError((key,row['frame']))
    return shots


def inspect(folder,starts):
    measure=read(folder/'decode.json')
    movie=read(folder/'check.json')
    video=folder/movie['video']
    if (measure['summary']['sha256']!=movie['sha256'] or sha(video)!=movie['sha256']
        or movie['count']!=168 or movie['timestamps']!='exact'):
        raise ValueError('Unverified movie or timing')
    pairs={row[0]:dict(zip(measure['columns'],row,strict=True)) for row in measure['pairs']}
    flow=read(folder/'flow.json')
    near={r['frame']:r for r in flow['neighbours']}
    if list(pairs)!=list(range(2,169)) or list(near)!=list(range(2,168)):raise ValueError('Timing error')
    cuts=[]
    for f in starts:
        residuals=[near[i] for i in (f-1,f) if i in near]
        strongest=max(residuals,key=lambda r:r['hotspot'])
        x,y=strongest['tile_xy']
        # Same 16x9 search grid and eight-pixel screen margin as flow.py.
        x=round(8+(1280-16)*(x+.5)/16)
        y=round(8+(720-16)*(y+.5)/9)
        u,v=min(1104,max(0,x-88)),min(612,max(0,y-54))
        window=[i for i in range(max(2,f-6),min(169,f+7)) if i not in starts]
        if not window:raise ValueError('No uncut neighbourhood')
        def comparison(key):
            values=[abs(pairs[i][key]) for i in window]
            val=abs(pairs[f][key])
            return dict(pair=val,nearby_median=statistics.median(values),nearby_max=max(values),
                        pairs_greater_in_film=sum(abs(r[key])>val for r in pairs.values()))
        cuts.append(dict(first=f,mean_shift=comparison('mean_shift'),mean_abs_difference=comparison('mad'),
                         fraction=comparison('fraction_gt45'),peak=strongest,box=[u,v,u+176,v+108]))
    keep={i for f in starts for i in range(f-2,f+2)}
    pictures={k:Image.fromarray(img) for k,img in enumerate(decode(video,(1280,720),168),1) if k in keep}
    return dict(movie=movie['sha256'],flow=sha(folder/'flow.json'),decode=sha(folder/'decode.json'),cuts=cuts),pictures


def run(name,out):
    folder=Path('showcase/films')/name
    segments=authenticate(name,folder)
    starts=[s['first'] for s in segments[1:]]
    if not starts or min(starts)<3 or max(starts)>167:raise ValueError('Need two frames on each side')
    raw,a=inspect(folder/'source',starts)
    screened,b=inspect(folder,starts)
    board=Image.new('RGB',(4*180+4,228*len(starts)-8),'#192626')
    for i,(cut,baseline) in enumerate(zip(screened['cuts'],raw['cuts'],strict=True)):
        f=cut['first']
        for k in range(4):
            for j,refs in enumerate([a,b]):
                board.paste(refs[f+k-2].crop(cut['box']),(k*180+8*(k>=2),i*228+j*112))
        stats=cut['mean_shift']
        print(f,'shift',round(stats['pair'],4),'local median',round(stats['nearby_median'],4),
              'delta',round(cut['mean_abs_difference']['pair'],4),'flow',cut['peak']['hotspot'])
    out.mkdir(exist_ok=False,parents=True)
    board.save(out/'cuts.png')
    save(out/'seams.json',dict(project=name,segments=[dict(first=s['first'],last=s['last'],run=s['run'],
        receipt=s['receipt']) for s in segments],source=raw,screened=screened,pixels=sha(out/'cuts.png'),
        method='Each pair of rows spans f-2, f-1 | f, f+1. Above is the ungraded decode, below the graded decode. '
               'Both show the same unscaled 176x108 area centred on the strongest local flow residual in the '
               'graded pair. Adjacent luma change is compared against the six pairs either side excluding joins. '
               'Counts of greater changes use all 167 pairs. Motion, noise, grading and encoding all contribute.'))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('name')
    parser.add_argument('out',type=Path)
    run(**vars(parser.parse_args()))
