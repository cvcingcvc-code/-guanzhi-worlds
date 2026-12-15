"""Rebuildable Blender 4.5 VSE edit. Use published single-shot movies with the original FLAC."""
import argparse
import hashlib
import shutil
import tempfile
from pathlib import Path

import bpy
import numpy as np
from PIL import Image,ImageDraw

from film_titles import chapter,slate,smooth,composite,CUT,TOTAL,DIMS
from present import decode,save,sha
from reel import MUSIC,BOOK,CARD,read,timeline,audio_read
from soundscape import FPS,HZ

LABELS=('axis','gallery','lantern','tea','arch','stern')
PROJECT='edit/guanzhi.blend'
FOOTAGE='exhibition/films/'
SCORE='process/wind.flac'
COLORS=('COLOR_01','COLOR_01','COLOR_01','COLOR_04','COLOR_04','COLOR_04')
TITLES=('snow','river','ink','colophon')
MATTE='#0c1416'
NOTES="""观止·山河   /   45 秒剪辑
保留整个解压目录，使用 Blender 4.5 读取 edit/guanzhi.blend。
画面是六个调色后单镜头，声音来自 48 kHz 立体声母带。
1 轨为声音，2 轨为镜头，3 轨为章名与转场底，4 轨为片尾。
调节不透明度的关键帧可以改变题字与淡入淡出的时间。
在预览下方的时间线上按 Home 可以看到所有片段。
帧号从 1 开始。每镜 168 帧，落款 72 帧。24 帧每秒，共 1,080 帧。
输出目录是 edit 下的 renders，不会覆盖随包成片。
剪辑工程从单镜头 H.264 回读。成片从调色 PNG 原图合成，两者存在解码差异。
"""


def art():
    return (chapter(0,3),chapter(1,3),Image.new('RGB',DIMS,MATTE),slate())


def envelope(key,f):
    # f is zero-based, as in the independent offline composite.
    if key in ('snow','river'):
        t=f%CUT
        return smooth((t-10)/13)*smooth((94-t)/19)
    if key=='ink':return smooth((f-CARD+14)/14)
    return smooth((f-CARD+1)/12)*smooth((TOTAL-f-1)/13)


def rows(trial):
    shots=timeline(trial)['shots']
    if trial:
        clip=read(BOOK/'J90/check.json')
        if clip['count']!=CUT or clip['fps']!=FPS:raise ValueError('Tea pilot')
        shots=[dict(id='J90',name='隔水问茶',cut=3*CUT,movie=clip['video'],take_sha256=clip['sha256']),*shots]
    return shots


