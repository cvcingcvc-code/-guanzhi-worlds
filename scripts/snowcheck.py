"""Render the actual transparent snow pass over adjacent frames; record direct alpha evidence."""
import argparse,json,time
from pathlib import Path
from studio import bpy, reopen, weather_at, sha
from cinema import frames
import numpy as np
from PIL import Image


def test(src,folder,spec):
    sc=reopen(src.resolve())
    fx=bpy.data.scenes[sc['aux_scene']]
    folder.mkdir(parents=True,exist_ok=False)
    fx.render.image_settings.file_format='PNG'
    fx.render.image_settings.color_mode='RGBA'
    report=dict(input=src.name,sha256=sha(src),frames=[],samples=fx.cycles.samples,
                shutter=fx.render.motion_blur_shutter,blender=bpy.app.version_string)
    prev=None
    for frame in frames(spec):
        if not sc.frame_start<=frame<=sc.frame_end:raise ValueError(frame)
        sc.frame_set(frame)
        weather=weather_at(sc)
        filename=folder/f'alpha-{frame:04}.png'
        fx.render.filepath=str(filename.resolve())
        start=time.perf_counter()
        bpy.ops.render.render(scene=fx.name,write_still=True)
        sec=time.perf_counter()-start
        with Image.open(filename) as png:
            alpha=np.asanyarray(png.getchannel('A')).astype(np.int16)
        if prev is not None and np.array_equal(alpha,prev):raise ValueError('Repeated mask')
        if not alpha.max():raise ValueError('Empty mask')
        report['frames'].append(dict(frame=frame,weather=weather,seconds=round(sec,3),
                           sha256=sha(filename),image=filename.name,projected_area_px=round(float(alpha.sum()/255),2),
                           nonzero_pixels=int(np.count_nonzero(alpha)),alpha_max=int(alpha.max()),
                           abs_diff_px=None if prev is None else round(float(np.abs(alpha-prev).sum()/255),2)))
        prev=alpha
    (folder/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('input',type=Path)
    p.add_argument('folder',type=Path)
    p.add_argument('--frames',default='83:85')
    opts=p.parse_args()
    test(opts.input,opts.folder,opts.frames)
