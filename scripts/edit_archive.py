"""Recover the exact relative VSE project without copying another set of films into version control."""
import argparse
import json
from pathlib import Path
import shutil
from zipfile import ZipFile
from deliver import ROOT,package,digest,edit_files

FILMS=ROOT/'showcase/films'
KIT=FILMS/'edit'
ARCHIVE=KIT/'guanzhi-edit.zip'
TRACKS={'axis':'A/snow-a','gallery':'B/snow-b','lantern':'C/snow-c','tea':'J90/river-tea',
        'arch':'J134/river-arch','stern':'J133/river-stern'}
MEDIA={'exhibition/films/'+key+'.mp4':FILMS/(value+'.mp4') for key,value in TRACKS.items()}
MEDIA['process/wind.flac']=FILMS/'soundtrack/wind.flac'
SOURCE={'edit/guanzhi.blend','edit/snow.png','edit/river.png','edit/ink.png','edit/colophon.png'}
INTRO="""# 观止·山河   /   四轨剪辑原件

这是带相对路径的五份原件。另需六条单镜头和一条无损母带。仓库中已保留这些媒体，作品包中也已装配完整。
在授权云端的功能分支根目录运行 `python3 scripts/edit_archive.py build/editor`，在新目录中恢复所需媒体和工程。
使用 Blender 4.5.17 打开 build/editor/edit/guanzhi.blend，保留上级目录。
"""


def archive(source,out):
    verified=edit_files(source,MEDIA,KIT)
    files={key:verified[key] for key in SOURCE}
    files['README.md']=INTRO.encode()
    package(files,ARCHIVE,out)
    with (KIT/'archive.json').open('xb') as target:
        target.write((out/'receipt.json').read_bytes())


def recover(out):
    receipt=json.loads((KIT/'archive.json').read_bytes())
    if (receipt['archive']!=digest(ARCHIVE) or receipt['file']!=ARCHIVE.name
        or set(receipt['entries'])!=SOURCE|{'README.md','SHA256SUMS'}):
        raise ValueError('Unexpected timeline archive')
    plan=json.loads((KIT/'edit.json').read_bytes())
    if len(plan['tracks'])!=11:raise ValueError('Incorrect strip count')
    expected={r['file']:r['sha256'] for r in plan['tracks']}
    expected['edit/guanzhi.blend']=plan['project']
    if set(expected)!=set(MEDIA)|SOURCE:raise ValueError('Changed timeline sources')
    for name,path in MEDIA.items():
        if digest(path)['sha256']!=expected[name]:raise ValueError('Changed source '+name)
    with ZipFile(ARCHIVE) as z:
        prefix=ARCHIVE.stem+'/'
        if z.namelist()!=[prefix+key for key in sorted(receipt['entries'])]:raise ValueError('Archive members')
        out.mkdir(parents=True,exist_ok=False)
        for name in sorted(SOURCE):
            target=out/name
            target.parent.mkdir(parents=True,exist_ok=True)
            with target.open('xb') as fp:fp.write(z.read(prefix+name))
            if digest(target)['sha256']!=expected[name]:raise ValueError('Different VSE input '+name)
    for name,path in MEDIA.items():
        dest=out/name
        dest.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(path,dest)
    copied={name:out/name for name in MEDIA}
    edit_files(out,copied,KIT)
    print(out/'edit/guanzhi.blend',len(expected),'verified files')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out',type=Path,help='New folder')
    cli.add_argument('--archive',type=Path,help='Only to create an initial archive from a checked edit')
    a=cli.parse_args()
    if a.archive:archive(a.archive,a.out)
    else:recover(a.out)
