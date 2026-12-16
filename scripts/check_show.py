"""Check the stored camera trajectories, original/graded media and final programmes without bpy or raw sequences."""
import argparse
import json
import subprocess
from fractions import Fraction
from pathlib import Path
from deliver import ROOT,print_files,json_bytes
from verify_take import sha
from verify_print import audit

LIB=ROOT/'showcase'
FILMS=LIB/'films'


def load(p):
    return json.loads(p.read_bytes())


def checks(key,n,markers):
    folder=FILMS/key
    check=load(folder/'check.json')
    path=folder/check['video']
    data=json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json',
          '-show_entries','stream=time_base,codec_type,channels,sample_rate,duration,width,height:frame=media_type,pts,key_frame',str(path)]))
    tracks=data['streams']
    track,=[t for t in tracks if t['codec_type']=='video']
    other=[t for t in tracks if t['codec_type']!='video']
    if key=='reel':
        sound,=other
        if (sound['codec_type'],sound['channels'],sound['sample_rate'],float(sound['duration']))!=(
                'audio',2,'48000',45.):raise ValueError('Wrong soundtrack')
    elif other:raise ValueError('Extra track in breakdown')
    frames=[f for f in data['frames'] if f['media_type']=='video']
    tick=Fraction(track['time_base'])
    if ([track['width'],track['height']]!=[1280,720] or check['count']!=n or len(frames)!=n
        or any(f['pts']*tick!=Fraction(i,24) for i,f in enumerate(frames))
        or any(frames[m]['key_frame']!=1 for m in markers)
        or sha(path)!=check['sha256'] or sha(folder/'plan.json')!=check.get('source_plan',check.get('plan'))
        or sha(folder/'comparison.json')!=check['comparison']):
        raise ValueError('Changed media, clock or chapter boundaries '+key)
    return dict(sha256=check['sha256'],frames=n,seconds=n//24,cuts=markers)


def verify():
    edition=load(LIB/'editable/edition.json')['files']
    stills={}
    for row in print_files()[1]:
        entry=edition[row['project']]
        src=ROOT/entry['still']['path']
        pressed=LIB/'stills'/row['source']
        if sha(src)!=entry['still']['sha256'] or row['camera']!=entry['camera']:
            raise ValueError('Original or camera changed '+str(src))
        if pressed!=src and audit(src.parent,pressed.parent)!=load(pressed.parent/'receipt.json'):
            raise ValueError('Changed still grade '+str(pressed))
        stills[row['project']]=dict(original=sha(src),display=row['sha256'],camera=row['camera'],frame=row['frame'])
    cuts=[]
    for i,shot in enumerate(load(FILMS/'reel/plan.json')['shots']):
        project,key=shot['project'],shot['id']
        entry=edition[project]
        folder=FILMS/key
        path=ROOT/entry['animation']['path']
        if (shot['source_sha256']!=entry['sha256'] or shot['cut']!=i*168
            or sha(path)!=entry['animation']['sha256'] or shot['take_sha256']!=sha(folder/shot['movie'])
            or load(folder/'source/run.json')['input_sha256']!=entry['sha256']):
            raise ValueError('Changed shot '+key)
        proof=audit(folder/'source',folder,path)
        if (proof!=load(folder/'receipt.json') or proof['profile']!=shot['grade']
            or proof['count']!=168 or proof['print_receipts']!=shot['log']):
            raise ValueError('Changed receipts '+key)
        cuts.append(dict(project=project,name=shot['name'],start=shot['cut'],trajectory=sha(path),movies=proof['movies']))
        print(key,shot['name'],'matched both video tracks',flush=True)
    if len(cuts)!=6 or len(stills)!=11:raise ValueError('Unexpected programme')
    return dict(stills=stills,clips=cuts,reel=checks('reel',1080,list(range(0,1009,168))),
                breakdown=checks('making',576,list(range(0,576,96))))


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--out',type=Path,help='Write a new report. If omitted, compare with the saved one.')
    opt=cli.parse_args()
    result=verify()
    if opt.out:
        with opt.out.open('xb') as out:out.write(json_bytes(result))
    elif result!=load(LIB/'delivery/masters.json'):raise ValueError('Changed evidence')
    print('11 stills, 12 video tracks, 2 programmes verified')
