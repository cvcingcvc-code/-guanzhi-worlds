"""Compose the two three-part films into a silent 24 s presentation and read every frame back."""
import argparse
import json
from pathlib import Path
import subprocess
import numpy as np
from PIL import Image, __version__
from present import sha, save, output, decode, probe, RATE
from making import (DIMS, SEGMENT, ROOT, SHOW, PAPER, PARTS, STEPS, PROJECTS, sources,
                    TYPE, FACES, compare, parts, surfaces, read)

BOOK = SHOW / 'films'
SECONDS = 24
TOTAL = RATE * SECONDS
STARTS = list(range(0, TOTAL, SEGMENT))


def source_hash(tag):
    return read(ROOT / 'docs/snapshots' / (tag+'.json'))['sha256']


def film(folder, count):
    metadata = read(folder / 'check.json')
    movie = folder / metadata['video']
    if (metadata['sha256'] != sha(movie) or metadata['count'] != count or
            metadata['timestamps'] != 'exact' or metadata['fps'] != RATE):
        raise ValueError('Unauthenticated footage ' + str(folder))
    return metadata, movie


def record(rows):
    return {r['frame']: r for r in map(json.loads, rows.read_bytes().splitlines())}


def picture(folder, entry, mode):
    path = folder / entry['image']
    if path.parent != folder or sha(path) != entry['sha256']:
        raise ValueError('Missing or changed frame ' + str(path))
    with Image.open(path) as im:
        if tuple(entry['size']) != im.size or (mode == 'RGBA' and im.mode != mode):
            raise ValueError(('Wrong dimensions or alpha', path))
        return im.convert(mode)


def assembly(which, work, chapter):
    src = BOOK / 'studies' / PARTS[which]
    key = ('Mingjian', 'Skiff')[which]
    meta, movie = film(src, 48)
    rows = record(src / 'frames.jsonl')
    if (meta['project'] != source_hash(key) or meta['background'] != PAPER or
            list(rows) != list(range(7,43)) or
            [v['source'] for v in meta['frames']] != [max(7,min(f,42)) for f in range(1,49)]):
        raise ValueError('Different assembly timing, paper or project')
    chapter.update(project=key, sha256=meta['project'], frames=sha(src/'frames.jsonl'),
                   movie=meta['sha256'], first=7, last=42, start_hold=21, end_hold=41)
    if work:
        folder = work / (key+'-move')
        if sha(folder/'frames.jsonl') != chapter['frames']:
            raise ValueError('Assembly render log differs')
        frames = {i:picture(folder,r,'RGBA') for i,r in rows.items()}
    else:
        size = tuple(rows[7]['size'])
        frames = {i:Image.fromarray(rgb) for i,rgb in enumerate(decode(movie,size,48),1) if 7<=i<=42}
    for n in range(SEGMENT):
        yield parts(which, frames[max(7,min(42,n-13))], n)


def moving(which, work, study, chapter):
    key, tag, grade, first, directory = (('C','S82','T02',1,'reel-C3'),
                                        ('J90','J90','R02',73,'reel-J90R'))[which]
    last = first + SEGMENT - 1
    chapter.update(project=tag, sha256=source_hash(tag), first=first, last=last)
    if study:
        src = folder = work / directory
    else:
        src = BOOK / key
        meta, movie = film(src, 168)
        receipt = read(src/'receipt.json')
        if (receipt['print_receipts'] != sha(src/'frames.jsonl') or receipt['profile'] != grade
                or receipt['movies'][-1]['sha256'] != meta['sha256'] or meta['first_frame'] != 1):
            raise ValueError('Print does not match')
        chapter.update(grade=grade, movie=meta['sha256'], frames=receipt['print_receipts'])
        if work:
            folder = work / ('graded-'+key)
            if sha(folder/'frames.jsonl') != chapter['frames']:
                raise ValueError('Graded log mismatch')
    header = read(src/'run.json')
    if (header['input_sha256'] != chapter['sha256'] or header['fps'] != RATE or
            tuple(header['size']) != DIMS):
        raise ValueError('Different project, size or cadence')
    rows = record(src/'frames.jsonl')
    chapter['selected'] = [rows[i]['sha256'] for i in range(first,last+1)]
    if len(set(chapter['selected'])) != SEGMENT:
        raise ValueError('Repeated camera source')
    if work:
        for i in range(first, last+1):
            yield surfaces(which, picture(folder, rows[i], 'RGB'))
    else:
        for f,rgb in enumerate(decode(movie,DIMS,168), 1):
            if first<=f<=last:
                yield surfaces(which, Image.fromarray(rgb))