def prepare(root,shots,trial):
    root.mkdir(exist_ok=False,parents=True)
    for directory in ('process','edit',FOOTAGE):
        (root/directory).mkdir(parents=True)
    for shot in shots:
        path=BOOK/shot['id']/shot['movie']
        if sha(path)!=shot['take_sha256']:raise ValueError(path)
        shutil.copyfile(path,root/FOOTAGE/(LABELS[shot['cut']//CUT]+'.mp4'))
    for name,image in zip(TITLES,art()):
        if trial and name=='snow':continue
        image.save(root/'edit'/(name+'.png'))
    shutil.copyfile(MUSIC,root/SCORE)


def layout(shots,trial):
    # Entries give [start, end) in film frames. Reserve channel 1 for the score.
    yield '风与雨','SOUND',SCORE,1,0,TOTAL,'COLOR_06',None
    for shot in shots:
        i=shot['cut']//CUT
        yield shot['name'],'MOVIE',FOOTAGE+LABELS[i]+'.mp4',2,shot['cut'],shot['cut']+CUT,COLORS[i],None
    if not trial:yield '雪落京华','IMAGE','edit/snow.png',3,0,96,'COLOR_03','snow'
    yield '烟雨江南','IMAGE','edit/river.png',3,CUT*3,CUT*3+96,'COLOR_03','river'
    yield '收暗','IMAGE','edit/ink.png',3,CARD-13,TOTAL,'COLOR_08','ink'
    yield '落款','IMAGE','edit/colophon.png',4,CARD,TOTAL,'COLOR_03','colophon'


def markers(shots):
    return [(row['name'],row['cut']+1) for row in shots]+[('观止·山河',CARD+1)]


def configure(scene):
    scene.name='观止·山河'
    scene.frame_start,scene.frame_end=1,TOTAL
    scene.frame_step=1
    scene.sync_mode='AUDIO_SYNC'
    render=scene.render
    render.fps,render.fps_base=FPS,1
    render.resolution_x,render.resolution_y=DIMS
    render.resolution_percentage=100
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.sequencer_colorspace_settings.name='sRGB'
    render.dither_intensity=0
    render.use_sequencer=True
    render.use_compositing=False
    render.filepath='//renders/guanzhi-'
    render.image_settings.file_format='FFMPEG'
    render.ffmpeg.format='MPEG4'
    render.ffmpeg.codec='H264'
    render.ffmpeg.constant_rate_factor='HIGH'
    render.ffmpeg.audio_codec='AAC'
    render.ffmpeg.audio_mixrate=HZ
    render.ffmpeg.audio_bitrate=192
    render.ffmpeg.audio_channels='STEREO'
    render.ffmpeg.gopsize=24
    render.threads_mode='FIXED'
    render.threads=3


def create(root,trial):
    shots=rows(trial)
    prepare(root,shots,trial)
    bpy.ops.wm.read_factory_settings(app_template='Video_Editing',use_empty=False)
    s=bpy.context.scene
    configure(s)
    m=s.sequence_editor_create()
    bpy.data.texts.new('剪辑说明').write(NOTES)
    for ch,title in enumerate(('风与雨','两地六镜','题字与转场','片尾'),1):
        m.channels[ch].name=title
    for label,kind,filename,channel,begin,end,tag,key in layout(shots,trial):
        new=dict(MOVIE=m.strips.new_movie,SOUND=m.strips.new_sound,IMAGE=m.strips.new_image)[kind]
        item=new(label,str(root/filename),channel,begin+1)
        item.color_tag=tag
        item.select=False
        if kind=='SOUND':item.show_waveform=True
        if key:
            item.frame_final_duration=end-begin
            item.blend_type='ALPHA_OVER'
            for f in range(begin,end):
                # Key the transitions at whole frames. Keep flat ranges editable with just two keys.
                amp=envelope(key,f)
                if (f>begin and f+1<end and envelope(key,f-1)==amp==envelope(key,f+1)):continue
                item.blend_alpha=amp
                if not item.keyframe_insert(data_path='blend_alpha',frame=f+1):raise ValueError('Keyframe')
    for name,frame in markers(shots):s.timeline_markers.new(name,frame=frame)
    s.frame_set(shots[0]['cut']+45)
    if bpy.ops.wm.save_as_mainfile(filepath=str(root/PROJECT),compress=True,relative_remap=True)!={'FINISHED'}:
        raise RuntimeError('Save failed')


def release():
    # The embedded bpy wheel needs to close movie and audio handles before interpreter shutdown.
    if bpy.context.scene.sequence_editor:bpy.context.scene.sequence_editor_clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)


def validate(root,shots,trial):
    s=bpy.context.scene
    m=s.sequence_editor
    r=s.render
    spec=list(layout(shots,trial))
    if ((s.frame_start,s.frame_end,s.frame_step)!=(1,TOTAL,1) or r.fps/r.fps_base!=FPS or
        (r.resolution_x,r.resolution_y)!=DIMS or r.resolution_percentage!=100 or
        not r.use_sequencer or r.filepath!='//renders/guanzhi-' or len(m.strips)!=len(spec) or
        [(x.name,x.frame) for x in s.timeline_markers]!=markers(shots) or
        s.view_settings.view_transform!='Standard' or s.sequencer_colorspace_settings.name!='sRGB'):
        raise ValueError('Unexpected layout')
    paths=bpy.utils.blend_paths(absolute=False)
    expected={root/row[2] for row in spec}
    def locate(path):
        if not path.startswith('//'):raise ValueError('Absolute or detached source '+path)
        return Path(bpy.path.abspath(path)).resolve()
    if set(map(locate,paths))!=expected:raise ValueError(('Asset mismatch',paths))
    records=[]
    for name,kind,rel,ch,start,end,tag,key in spec:
        strip=m.strips[name]
        if ((strip.type,strip.channel,strip.frame_final_start,strip.frame_final_end)!=(kind,ch,start+1,end+1) or
            strip.mute or m.channels[ch].mute or strip.color_tag!=tag):
            raise ValueError('Invalid strip '+name)
        if kind=='SOUND':
            path=strip.sound.filepath
            if strip.sound.channels!='STEREO' or strip.sound.samplerate!=HZ or sha(root/rel)!=sha(MUSIC):
                raise ValueError('Score mismatch')
        elif kind=='MOVIE':
            path=strip.filepath
            if strip.fps!=FPS or (strip.elements[0].orig_width,strip.elements[0].orig_height)!=DIMS:
                raise ValueError('Wrong film format')
            if sha(root/rel)!=next(x['take_sha256'] for x in shots if x['cut']==start):
                raise ValueError('Shot source mismatch')
        else:
            path=strip.directory+strip.elements[0].filename
            if strip.blend_type!='ALPHA_OVER':raise ValueError('Title blending')
            for f in range(start,end):
                s.frame_set(f+1)
                if abs(strip.blend_alpha-envelope(key,f))>1e-5:raise ValueError((key,f,strip.blend_alpha))
        if locate(path)!=root/rel:raise ValueError((name,path,rel))
        records.append(dict(name=name,type=kind,layer=ch,start=start+1,last=end,relative=path,file=rel,
                            sha256=sha(root/rel),opacity_frames=end-start if key else 0))
    for name,image in zip(TITLES,art()):
        if trial and name=='snow':continue
        with Image.open(root/'edit'/(name+'.png')) as asset:
            if not np.array_equal(np.asarray(asset),np.asarray(image)):raise ValueError('Title '+name)
    return records


def references(root,shots):
    for row in shots:
        cut=row['cut']
        movie=root/FOOTAGE/(LABELS[cut//CUT]+'.mp4')
        points={0,83,CUT-1}
        if cut in (0,CUT*3):points.update((17,46,85,95))
        if cut==5*CUT:points.update((154,161))
        for i,rgb in enumerate(decode(movie,DIMS,CUT)):
            if i in points:yield cut+i,composite(Image.fromarray(rgb),cut+i)
    for f in (CARD,CARD+4,CARD+14,TOTAL-8,TOTAL-1):yield f,composite(None,f)


def verify(root,trial,out):
    shots=rows(trial)
    out.mkdir(parents=True,exist_ok=False)
    bpy.ops.wm.open_mainfile(filepath=str(root/PROJECT),load_ui=True,use_scripts=False)
    records=validate(root,shots,trial)
    s=bpy.context.scene
    info=dict(trial=trial,blender=bpy.app.version_string,project=sha(root/PROJECT),tracks=records,
              markers=markers(shots),script=sha(__file__),timeline=[1,TOTAL],fps=FPS,frames=[])
    pictures=[]
    with tempfile.TemporaryDirectory() as work:
        wav=Path(work)/'readback.wav'
        status=bpy.ops.sound.mixdown(filepath=str(wav),check_existing=False,container='WAV',
                  codec='PCM',format='F32',channels='STEREO',mixrate=HZ,accuracy=128)
        if status!={'FINISHED'}:raise RuntimeError('Mixdown')
        ref=audio_read(MUSIC)
        mixed=audio_read(wav)
        n=len(ref)
        pad=len(mixed)-n
        if n!=TOTAL*HZ//FPS or not 0<=pad<1024:raise ValueError(('Unexpected number of samples',pad))
        error=float(abs(mixed[:n]-ref).max())
        tail=float(abs(mixed[n:]).max()) if pad else 0
        # Audaspace divides signed 16-bit PCM by 32767, FFmpeg by 32768.
        if not np.array_equal(np.rint(mixed[:n]*32767),np.rint(ref*32768)) or tail*32767>1.00001:
            raise ValueError(('PCM mismatch',error,tail))
        info['mix']=dict(channels=2,hz=HZ,per_channel=n,padding=pad,max_delta=error,max_padding=tail,exact_int16=True,accuracy=128)
        s.render.image_settings.file_format='PNG'
        s.render.image_settings.color_mode='RGB'
        s.render.image_settings.color_depth='8'
        for f,target in references(root,shots):
            png=Path(work)/f'frame-{f+1}.png'
            s.frame_set(f+1)
            s.render.filepath=str(png)
            if bpy.ops.render.render(write_still=True)!={'FINISHED'}:raise RuntimeError('Sequencer render')
            with Image.open(png) as readback:
                frame=readback.convert('RGB')
            err=np.abs(np.asarray(target,dtype='f')-np.asarray(frame))
            point=dict(frame=f+1,mae=round(float(err.mean()),4),p99=round(float(np.quantile(err,.99)),2),
                       rgb_sha256=hashlib.sha256(frame.tobytes()).hexdigest())
            if point['mae']>2.5 or point['p99']>14:raise ValueError(('VSE readback',point))
            info['frames'].append(point)
            pictures.append((f+1,frame.resize((320,180),Image.Resampling.LANCZOS)))
    board=Image.new('RGB',(960,200*((len(pictures)+2)//3)),MATTE)
    d=ImageDraw.Draw(board)
    for i,(f,image) in enumerate(pictures):
        x,y=320*(i%3),200*(i//3)
        board.paste(image,(x,y))
        d.text((x+6,y+182),f'{f:04d}',fill='#d4c9b2')
    board.save(out/'timeline.jpg',quality=93,subsampling=0)
    info['board']=sha(out/'timeline.jpg')
    save(out/'edit.json',info)
    print(len(records),'tracks,',len(pictures),'frames read back',info['mix'],flush=True)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('root',type=Path,help='New working directory or unpacked portfolio root')
    cli.add_argument('out',type=Path,help='New evidence directory')
    cli.add_argument('--trial',action='store_true',help='Two pilot shots only, for testing')
    cli.add_argument('--check',action='store_true',help='Verify only, including the version extracted from ZIP')
    a=cli.parse_args()
    try:
        if not a.check:
            create(a.root.resolve(),a.trial)
            release()
        verify(a.root.resolve(),a.trial,a.out)
    finally:
        release()
