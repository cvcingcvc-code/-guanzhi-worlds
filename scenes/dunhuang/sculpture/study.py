"""Independent sculpture tests. No study walls or lights are added by sculpture.build."""
import argparse
import hashlib
import json
import time

import bpy
from pathlib import Path
from scenes.dunhuang import stage, access
from scenes.snow.meshkit import Mesh, V, group, lamp
from scripts import dunhuang as job
from . import build

# Full figure, three-quarter portrait, frontal ensemble, off-axis entrance and raised hand.
STUDIES = {
    1: ((-.56,1.08,2.17),(0.,7.12,2.247),33.5),
    2: ((.824,5.38,3.121),(.0,7.16,3.392),39.5),
    3: ((0.,-3.49,2.44),(0.,6.67,2.307),41.),
    4: ((-2.28,-2.33,2.197),(.0,6.18,2.256),36.4),
    5: ((-1.167,5.212,2.28),(-.644,6.54,2.412),50.),
    6: ((-.667,4.61,3.18),(-.154,6.985,2.962),34.),
    7: ((-1.137,3.376,2.457),(-2.269,5.775,2.431),39.),
    8: ((.462,4.811,2.176),(1.641,7.191,2.205),42.),
    9: ((1.807,5.152,2.078),(.634,6.784,1.959),46.),
    10: ((-.771,4.347,1.266),(0.,6.985,1.157),36.),
    11: ((.873,2.788,2.527),(2.367,5.688,2.422),38.),
}


def studio(sc):
    g = group('测试 · 双龛与反照')
    plaster = stage.paint('测试 · 龛底',(.068,.106,.089))
    clay = stage.paint('测试 · 暗土',(.249,.099,.05))
    k = Mesh()
    for side in (-1.,1.):
        k.block((side*2.81,7.357,2.4),(.82,2.15,3.67),plaster)
        k.block((side*3.72,5.571,2.69),(1.04,1.427,4.184),clay)
    k.block((0.,8.66,2.411),(6.4,.461,3.681),plaster)
    k.block((0.,7.375,4.454),(6.4,2.19,.428),plaster)
    k.block((0.,6.68,.293),(8.64,3.56,.614),clay)
    k.block((0.,4.879,.548),(8.64,.206,.104),plaster)
    k.block((0.,4.,-.12),(11.,10.,.24),clay)
    k.finish('测试 · 没有壁画的方龛',g)
    stage.sky(sc,(.236,.289,.428),.426)
    lamp(g,'测试 · 西侧洞光',(-2.36,4.26,3.886),(1.,.758,.516),242.,2.16,(0.,7.25,2.214))
    lamp(g,'测试 · 石壁反照',(2.74,3.287,2.29),(.547,.72,1.),127.,3.617,(0.,7.25,2.))
    lamp(g,'测试 · 香火',(.735,5.37,1.141),(1.,.427,.135),24.,1.3,(0.,7.25,2.36))
    eye,target,lens = STUDIES[1]
    cam = stage.camera(sc,g,'DH_塑像小样',eye,target,lens)
    for f,(eye,target,lens) in STUDIES.items():
        sc.frame_set(f)
        cam.location=eye
        stage.aim(cam,target)
        cam.data.lens=lens
        cam.data.dof.focus_distance=(V(eye)-V(target)).length
        cam.keyframe_insert('location',frame=f)
        cam.keyframe_insert('rotation_euler',frame=f)
        cam.data.keyframe_insert('lens',frame=f)
        cam.data.dof.keyframe_insert('focus_distance',frame=f)
    sc.frame_set(1)
    bpy.context.view_layer.update()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('version')
    parser.add_argument('--frames',default='1,2')
    parser.add_argument('--width',type=int,default=512)
    parser.add_argument('--samples',type=int,default=3)
    parser.add_argument('--preview',action='store_true')
    parser.add_argument('--save',action='store_true')
    args = parser.parse_args()
    access.check_cloud()
    assert args.width%16==0 and 480<=args.width<=640
    assert args.version.isalnum()
    folder = access.study('sculpture',args.version)
    folder.mkdir(exist_ok=True,parents=True)
    t = time.monotonic()
    sc = stage.fresh('sculpture',len(STUDIES))
    job.configure(sc,args.width,args.samples,2,1)
    build(sc,preview=args.preview)
    selected = [ob for ob in sc.objects if ob.get('dh_sculpture')]
    faces = sum(len(ob.data.polygons) for ob in selected)
    tris = sum(len(ob.data.loop_triangles) for ob in selected)
    print('Built',len(selected),'items',faces,'faces',tris,'triangles',flush=True)
    studio(sc)
    if args.save:
        before = job.signature(sc)
        sc.render.filepath = '//study/sculpture'
        path = folder/'study.blend'
        assert not path.exists()
        bpy.ops.wm.save_as_mainfile(filepath=str(path.resolve()),compress=True)
        sc = job.reopen(access.project(path))
        assert job.signature(sc)==before
    digest = hashlib.sha256(b''.join(p.read_bytes() for p in sorted(Path(__file__).parent.glob('*.py'))))
    info = dict(**job.signature(sc),source=digest.hexdigest(),width=args.width,samples=args.samples,
                preview=args.preview,threads=1,seed=sc.cycles.seed,bounces=2,
                clay_objects=len(selected),clay_triangles=tris,clay_faces=faces)
    print('Build seconds',round(time.monotonic()-t,3),flush=True)
    job.output(folder,sc,job.frames(args.frames,sc),info)


if __name__=='__main__':
    main()
