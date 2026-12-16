"""Render any subset or resume an editable camera take. Never overwrite a verified frame."""
import argparse, fcntl, json, os, shutil, sys, time
from pathlib import Path
from studio import reopen, capture, sha, bpy
from cinema import frames
from restore import catalog


def same_source(project,digest,header):
    provided=header.get('sha256') or header.get('input_sha256')
    if provided==digest:return True
    # A recovered delta materializes a BLENDER file. Before accepting an earlier
    # pilot from the compressed .blend, require BOTH hashes from its named record.
    versions=catalog().get(project.stem,[])
    if len(versions)!=1:return False
    entry=versions[0]
    encoded=entry.get('delta',{}).get('compressed_sha256')
    return bool(encoded and entry.get('independent_fetch') and
                entry['sha256']==digest and encoded==provided)


def write(file,data):
    with file.open('x',encoding='utf-8') as fp:
        print(json.dumps(data,ensure_ascii=False),file=fp)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('project',type=Path)
    p.add_argument('folder',type=Path)
    p.add_argument('--frames',help='e.g. 1:12,84,168. Default entire saved track.')
    p.add_argument('--include',type=Path,action='append',default=[],help='Copy prior verified frames from the same input')
    p.add_argument('--width',type=int)
    p.add_argument('--samples',type=int)
    p.add_argument('--bounces',type=int)
    p.add_argument('--limit-seconds',type=int,help='Wrap up between frames, reserving time for verification')
    a=p.parse_args()
    folder=a.folder.resolve()
    folder.mkdir(parents=True,exist_ok=True)
    guard=(folder/'.lock').open('a')
    fcntl.flock(guard,fcntl.LOCK_EX|fcntl.LOCK_NB)
    start=time.perf_counter()
    sc=reopen(a.project.resolve())
    assert 0<sc.frame_start<sc.frame_end and sc.render.resolution_percentage==100
    width=a.width or sc.render.resolution_x
    height=round(width*9/16)
    sc.render.resolution_x=width
    sc.render.resolution_y=height
    sc.cycles.samples=a.samples or sc.cycles.samples
    sc.cycles.max_bounces=a.bounces or sc.cycles.max_bounces
    sc.render.use_persistent_data=True
    aux=bpy.data.scenes[sc['aux_scene']] if 'aux_scene' in sc else None
    if aux:
        aux.render.resolution_x=width
        aux.render.resolution_y=height
        assert aux.camera==sc.camera
    key=sc.camera.name
    digest=sha(a.project)
    timeline=list(range(sc.frame_start,sc.frame_end+1))
    chosen=timeline if not a.frames else frames(a.frames)
    if not set(chosen).issubset(timeline):raise ValueError('Frames outside saved track')
    receipts=folder/'receipts'
    receipts.mkdir(exist_ok=True)
    ident=dict(input_sha256=digest,scene=sc.name,blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),
               camera=key,range=[timeline[0],timeline[-1]],fps=sc.render.fps/sc.render.fps_base,
               size=[width,height],samples=sc.cycles.samples,bounces=sc.cycles.max_bounces,
               seed=sc.cycles.seed,exposure=sc.view_settings.exposure)
    meta=folder/'run.json'
    if meta.exists():
        old=json.loads(meta.read_text())
        if any(old[k]!=v for k,v in ident.items()):raise ValueError('Changed render configuration')
    else:
        if list(folder.glob('*.png')) or (folder/'frames.jsonl').exists():raise ValueError('Untracked prior frames')
        write(meta,dict(args=sys.argv[1:],settings={key:json.loads(sc.get('settings','{}'))},**ident))
    write(receipts/('run-'+str(time.time_ns())+'.json'),dict(command=sys.argv,**ident))
    def check(row,png):
        assert row['frame'] in timeline and row['image']==png.name
        assert row['image']==f"{key}-{row['frame']:04}.png"
        for k in ['size','camera','exposure','samples','seed','bounces']:
            if row[k]!=ident[k]:raise ValueError(f'Mismatch in {k}')
        if png.is_symlink() or row['sha256']!=sha(png):raise ValueError(png)
    done={}
    def save_log():
        temp=folder/('frames-'+str(time.time_ns())+'.tmp')
        with temp.open('x') as fp:
            for f in sorted(done):print(json.dumps(done[f],ensure_ascii=False),file=fp)
        os.replace(temp,folder/'frames.jsonl')
    for rec in receipts.glob('frame-*.json'):
        row=json.loads(rec.read_text())
        check(row,folder/row['image'])
        done[row['frame']]=row
    for src in a.include:
        header=json.loads((src/'run.json').read_text())
        if not same_source(a.project,digest,header):raise ValueError('Different source file')
        if header.get('scene')!=sc.name:raise ValueError('Different Blender scene')
        for line in (src/'frames.jsonl').read_text().splitlines():
            row=json.loads(line)
            f=row['frame']
            if f in done or f not in timeline:continue
            path=src/row['image']
            check(row,path)
            target=folder/row['image']
            if target.exists():raise FileExistsError(target)
            with path.open('rb') as reader,target.open('xb') as out:shutil.copyfileobj(reader,out)
            row['reused_from']=str(src)
            row['reused_digest']=header.get('sha256') or header.get('input_sha256')
            write(receipts/f'frame-{f:04}.json',row)
            done[f]=row
    save_log()
    print('READY',key,'reuse',len(done),'pending',len(set(chosen)-set(done)),flush=True)
    recent=[]
    for f in chosen:
        if f in done:continue
        if recent and a.limit_seconds and time.perf_counter()-start+max(recent[-3:])*1.23>=a.limit_seconds:
            print('TIME BUDGET',key,'saved through',last,flush=True)
            return
        if (folder/'finish-current').is_file():
            print('CLOSED after verified frames:',len(done),flush=True)
            return
        stem=f'{key}-{f:04}'
        png=folder/(stem+'.png')
        if png.exists():
            # Keep an interrupted frame for recovery. Never replace a completed one.
            os.rename(png,receipts/(stem+'-partial-'+str(time.time_ns())+'.png'))
        sc.frame_set(f)
        bpy.context.view_layer.update()
        began=time.perf_counter()
        temp=receipts/(stem+'-'+str(time.time_ns())+'.tmp')
        with temp.open('x') as fp:capture(sc,folder,stem,fp)
        row=json.loads(temp.read_text())
        check(row,png)
        write(receipts/f'frame-{f:04}.json',row)
        done[f]=row
        save_log()
        recent.append(time.perf_counter()-began)
        last=f
    print('DONE',key,len(done),'total',round(time.perf_counter()-start,3),flush=True)


if __name__=='__main__':
    main()
