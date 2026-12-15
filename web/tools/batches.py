"""Preserve whole components with a measurable footprint and batch surfaces by their real function."""
from pathlib import Path
import json,argparse
import numpy as np
from sightlines import geometry


def bucket(name,m):
    group=m['group'].split(' · ')[0]
    label=m['name']
    if name[0]=='J':
        # In the east gallery the mooring and the upper course hide the
        # stone face exposed at the two limits of the dolly.
        if name=='J133' and group=='01' and label in ('东3 · 系舟 · 桩与墩','东3 · 青石条与望砖'):
            return 'coping'
        # The solid shell behind the tile strips is fully hidden in a
        # pixel-coverage pass but stops the far hills from piercing a reduced roof.
        if name=='J134' and group=='03' and label in ('东10 · 屋瓦与长脊','东10 · 粉墙与封火山墙'):
            return 'roofline'
        if name in ('J56','J91','J133') and label.startswith(('东2 · ','东3 · ')) and label.endswith(
                ('悬廊梁柱','撑木、牛腿与搁栅','长栏')):return 'arcade'
        if group=='05':return 'water'
        if group=='09' and label.startswith('横山'):return 'hills'
        if group=='08':return 'willow' if label.endswith('长叶') else 'trunk'
        if group=='46':return 'grass'
        if group=='04':return 'boat'
        if group=='48':return 'tea'
        if group=='47':return 'wares'
        if group in ('02','01'):return 'bridge' if group=='02' else 'quay'
        if group=='07' or '迎客' in label:return 'lantern'
        if group in ('09','06'):return 'town'
        return 'gallery'
    if group=='27':return 'hills'
    if group=='36':return 'geese'
    if group in ('21','07','29') or label.startswith(('冬树','远树','古松')):return 'winter'
    if group=='22':return 'lantern'
    if group=='24':return 'ice'
    if group=='20':return 'cap'
    if group=='10':return 'tiles'
    if group in ('11','12','14','15','31'):return 'hall'
    if group=='25' and name=='S82':return 'censer'
    if group=='16' and name=='S82' and label.startswith('台基 ') and label.endswith(('望柱积雪','栏板与寻杖','莲苞望柱')):
        return 'balustrade'
    if group in ('16','25'):return 'stone'
    if group=='18':return 'wing'
    if group=='17':return 'gate'
    return 'palace'


def palette(materials):
    result=[]
    for m in materials:
        base=np.clip(m['albedo'],.001,1.)
        if m['emission']>.01:
            col=np.array(m.get('emission_color',base))
            base=np.maximum(base,col*min(3.,m['emission']))
        result.append(np.clip(base,0.,1.))
    return np.asarray(result,dtype='f')


def run(folder,quality):
    scene,xyz,tri=geometry(folder)
    lod={'study':0,'fine':1,'light':2}[quality]
    out=folder/quality
    out.mkdir(exist_ok=True)
    n=len(tri)
    def inp(k):return np.memmap(folder/(k+'.u32'),mode='r',dtype='<u4',shape=(n,))
    visibility=inp('visibility')
    centre=inp('centre')
    ids=inp('islands')
    covered=np.bincount(ids,weights=visibility+centre*2)
    colors=palette(scene['materials'])
    batches={}
    for m in scene['meshes']:
        key=bucket(scene['project'],m)
        batches.setdefault(key,[]).append(m)
    entries=[]
    for group,parts in sorted(batches.items()):
        select=[]
        cutoff={
            'geese':(1,1,1),'willow':(3,10,35),'winter':(1,8,32),'grass':(1,7,36),'wares':(3,10,48),
            'gallery':(1,6,24),'boat':(1,3,11),'tiles':(1,6,18),'palace':(1,5,32),
            'town':(1,16,68),'hall':(1,4,16),'wing':(1,6,17),'stone':(1,8,23),'balustrade':(1,5,14)
        }.get(group,(1,3,13))[lod]
        for m in parts:
            sl=slice(m['f'],m['f']+m['count'])
            keep=covered[ids[sl]]>=cutoff
            if group=='roofline':keep[:]=True
            if group in ('water','hills','ice','cap','geese'):
                # Row-wise grids must stay welded. Select only meshes in the frustum.
                if np.any(keep):keep[:]=True
            if keep.any():select.append(np.nonzero(keep)[0]+m['f'])
        if not select:continue
        sel=np.concatenate(select)
        rows=tri[sel]
        # Split only material seams. Mesh simplification can use colour differences as a constraint.
        width=len(colors)
        if width>65535:raise ValueError('Too many materials')
        key=rows[:,:3].astype('uint64')*width+rows[:,3:4]
        uniques,index=np.unique(key.reshape(-1),return_inverse=True)
        pos=xyz[uniques//width]
        rgb=colors[uniques%width]
        np.column_stack([pos,rgb]).astype('<f4',copy=False).tofile(out/(group+'.vtx'))
        index.astype('<u4').tofile(out/(group+'.idx'))
        info=dict(group=group,faces=len(rows),vertices=len(uniques),pixel_cutoff=cutoff,
                  covered=int(visibility[sel].sum()),centre=int(centre[sel].sum()),
                  object_count=len(select))
        entries.append(info)
        print(group,'faces',len(rows),'centre pixels',info['centre'],flush=True)
    with (out/'batches.json').open('w') as fp:
        print(json.dumps(dict(project=scene['project'],camera=scene['camera'],quality=quality,source=scene['sha256'],
                              batches=entries,scene_faces=n,scene_vertices=len(xyz),
                              range=json.loads((folder/'sightlines.json').read_text())['range']),indent=2),file=fp)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('folder',type=Path)
    parser.add_argument('quality',choices=('study','fine','light'))
    run(**vars(parser.parse_args()))
