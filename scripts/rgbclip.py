"""A small, lossless RGB video for interchange between approved render hosts, with per-frame checks."""
from pathlib import Path
import os,json,subprocess,shutil,hashlib,sys


def digest(blob):
    return hashlib.sha256(blob).hexdigest()


def stream(command,width,height,expected):
    n=width*height*3
    with subprocess.Popen(command,stdout=subprocess.PIPE) as p:
        try:
            for i in range(expected):
                rgb=p.stdout.read(n)
                if len(rgb)!=n:raise ValueError('Short or missing RGB sample '+str(i))
                yield rgb
            if p.stdout.read(1) or p.wait():raise ValueError('Extra sample or decoder error')
        finally:
            if p.poll() is None:p.kill()


def read(command,meta,count):
    executable=os.environ.get('GZ_FFMPEG','ffmpeg')
    return stream([executable,'-v','error','-nostdin','-threads','2']+command+
                  ['-map','0:v:0','-fps_mode','passthrough','-f','rawvideo','-threads','2','-pix_fmt','rgb24','-'],
                  *meta['size'],count)


def encode(folder,out):
    executable=os.environ.get('GZ_FFMPEG','ffmpeg')
    rows=list(map(json.loads,(folder/'frames.jsonl').read_text().splitlines()))
    m=json.loads((folder/'run.json').read_text())
    count=len(rows)
    if not count or count>60 or m['fps']!=24:raise ValueError('Choose a short span of a 24 fps take')
    first=rows[0]['frame']
    for i,r in enumerate(rows,first):
        if (r['frame']!=i or r['image']!=f"{m['camera']}-{i:04}.png" or
            r['sha256']!=digest((folder/r['image']).read_bytes())):raise ValueError(i)
        for k in ['camera','size','samples','bounces','seed','exposure']:
            if r[k]!=m[k]:raise ValueError(k)
    out.mkdir(exist_ok=False,parents=True)
    path=out/'reference.mp4'
    src=['-framerate','24','-start_number',str(first),'-i',str(folder/(m['camera']+'-%04d.png'))]
    args=[executable,'-v','error','-nostdin','-n','-threads','2']+src+[
        '-frames:v',str(count),'-an','-c:v','libx264rgb','-pix_fmt','rgb24','-threads','4','-preset','medium',
        '-qp','0','-movflags','+faststart',str(path)]
    subprocess.run(args,check=True)
    before=[digest(r) for r in read(src,m,count)]
    after=[digest(r) for r in read(['-i',str(path)],m,count)]
    if before!=after or len(set(before))!=count:raise ValueError('Lossy conversion or repeated sample')
    if path.stat().st_size>=95*1024*1024:raise ValueError('Choose a shorter proof')
    receipt=dict(project=m['input_sha256'],first_frame=first,count=count,format='decoded rgb24 in display order',
                 sha256=digest(path.read_bytes()),bytes=path.stat().st_size,frames_sha256=before,
                 ffmpeg=subprocess.check_output([executable,'-version'],text=True).splitlines()[0],
                 encoder=args[args.index('-c:v'):-1])
    for suffix in ('run.json','frames.jsonl'):shutil.copyfile(folder/suffix,out/suffix)
    with (out/'rgb.json').open('x') as f:print(json.dumps(receipt,ensure_ascii=False,indent=2),file=f)
    print(m['scene'],first,count,receipt['bytes'],receipt['sha256'])


def frames(folder):
    m=json.loads((folder/'run.json').read_text())
    rows=list(map(json.loads,(folder/'frames.jsonl').read_text().splitlines()))
    info=json.loads((folder/'rgb.json').read_text())
    path=folder/'reference.mp4'
    if (len(rows)!=info['count'] or info['sha256']!=digest(path.read_bytes())
        or info['project']!=m['input_sha256'] or len(info['frames_sha256'])!=len(rows)):
        raise ValueError('Check the transport')
    for i,sample in enumerate(read(['-i',str(path)],m,len(rows))):
        row=rows[i]
        if (digest(sample)!=info['frames_sha256'][i] or row['frame']!=info['first_frame']+i
            or row['image']!=f"{m['camera']}-{row['frame']:04}.png"):raise ValueError('Decoded RGB mismatch')
        yield row,sample


if __name__=='__main__':
    encode(Path(sys.argv[1]),Path(sys.argv[2]))
