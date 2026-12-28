"""Render one frame in matched stages, reopening the original project for every stage."""
import argparse
from contextlib import ExitStack
import hashlib
import json
from pathlib import Path
import re

import bpy

from coordination.protocol import require
from scenes.dunhuang import access
from scripts import dunhuang as job
from . import STAGES, capture, lamps, prepare


def shoot(args):
    access.check_cloud()
    require(re.fullmatch(r'[a-z][a-z0-9_-]{0,31}',args.shot),'invalid archived shot name')
    require(re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_.-]{0,63}',args.take),'invalid take name')
    require(240<=args.width<=3840 and args.width%16==0 and 1<=args.samples<=128
            and 0<=args.bounces<=8 and 1<=args.threads<=8, 'invalid render settings')
    require(len(set(args.stages))==len(args.stages),'repeated stage')
    path = access.project(access.ARCHIVE/(args.shot+'.blend'))
    directory = access.study('process',args.take)
    directory.mkdir(exist_ok=True,parents=True)
    project_hash = job.sha(path)
    sources = sorted(Path(__file__).parent.glob('*.py'))
    sources += [Path(job.__file__),Path(access.__file__)]
    code = hashlib.sha256(b''.join(f.name.encode()+b'\0'+f.read_bytes() for f in sources)).hexdigest()
    with ExitStack() as stack:
        job.exclusive(stack,directory/'.render.lock')
        if args.width>=1920:
            job.exclusive(stack,access.BUILD/'.cycles.lock')
        compare = None
        for stage in args.stages:
            root = directory/stage
            require(root.absolute()==root.resolve(), 'unexpected stage directory')
            root.mkdir(exist_ok=True)
            sc = job.reopen(path)
            require(sc.get('dh_shot')==args.shot and not sc.get('dh_geometry_proxy'),
                    'use the matching archived film project')
            require(sc.frame_start<=args.frame<=sc.frame_end, 'frame out of range')
            job.configure(sc,args.width,args.samples,args.bounces,args.threads)
            sc.frame_set(args.frame)
            before = capture(sc)
            setup = job.signature(sc)
            lights = {ob.name: [ob.data.type, ob.data.energy, list(ob.data.color)] for ob in lamps(sc)}
            key, overlays, details = prepare(sc,stage,args.key)
            require(before==capture(sc,overlays),'pose changed during preparation')
            common = dict(**setup,frame=args.frame,source_sha256=code,
                          project=str(path.relative_to(access.ROOT)),blend_sha256=project_hash,
                          blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),
                          width=args.width,height=sc.render.resolution_y,threads=args.threads,
                          samples=args.samples,bounces=args.bounces,seed=sc.cycles.seed,
                          colour=[sc.view_settings.view_transform,sc.view_settings.look,
                                  sc.view_settings.exposure],lights=lights,key=key,capture=before)
            manifest = directory/'match.json'
            if compare is None:
                compare = common
                if manifest.exists():
                    require(json.loads(manifest.read_text())==common,'use a new take for changed inputs')
                else:
                    job.commit_log(manifest,json.dumps(common,ensure_ascii=False,indent=2)+'\n')
            require(compare==common,'inconsistent project or camera')
            meta = dict(**common,stage=stage,denoiser=sc.cycles.denoiser if sc.cycles.use_denoising else 'NONE')
            meta['active_lights'] = [ob.name for ob in lamps(sc)]
            meta['world'] = sc.world.name if sc.world else None
            if details:
                meta['edges'] = details
            job.output(root,sc,[args.frame],meta)
            require(before==capture(sc,overlays) and project_hash==job.sha(path),'source or pose changed')
            print('Matched',stage,before['pose'][:12],before['geometry'][:12],flush=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('take')
    ap.add_argument('--shot',default='flight')
    ap.add_argument('--frame',type=int,required=True)
    ap.add_argument('--stages',nargs='+',choices=STAGES,default=STAGES)
    ap.add_argument('--width',type=int,default=512)
    ap.add_argument('--samples',type=int,default=3)
    ap.add_argument('--bounces',type=int,default=2)
    ap.add_argument('--threads',type=int,default=1)
    ap.add_argument('--key',help='exact name of the main lamp, default highest energy')
    shoot(ap.parse_args())


if __name__=='__main__':
    main()
