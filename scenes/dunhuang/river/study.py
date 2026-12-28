"""Inspect the hand-drawn river in a separate, guarded Blender project."""
import argparse
import hashlib
from pathlib import Path
from time import monotonic

import bpy

from scenes.dunhuang import stage,access
from scripts import dunhuang as job
from . import build


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('version')
    p.add_argument('--width',type=int,default=512)
    p.add_argument('--samples',type=int,default=4)
    p.add_argument('--frames',default='1,108,216')
    p.add_argument('--preview',action='store_true')
    mode=p.add_mutually_exclusive_group()
    mode.add_argument('--save',action='store_true')
    mode.add_argument('--blend',type=Path)
    a=p.parse_args()
    access.check_cloud()
    assert a.width%16==0 and 240<=a.width<=640 and 1<=a.samples<=12
    d=access.study('river',a.version)
    d.mkdir(exist_ok=True,parents=True)
    start=monotonic()
    files=sorted(Path(__file__).parent.glob('*.py'))
    src=hashlib.sha256(b''.join(f.read_bytes() for f in files)).hexdigest()
    entry_source=src
    if a.blend:
        sc=job.reopen(access.project(a.blend))
        assert sc['dh_shot']=='river' and sc['dh_mural']
        src=sc.get('dh_river_source','unknown')
        a.preview=sc.get('dh_river_preview',False)
    else:
        sc=stage.fresh('river')
        job.configure(sc,a.width,a.samples,0,1)
        sc.cycles.use_denoising=False
        build(sc,preview=a.preview)
        sc.frame_set(1)
        sc['dh_river_source']=src
        sc['dh_river_preview']=a.preview
        bpy.context.view_layer.update()
    if a.save:
        path=d/'river.blend'
        assert not path.exists()
        sc.render.filepath='//study/river'
        sig=job.signature(sc)
        bpy.ops.wm.save_as_mainfile(filepath=str(path.resolve()),compress=True)
        sc=job.reopen(access.project(path))
        assert sig==job.signature(sc)
    job.configure(sc,a.width,a.samples,0,1)
    sc.cycles.use_denoising=False
    tris=sum(len(ob.data.loop_triangles) for ob in sc.objects if ob.type=='MESH')
    print('Built',len(sc.objects),'objects',tris,'triangles',flush=True)
    info=dict(**job.signature(sc),source=src,entry_source=entry_source,width=a.width,samples=a.samples,
              blend_sha256=job.sha(path if a.save else a.blend) if a.save or a.blend else None,
              preview=a.preview,threads=1,seed=sc.cycles.seed,bounces=0,triangles=tris,
              colour=[sc.view_settings.view_transform,sc.view_settings.look,sc.view_settings.exposure])
    print('Build seconds',round(monotonic()-start,3),flush=True)
    job.output(d,sc,job.frames(a.frames,sc),info)


if __name__=='__main__':
    main()