def generate(plan, work, study):
    for which in (0,1):
        for index,step in enumerate(STEPS):
            start = STARTS[3*which+index]
            chapter = dict(start=start, scene=PROJECTS[which], section=step)
            plan['chapters'].append(chapter)
            print('frame',start,PROJECTS[which],step,flush=True)
            if index == 0:
                chapter['plate_and_study_sha256'] = sources(which)
                images = (compare(which,n) for n in range(SEGMENT))
            elif index == 1:
                images = assembly(which,work,chapter)
            else:
                images = moving(which,work,study,chapter)
            for n,image in zip(range(SEGMENT),images,strict=True):
                yield start+n,image


def sample(im):
    return np.asarray(im.resize((160,90), Image.Resampling.BOX), dtype=np.int16)


def inspect(out, movie, guide, study):
    report = probe(movie,TOTAL,RATE,DIMS)
    keys = json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json','-select_streams','v',
                      '-show_entries','frame=key_frame',str(movie)]))['frames']
    if not all(keys[i]['key_frame'] for i in STARTS):
        raise ValueError('Unseekable chapter')
    samples = ((0,26,46,68,95),(0,30,43,55,95),(0,23,47,60,95))
    indices = [start+n for j,start in enumerate(STARTS) for n in samples[j%3]]
    sheet = Image.new('RGB',(5*259-3,6*147-3),'#1c2523')
    rows = []
    prior = None
    for i, decoded in enumerate(decode(movie,DIMS,TOTAL)):
        im = Image.fromarray(decoded)
        if i in indices:
            index = indices.index(i)
            sheet.paste(im.resize((256,144),Image.Resampling.LANCZOS),(index%5*259,index//5*147))
        now = sample(im)
        error = np.abs(now-guide[i])
        delta = None if i == 0 else float(np.abs(now-prior).mean())
        n = i%SEGMENT
        section = (i//SEGMENT)%3
        must_move = (16<=n<=38 or 57<=n<=79) if section==0 else (21<=n<=55 if section==1 else n>0)
        if error.mean()>4 or (must_move and not delta):
            raise ValueError(('Order, colour or cadence',i,error.mean(),delta))
        prior = now
        rows.append(dict(index=i, source_motion=must_move, mae=round(float(error.mean()),5),
                         max_code_delta=int(error.max()), change=None if delta is None else round(delta,5)))
    save(out/'comparison.json',dict(rows=rows, contact_zero_based=indices,
        method='RGB code difference at 160x90 box scale, compared against each frame before encoding. '
        'source_motion denotes the two wipes, original 3D assembly movement or camera action.'))
    sheet.save(out/'sequence.jpg',quality=94,subsampling=0)
    report.update(study=study, chapter_starts=STARTS, all_starts_keyframes=True,
             plan=sha(out/'plan.json'), comparison=sha(out/'comparison.json'), contact=sha(out/'sequence.jpg'),
             peak_mean_error=max(r['mae'] for r in rows),
             min_motion_delta=min(r['change'] for r in rows if r['source_motion']))
    save(out/'check.json',report)
    print(movie,report['duration'],report['count'],report['bytes'],report['peak_mean_error'])


def main(out, work, study):
    if study and not work:
        raise ValueError('Supply a render folder for ungraded proof')
    plan = dict(ungraded=study, source='PNG' if work else 'H.264 plus PNG plates', fps=RATE, size=DIMS,
                pillow=__version__, fonts={k:sha(TYPE/k) for k in FACES},
                programs={k:sha(ROOT/'scripts'/k) for k in ('making.py','making_cut.py','film_titles.py','present.py')},
                ffmpeg=subprocess.check_output(['ffmpeg','-version'],text=True).splitlines()[0], chapters=[])
    out.mkdir(parents=True,exist_ok=False)
    movie = out / ('timing.mp4' if study else 'process.mp4')
    guide = []
    with output(movie,DIMS,crf=14,interval=SEGMENT,keyframes=STARTS) as (pipe, command):
        plan['encoder'] = command[:-1]+['{movie}']
        for expected,(index,image) in enumerate(generate(plan,work,study)):
            if index!=expected or image.size!=DIMS or image.mode!='RGB':
                raise ValueError('Invalid image at frame '+str(expected))
            guide.append(sample(image))
            pipe.write(image.tobytes())
    if len(guide) != TOTAL:
        raise ValueError('Incomplete cut')
    save(out/'plan.json',plan)
    inspect(out,movie,guide,study)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out',type=Path)
    cli.add_argument('--work',type=Path,help='use verified sequence PNGs from this working directory')
    cli.add_argument('--study',action='store_true',help='use ungraded camera renders to check timing')
    main(**vars(cli.parse_args()))
