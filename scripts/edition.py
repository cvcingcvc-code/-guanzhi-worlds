"""Restore the curated Blender projects to a clean directory and compare camera poses with archived evidence."""
import argparse
import json
import subprocess
import tempfile
from pathlib import Path
from math import isclose
from restore import catalog,decode,restore,verify
from studio import bpy,reopen
from present import save,sha

# At the tea table, the photo and the moving focus pull are separate master files.
SHOTS={
    'S85':('snow/A','v3/S85/restored-trajectory'),
    'S55':('snow/B','v3/S55/trajectory'),
    'S82':('snow/C','v3/S82/restored-trajectory'),
    'S105P':('snow/P2',None),
    'S100':('snow/D',None),
    'S95':('snow/E',None),
    'J133':('river/J133','jiangnan/J133/qa/trajectory'),
    'J134':('river/J134','jiangnan/J134/qa/trajectory'),
    'J90':(None,'jiangnan/J90/qa/trajectory'),
    'J83':('river/J83',None),
    'J132P':('river/J132P',None),
    'J139P':('river/J139P',None),
}


def read_blob(repo,entry):
    ref=entry['snapshot']+':'+entry['asset']
    args=['git','--git-dir='+str(repo.resolve())]
    if subprocess.check_output(args+['rev-parse',ref]).decode().strip()!=entry['blob']:
        raise ValueError('Different blob '+entry['asset'])
    return subprocess.check_output(args+['cat-file','blob',ref])


def recover(key,entry,folder,repo,cache,assets):
    out=folder/(key+'.blend')
    if repo is None:
        binary=restore(entry).read_bytes()
    else:
        # Resolve both sides from the selected Git database. Do not consult checkpoints/.
        base=None
        if 'delta' in entry:
            group=entry['delta']['base']
            original,=assets[group]
            if 'delta' in original:raise ValueError('Expected a full snapshot')
            base=cache/(group+'.blend')
            if not base.exists():
                with base.open('xb') as fp:fp.write(decode(original,read_blob(repo,original)))
        binary=decode(entry,read_blob(repo,entry),base_path=base)
    with out.open('xb') as fp:fp.write(binary)
    verify(out,entry)
    return out


def same(a,b):
    if not isclose(a,b,rel_tol=1.e-6,abs_tol=1.e-5):raise ValueError(('Different parameter',a,b))


def compare(scene,row):
    scene.frame_set(row['frame'])
    bpy.context.view_layer.update()
    camera=scene.camera
    mat=camera.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world.copy()
    for v,r in zip(mat.translation,row['eye'],strict=True):same(v,r)
    same(camera.data.lens,row.get('mm',row.get('lens')))
    same(scene.view_settings.exposure,row['exposure'])
    if 'quaternion' in row:
        dot=sum(a*b for a,b in zip(mat.to_quaternion(),row['quaternion'],strict=True))
        same(abs(dot),1.)
        same(camera.data.dof.focus_distance,row['focus'])
    else:
        for v,r in zip(camera.rotation_euler,row['rotation'],strict=True):same(v,r)
        for v,r in zip((camera.data.shift_x,camera.data.shift_y),row['shift'],strict=True):same(v,r)


def examine(key,file,entry,*,full=False):
    scene=reopen(file.resolve())
    if not scene.name.startswith(key+' · ') or scene.render.engine!='CYCLES':raise ValueError(scene.name)
    camera=scene.camera.name
    still,track=SHOTS[key]
    report=dict(snapshot=entry['snapshot'],asset=entry['asset'],file=file.name,bytes=file.stat().st_size,
                sha256=entry['sha256'],scene=scene.name,camera=camera,external_paths=0)
    if still:
        folder=Path('showcase/stills')/still
        meta=json.loads((folder/'run.json').read_text())
        row=json.loads((folder/'frames.jsonl').read_text())
        if meta['scene']!=scene.name or row['camera']!=camera or row['size']!=[1920,1080]:
            raise ValueError('Different still camera '+key)
        if key=='S105P':
            if meta['sha256']!=entry['delta']['compressed_sha256']:raise ValueError('Original save differs')
        elif meta['input_sha256']!=entry['sha256']:raise ValueError('Different source '+key)
        path=folder/row['image']
        if sha(path)!=row['sha256']:raise ValueError(path)
        compare(scene,row)
        report['still']=dict(path=str(path),sha256=row['sha256'],frame=row['frame'],lens=row['lens'])
    if track:
        path=Path('evidence')/(track+'.json')
        log=json.loads(path.read_text())
        rows=log['trajectory']
        if (log['sha256']!=entry['sha256'] or log['camera']!=camera or len(rows)!=168 or
           [scene.frame_start,scene.frame_end]!=[1,168] or [r['frame'] for r in rows]!=list(range(1,169))):
            raise ValueError('Different movement '+key)
        same(scene.render.fps/scene.render.fps_base,24.)
        frames=[1,43,84,126,168]
        for i in (range(1,169) if full else frames):compare(scene,rows[i-1])
        report['animation']=dict(path=str(path),sha256=sha(path),frames=frames,
                                 duration_seconds=7,fps=24)
    return report


def audit(out,dest):
    manifest=out/'edition.json'
    book=json.loads(manifest.read_text())
    if (book['blender']!=bpy.app.version_string or book['build']!=bpy.app.build_hash.decode()
        or not book['files'] or not set(book['files'])<=set(SHOTS)):raise ValueError('Different edition')
    if dest.exists():raise FileExistsError(dest)
    evidence=dict(receipt=sha(manifest),blender=book['blender'],build=book['build'],checked={})
    assets=catalog()
    for key,original in book['files'].items():
        entry,=assets[key]
        file=out/(key+'.blend')
        verify(file,entry)
        check=examine(key,file,entry,full=True)
        if check!=original:raise ValueError('Receipt differs '+key)
        evidence['checked'][key]=dict(sha256=check['sha256'],bytes=check['bytes'],
                stills=int('still' in check),poses=168 if 'animation' in check else 0)
        print(key,'complete',evidence['checked'][key]['poses'],flush=True)
    save(dest,evidence)


def run(out,mirror,projects,verify_to):
    if bpy.app.version_string!='4.5.17 LTS':raise ValueError('Use the project Blender release')
    if verify_to:
        if projects or mirror:raise ValueError('Audit the existing edition, without selection or another source')
        return audit(out,verify_to)
    selected=projects or list(SHOTS)
    if len(selected)!=len(set(selected)) or set(selected)-set(SHOTS):raise ValueError('Select distinct project IDs')
    assets=catalog()
    out.mkdir(parents=True,exist_ok=False)
    results={}
    with tempfile.TemporaryDirectory() as temp:
        for key in selected:
            entry,=assets[key]
            path=recover(key,entry,out,mirror,Path(temp),assets)
            results[key]=examine(key,path,entry)
            print(key,results[key]['camera'],entry['bytes'],'OK',flush=True)
    save(out/'edition.json',dict(blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),
                  source='separate Git database' if mirror else 'verified project files',files=results))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('out',type=Path)
    parser.add_argument('projects',nargs='*')
    parser.add_argument('--mirror',type=Path,help='Optional path to a separate local bare mirror of the evidence branch')
    parser.add_argument('--verify-to',type=Path,help='Verify an existing edition including all poses and save a separate receipt')
    run(**vars(parser.parse_args()))
    bpy.ops.wm.read_factory_settings(use_empty=True)
