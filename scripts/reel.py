"""Cut the collection in true frame order. No interpolation, replacement shots or timing changes."""
import argparse
import json
from pathlib import Path
import subprocess
import tempfile

import numpy as np
from PIL import Image
from present import sha,probe,decode,output,save
from film_titles import DIMS,TOTAL,CUT,composite,marks
from soundscape import measure,HZ,FPS

BOOK=Path('showcase/films')
ROLL=[('A','S85','T05'),('B','S55','T04'),('C','S82','T02'),
      ('J90','J90','R02'),('J134','J134','R04'),('J133','J133','R02')]
CARD=CUT*len(ROLL)
MUSIC=BOOK/'soundtrack/wind.flac'


def read(path):
    return json.loads(path.read_text())


def timeline(closing):
    begin=5*CUT if closing else 0
    edits=[('J56','J56','R02')] if closing else ROLL
    info=marks()
    info.update(start=begin,stop=TOTAL,frames=TOTAL-begin,
           trial=closing,shots=info['shots'][5:] if closing else info['shots'],film_script=sha(__file__))
    for shot,(label,project,grade) in zip(info['shots'],edits):
        src=BOOK/label
        data=read(src/'check.json')
        batch=read(src/'receipt.json')
        original=read(src/'source/run.json')
        if (original['input_sha256']!=read(Path('docs/snapshots')/(project+'.json'))['sha256'] or
            batch['profile']!=grade or data['sha256']!=sha(src/data['video']) or
            batch['movies'][-1]['sha256']!=data['sha256'] or batch['print_receipts']!=sha(src/'frames.jsonl') or
            data['count']!=CUT or data['fps']!=FPS or data['timestamps']!='exact' or data['first_frame']!=1
            or batch['distinct_input_images']!=CUT or tuple(original['size'])!=DIMS):
            raise ValueError('Invalid take '+label)
        shot.update(id=label,project=project,grade=grade,take_sha256=data['sha256'],log=sha(src/'frames.jsonl'),
                    source_sha256=original['input_sha256'],movie=data['video'])
    music=read(MUSIC.with_suffix('.json'))
    if (music['sha256']!=sha(MUSIC) or music['hz']!=HZ or music['fps']!=FPS or music['per_channel']*FPS!=TOTAL*HZ):
        raise ValueError('Use the measured soundtrack')
    info['soundtrack']=music['sha256']
    info['audio_start_sample']=begin*HZ//FPS
    return info


def image_stream(shot,work):
    folder=BOOK/shot['id']
    if work is None:
        for rgb in decode(folder/shot['movie'],DIMS,CUT):
            yield Image.fromarray(rgb)
        return
    src=work/('graded-'+shot['id'])
    if sha(src/'frames.jsonl')!=shot['log']:raise ValueError('Missing input receipt '+str(src))
    rows=[json.loads(s) for s in (src/'frames.jsonl').read_text().splitlines()]
    if len(rows)!=CUT:raise ValueError('Need complete graded images')
    for i,row in enumerate(rows,1):
        png=src/row['image']
        if row['frame']!=i or sha(png)!=row['sha256'] or tuple(row['size'])!=DIMS:
            raise ValueError('Changed frame '+str(png))
        with Image.open(png) as im:yield im.convert('RGB')


def reel(plan,work):
    for shot in plan['shots']:
        for i,image in enumerate(image_stream(shot,work)):
            f=shot['cut']+i
            yield f,composite(image,f)
    for f in range(CARD,TOTAL):yield f,composite(None,f)


def audio_read(file):
    samples=subprocess.check_output(['ffmpeg','-v','error','-i',str(file),'-vn','-c:a','pcm_f32le','-f','f32le','pipe:1'])
    pcm=np.frombuffer(samples,dtype='<f4').reshape(-1,2)
    if not np.isfinite(pcm).all() or abs(pcm).max()>.9999:raise ValueError('Invalid audio')
    return pcm


