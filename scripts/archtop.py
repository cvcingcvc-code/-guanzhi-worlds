"""Compare the top of the stone finials to the boat's lower margin on every stored pose."""
import json,sys
from pathlib import Path
import numpy as np
from aisle import project
from studio import reopen,sha,bpy


def read(asset,folder):
    track=json.loads((folder/'trajectory.json').read_text())
    voyage=json.loads((folder/'voyage.json').read_text())
    digest=sha(asset)
    if track['sha256']!=digest or voyage['project']!=digest:raise ValueError('Different project')
    sc=reopen(asset.resolve())
    ornament=sc.objects['望柱 · 石榴头']
    if ornament.parent or ornament.animation_data:raise ValueError('Expected a fixed stone parapet')
    ob=ornament.evaluated_get(bpy.context.evaluated_depsgraph_get())
    points=np.array([ob.matrix_world@v.co for v in ob.data.vertices])
    rows=[]
    for pose,bottom in zip(track['trajectory'],voyage['framing']['guide'],strict=True):
        projected=project(pose,points)
        rows.append([pose['frame'],float(projected[:,1].min()),bottom[1]])
    return dict(project=digest,camera=track['camera'],units='normalized image height. Negative = cropped',
                columns=['frame','parapet_from_top','boat_from_bottom'],
                extrema=[min(rows,key=lambda r:r[k]) for k in [1,2]],
                cropped=[r[0] for r in rows if min(r[1:])<0],rows=rows)


if __name__=='__main__':
    folder=Path(sys.argv[2])
    data=read(Path(sys.argv[1]),folder)
    with (folder/'headroom.json').open('x') as f:print(json.dumps(data),file=f)
    print(data['extrema'],len(data['cropped']))
    for i in [1,40,84,120,168]:print(data['rows'][i-1])
