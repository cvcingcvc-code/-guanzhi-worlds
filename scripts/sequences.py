"""Preserve ungraded Cycles PNGs as ordinary editable sequences in Cloud. No network or Git writes."""
import argparse
import hashlib
import subprocess
import sys
import json
from pathlib import Path

from deliver import ROOT,REPO,digest,json_bytes,package
# Retain the exact pre-UHD utility for the five takes graded before the crop option.
def pipeline(key):
    if key=='J134':return 'scripts/bridge/',(ROOT/'scripts/finish.py').read_bytes()
    original='8212b4839ed243235477f523a0cdc2c81abb71e8:scripts/finish.py'
    return 'scripts/',subprocess.check_output(['git','show',original],cwd=ROOT)


SETS={
    'snow':(('A','S85','万重宫阙','T05'),('B','S55','风雪长廊','T04'),('C','S82','檐下灯','T02')),
    'river':(('J90','J90','隔水问茶','R02'),('J134','J134','桨声过拱','R04'),('J133','J133','东廊听雨','R02')),
}


def read(path):
    return json.loads(path.read_bytes())


def entries(edition,project,folder,profile):
    movie=ROOT/'showcase/films'/edition
    raw=movie/'source'
    meta=read(raw/'run.json')
    release=read(movie/'receipt.json')
    grade=read(movie/'run.json')['finishing']
    snapshot=read(ROOT/'docs/snapshots'/(project+'.json'))
    if (release['count'],release['distinct_input_images'],release['profile'],meta['size'],meta['fps'])!=(
            168,168,profile,[1280,720],24):raise ValueError('Wrong take settings '+edition)
    if (meta['input_sha256']!=snapshot['sha256'] or grade['version']!=profile or
        grade['pipeline_sha256']!=hashlib.sha256(pipeline(edition)[1]).hexdigest()):
        raise ValueError('Wrong project or finishing code '+edition)
    files={}
    for key in ['run.json','frames.jsonl']:
        if (folder/key).read_bytes()!=(raw/key).read_bytes():raise ValueError('Different source records '+str(folder))
        files[edition+'/'+key]=raw/key
        files['checks/'+edition+'/'+key]=movie/key
    files['checks/'+edition+'/receipt.json']=movie/'receipt.json'
    if (release['original_receipts']!=digest(raw/'frames.jsonl')['sha256'] or
        release['print_receipts']!=digest(movie/'frames.jsonl')['sha256'] or
        release['original_receipts']!=grade['input_log']):raise ValueError('Mismatched logs')
    src=list(map(json.loads,(raw/'frames.jsonl').read_bytes().splitlines()))
    dst=list(map(json.loads,(movie/'frames.jsonl').read_bytes().splitlines()))
    required={row['image'] for row in src}
    if {p.name for p in folder.glob('*.png')}!=required:raise ValueError('Extra or missing frames')
    for i,a,b in zip(range(1,169),src,dst,strict=True):
        name=f"{meta['camera']}-{i:04d}.png"
        frame=folder/name
        if (a['frame']!=i or b['frame']!=i or a['image']!=name or b['image']!=name or
            a['sha256']!=b['source_png'] or a['size']!=meta['size'] or a['camera']!=meta['camera'] or
            any(a[k]!=v for k,v in digest(frame).items())):raise ValueError('Mismatched frame '+name)
        files[edition+'/'+name]=frame
    return files,meta['camera']


def content(shots,folders):
    files={}
    lines=['# 观止·山河   /   原始帧序列','',
           '每个镜头单独导入为 PNG 图像序列。1280 × 720，每秒 24 帧，方形像素，逐行，起始编号 0001，各 168 帧。各镜头无声。制片顺序如下。','',
           '| 片名 | 工程 | 第一帧 | 调色方案 |','|---|---|---|---|']
    for (key,project,title,profile),folder in zip(shots,folders,strict=True):
        fileset,camera=entries(key,project,folder,profile)
        files.update(fileset)
        prefix,script=pipeline(key)
        files[prefix+'finish.py']=script
        files[prefix+'audit_frames.py']=ROOT/'scripts/audit_frames.py'
        frame=key+'/'+camera+'-0001.png'
        lines.append(f'| {title} | {project} | [{frame}]({frame}) | {profile} |')
    key,_,_,profile=shots[0]
    lines+=['','这些是最终调色与编码之前的 RGB 像素。已用 Blender 的显示变换输出，按 sRGB 图像使用，不要再做一次 AgX 显示变换。部分江南帧由无损 RGB 记录重新写成 PNG，容器摘要可能与首次写出不同。没有对视频抓帧，也没有补帧。','',
            '帧目录的 frames.jsonl 给出焦距、曝光、机位与图像摘要。checks 内是交付版调色和两版影片的凭据。可以在已授权的制作环境核对每帧的来源和处理结果。','',
            '在包目录用 `sha256sum -c SHA256SUMS` 核对完整性。用仓库云环境的 Python 加载脚本，可在新目录重做样张。将下列命令最后的 `--proof 84` 去掉并换用新目录就能处理整镜。','',
            '```bash',f'python3 scripts/finish.py {key} sample-{key} {profile} --proof 84','```','',
            f'[项目依赖和恢复]({REPO}/docs/handoff.md) · [合辑与镜头]({REPO}/showcase/films)','']
    if any(key=='J134' for key,*_ in shots):
        lines+=['桨声过拱使用加了展板裁切选项的脚本。包内保留成片时实际用的两份代码，另外两个江南镜头仍用上面的版本。','',
                '```bash','python3 scripts/bridge/finish.py J134 sample-J134 R04 --proof 84','```','']
    files['README.md']='\n'.join(lines).encode()
    return files


def verify(shots,destination,extracted):
    results={}
    for key,project,title,profile in shots:
        folder=extracted/key
        target=destination/('proof-'+key)
        prefix,source=pipeline(key)
        script=extracted/prefix/'finish.py'
        if source!=script.read_bytes():raise ValueError('Changed finishing script')
        subprocess.run([sys.executable,'-B',str(script),str(folder),str(target),profile,'--proof','84'],check=True)
        rows=map(json.loads,(extracted/'checks'/key/'frames.jsonl').read_bytes().splitlines())
        sample,=[r for r in rows if r['frame']==84]
        rebuilt=read(target/'frames.jsonl')
        png=target/rewritten_name(sample,rebuilt)
        if digest(png)['sha256']!=sample['sha256']:raise ValueError('Different grade '+key)
        results[key]=dict(project=project,profile=profile,frames=168,proof=84,source=sample['source_png'],
                          output=sample['sha256'],neighbours=sample['neighbours'])
        print('Verified',title,flush=True)
    with (destination/'verification.json').open('xb') as fp:fp.write(json_bytes(results))


def rewritten_name(reference,actual):
    if {k:v for k,v in reference.items() if k!='finish_seconds'}!={k:v for k,v in actual.items() if k!='finish_seconds'}:
        raise ValueError('Changed image or parameters')
    return reference['image']


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('group',choices=SETS)
    cli.add_argument('destination',type=Path,help='Folder for the sequence ZIP')
    cli.add_argument('out',type=Path,help='New extraction and verification folder')
    cli.add_argument('folders',type=Path,nargs=3,help='Originals in film order, A B C or J90 J134 J133')
    cli.add_argument('--check',action='store_true',help='Recheck a previous ZIP against the originals')
    args=cli.parse_args()
    shots=SETS[args.group]
    zipfile=args.destination/('guanzhi-'+args.group+'.zip')
    package(content(shots,args.folders),zipfile,args.out,args.check,store_png=True)
    verify(shots,args.out,args.out/zipfile.stem)
