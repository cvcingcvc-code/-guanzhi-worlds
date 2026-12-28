#!/usr/bin/env python3
"""Generate just the geometry proxy for the web viewer. Never used for film or plates."""
from pathlib import Path
import argparse
import sys

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
import bpy
from coordination.relay import guard, atomic
from coordination.protocol import require
from scripts.dunhuang import configure, signature, reopen, sha
from scenes.dunhuang import facade, stage


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('out',type=Path)
    a=p.parse_args()
    guard()
    require(bpy.app.version==(4,5,17),'wrong Blender version')
    directory=ROOT/a.out
    require(directory.resolve()==directory and directory.is_relative_to(ROOT/'build/dunhuang'),
            'use a private directory in the production workspace')
    directory.mkdir(parents=True,exist_ok=False)
    sc=stage.fresh('cliff')
    facade.build(sc,'cliff',preview=False,proxy=True)
    sc['dh_geometry_proxy']=True
    configure(sc,1920,8,3,4)
    sc.frame_set(108)
    bpy.context.view_layer.update()
    sig=signature(sc)
    path=directory/'cliff.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    sc=reopen(path)
    require(sc['dh_geometry_proxy'] and signature(sc)==sig,'proxy changed')
    result=dict(**sig,bytes=path.stat().st_size,sha256=sha(path),
                frame=sc.frame_current,instances=sum(o.instance_collection is not None for o in sc.objects),
                prototypes=len({o.instance_collection for o in sc.objects if o.instance_collection}))
    atomic(directory/'proxy.json',result)
    print(result)


if __name__=='__main__':
    main()