def sound_check(movie,plan):
    offset=plan['audio_start_sample']
    original=audio_read(MUSIC)[offset:]
    a=audio_read(movie)
    extra=len(a)-len(original)
    if not 0<=extra<1024:raise ValueError(('AAC padding',extra))
    a=a[:len(original)]
    if len(a)!=plan['frames']*HZ//FPS:raise ValueError('Sample length')
    levels=measure(a)
    if levels['tp']> -1. or not -25<=levels['i']<=-16:raise ValueError('Check AAC gain '+str(levels))
    compare=[]
    for k in range(0,len(a),HZ):
        ref=original[k:k+HZ].mean(axis=1)
        current=a[k:k+HZ].mean(axis=1)
        # To detect slip in either direction, pad to at least twice one second.
        corr=np.fft.irfft(np.fft.rfft(current,131072)*np.conj(np.fft.rfft(ref,131072)),131072)
        lag=int(corr.argmax())
        if lag>=65536:lag-=131072
        sim=float(np.corrcoef(ref,current)[0,1])
        compare.append(dict(second=k//HZ,delay_samples=lag,correlation=round(sim,7)))
        if abs(lag)>1 or sim<.93:raise ValueError(('Sync or decode',compare[-1]))
    return dict(loudness=levels,decoded_per_channel=len(a)+extra,encoder_padding=extra,score_start=offset,
                checks=compare,method='AAC and original independently decoded, unshifted mono correlation and cross-correlation lag in each second')


def thumbnail(im):
    return np.asarray(im.resize((160,90),Image.Resampling.BOX),dtype=np.uint8)


def inspect(movie,plan,guide,folder):
    report=probe(movie,plan['frames'],FPS,DIMS,audio=True)
    report.update(score=sound_check(movie,plan))
    key=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v','-of','json',
        '-show_entries','frame=key_frame',str(movie)]))['frames']
    required=[shot['cut']-plan['start'] for shot in plan['shots']]+[CARD-plan['start']]
    if not all(key[i]['key_frame'] for i in required):raise ValueError('Missing cut I-frame')
    report['cuts_zero_based']=required
    report['all_cuts_keyframes']=True
    stats=[]
    prior=None
    items=[f+q for f in required[:-1] for q in (0,47,125,167)]
    items.extend([required[-1]+j for j in (0,12,45,71)])
    sheet=Image.new('RGB',(4*291,(len(items)//4)*165),'#161d1f')
    for i,rgb in enumerate(decode(movie,DIMS,report['count'])):
        image=Image.fromarray(rgb)
        if i in items:
            slot=items.index(i)
            sheet.paste(image.resize((288,162),Image.Resampling.LANCZOS),(slot%4*291,slot//4*165))
        absolute=i+plan['start']
        current=thumbnail(image).astype('int16')
        err=np.abs(current-guide[i])
        delta=None if prior is None else float(np.mean(np.abs(current-prior)))
        if absolute<CARD and delta==0:raise ValueError('Repeated motion frame '+str(i))
        if err.mean()>4.:raise ValueError(('Colour, order or scale',i,err.mean()))
        stats.append(dict(frame=i,original_index=absolute,abs_mean=round(float(err.mean()),5),
                         p99=round(float(np.percentile(err,99)),3),max=int(err.max()),
                         changed=None if delta is None else round(delta,5)))
        prior=current
    sheet.save(folder/'sequence.jpg',quality=95,subsampling=0)
    save(folder/'comparison.json',dict(method='160x90 box average per RGB channel before and after encoding. Title plate may hold or fade.',
                      contact_zero_based=items,rows=stats))
    report.update(comparison=sha(folder/'comparison.json'),source_plan=sha(folder/'plan.json'),
                  max_frame_mean_difference=max(s['abs_mean'] for s in stats),
                  min_motion_change=min(s['changed'] for s in stats[1:] if s['original_index']<CARD))
    return report


def main(out,work,closing,crf):
    plan=timeline(closing)
    plan.update(quality=crf,source='graded camera PNGs' if work else 'individually verified H.264 cuts',
                ffmpeg=subprocess.check_output(['ffmpeg','-version'],text=True).splitlines()[0])
    out.mkdir(parents=True,exist_ok=False)
    dest=out/('ending.mp4' if closing else 'guanzhi.mp4')
    cuts=[s['cut']-plan['start'] for s in plan['shots']]+[CARD-plan['start']]
    guide=[]
    with tempfile.TemporaryDirectory(dir='build') as tmp:
        video=Path(tmp)/'cut.mp4'
        with output(video,DIMS,crf=crf,keyframes=cuts) as (buf,params):
            for index,(f,im) in enumerate(reel(plan,work)):
                if f!=plan['start']+index:raise ValueError('Missing frame')
                guide.append(thumbnail(im))
                buf.write(im.tobytes())
                if index in cuts or index%84==0:print('frame',index,'of',plan['frames'],flush=True)
        if len(guide)!=plan['frames']:raise ValueError('Unexpected length')
        plan['encoder']=params[:-1]+['{video}']
        mux=['ffmpeg','-v','error','-nostdin','-n','-i',str(video),'-i',str(MUSIC),
             '-map','0:v:0','-map','1:a:0','-af',f"atrim=start_sample={plan['audio_start_sample']},asetpts=PTS-STARTPTS",
             '-c:v','copy','-c:a','aac','-b:a','192k','-ar','48000','-ac','2','-movflags','+faststart',str(dest)]
        subprocess.run(mux,check=True)
        plan['mux']=[p if p!=str(video) else '{video}' for p in mux]
    save(out/'plan.json',plan)
    report=inspect(dest,plan,guide,out)
    save(out/'check.json',report)
    print(dest,report['count'],report['bytes'],report['max_frame_mean_difference'],report['score']['loudness'])


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out',type=Path)
    cli.add_argument('--work',type=Path,help='Use original graded PNGs under WORK/graded-{shot}. Default is a new distribution encode from verified clips.')
    cli.add_argument('--closing',action='store_true',help='Internal J56 cut and end-plate rehearsal only')
    cli.add_argument('--crf',type=int,default=17,choices=range(14,19))
    main(**vars(cli.parse_args()))
