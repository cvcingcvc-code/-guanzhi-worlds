#!/usr/bin/env python3
"""Check saved, independently editable films and record only reproducible metadata."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import sys

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from coordination.protocol import SHOTS, require
from coordination.relay import atomic, guard
from scripts.dunhuang import reopen, sha, signature
import bpy

CATALOGUE=ROOT/'showcase/dunhuang/projects'


def inspect(shot):
    path=CATALOGUE/(shot+'.blend')
    require(path.resolve()==path and path.is_file(), 'use an archived project')
    sc=reopen(path)
    info=signature(sc)
    render=sc.render
    require(info['shot']==shot and (sc.frame_start,sc.frame_end)==(1,SHOTS[shot]),
            'incorrect shot or range')
    require((render.resolution_x,render.resolution_y,render.resolution_percentage)==(1920,1080,100)
            and render.fps_base==1 and sc.unit_settings.system=='METRIC'
            and sc.unit_settings.scale_length==1, 'invalid preset')
    require(not any(t.use_module for t in bpy.data.texts),'auto-run text')
    for im in bpy.data.images:
        if im.source in ('FILE','SEQUENCE','MOVIE','TILED'):
            require(im.packed_file and min(im.size)>0,'image not embedded')
    data=dict(**info, project=path.name, bytes=path.stat().st_size, sha256=sha(path),
              frame_size=[render.resolution_x,render.resolution_y],
              colour=[sc.view_settings.view_transform,sc.view_settings.look,sc.view_settings.exposure],
              seed=sc.cycles.seed, blender=bpy.app.version_string,
              build=bpy.app.build_hash.decode(), external_paths=0, auto_scripts=0,
              faces=sum(len(m.polygons) for m in bpy.data.meshes), shapes=len(bpy.data.shape_keys),
              lights=len(bpy.data.lights), bones=sum(len(a.bones) for a in bpy.data.armatures))
    cam=sc.camera
    if sc.frame_end>1:
        require(cam.animation_data and cam.animation_data.action, 'camera has no keys')
    samples=[]
    for f in sorted({1+round(k*(sc.frame_end-1)/8) for k in range(9)}):
        sc.frame_set(f)
        deps=bpy.context.evaluated_depsgraph_get()
        obj=cam.evaluated_get(deps)
        transform=[round(float(x),6) for row in obj.matrix_world for x in row]
        require(all(map(math.isfinite,transform)) and obj.data.lens>0 and obj.data.dof.focus_distance>0
                and obj.data.clip_end>obj.data.clip_start>0,'invalid camera')
        samples.append(dict(frame=f,transform=transform,focus=round(obj.data.dof.focus_distance,6)))
    if sc.frame_end>1:
        require(len({tuple(s['transform']) for s in samples})>2,'static camera')
    data.update(camera_samples=[x['frame'] for x in samples],
                camera_sha256=hashlib.sha256(json.dumps(samples,sort_keys=True).encode()).hexdigest())
    return data


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('shots', nargs='+', choices=list(SHOTS))
    ap.add_argument('--record',action='store_true',help='Write one JSON report per project')
    args=ap.parse_args()
    guard()
    require(bpy.app.version==(4,5,17),'use bpy 4.5.17')
    for shot in args.shots:
        project=inspect(shot)
        record=ROOT/'evidence/dunhuang/projects'/(shot+'.json')
        if args.record:
            atomic(record,project)
        else:
            require(project==json.loads(record.read_bytes()),'project differs from verified archive')
        print(shot,project['sha256'],project['bytes'],project['camera_samples'],flush=True)


if __name__=='__main__':
    main()
