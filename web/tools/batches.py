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
        if group=='coping' and scene['project']=='J133':
            # The stepped piers each hide the next one from both offline projectors.
            # A damp, indirect base colour for missed texels only, estimated from the
            # oblique Cycles reference. Keep the caps, metal and top course intact.
            pier=np.array([m['name'] in ('驳岸石 · 0','驳岸石 · 1') for m in scene['materials']])[uniques%width]
            if not pier.any():raise ValueError('Missing pier stone')
            rgb[pier]*=np.array([.051,.074,.076],dtype='f')
        if group in ('coping','arcade') and scene['project']=='J133':
            # Median colours in deep shade from the two oblique views, for the
            # indirect colour only. Do not spread lantern highlights behind a post.
            swatches={'临河杉木':(26,14,9),'铜活 · 黄铜':(55,29,9),'黑漆 · 门槛':(9,9,9),
                      '桥石 · 白麻':(40,43,38),'竹篾':(46,27,14),'桩头 · 锻铁':(17,14,13)}
            for material,m in enumerate(scene['materials']):
                shade=swatches.get(m['name'])
                if shade:
                    rgb[(uniques%width)==material]=np.maximum(1./255.,np.square(np.array(shade)/166.))
        if group=='arcade' and scene['project']=='J133':
            # Changes in timber value depend on where each beam lies with respect
            # to the lamps. Retain shared vertices and the original material seams.
            survey=Path(__file__).resolve().parents[2]/'evidence/web/W75lookup/indirect.json'
            evidence=json.loads(survey.read_text())
            if evidence['source']!=scene['sha256']:raise ValueError('Different gallery')
            component=np.empty(len(uniques),dtype='<u4')
            component[index]=np.repeat(ids[sel],3)
            for item in evidence['arcade']:
                mid=item['index']
                if scene['materials'][mid]['name']!=item['material']:raise ValueError('Different palette')
                shade=np.array(item['median'])
                matched=(component==item['component'])&(uniques%width==mid)
                rgb[matched]=np.maximum(1./255.,np.square(shade/166.))
        if group=='lantern' and scene['project']=='J133':
            # Seen only from the ends of the dolly. Blender's emission strength
            # saturates the folded paper to white in the generic material palette.
            paper,=(m for m in parts if m['name']=='东4 · 挑灯 · 褶纸')
            use=((uniques//width)>=paper['v'])&((uniques//width)<paper['v']+paper['n'])
            # Mark the affected vertices, but leave the original palette in
            # place until simplification so nearby lamps cannot change.
            ribs,=(m for m in parts if m['name']=='东4 · 挑灯 · 竹丝')
            thin=((uniques//width)>=ribs['v'])&((uniques//width)<ribs['v']+ribs['n'])
            patch=np.zeros((len(uniques),4),dtype='uint8')
            for mid in ribs['palette']:
                if scene['materials'][mid]['name'] in ('箍篾 · 淡竹','箍篾 · 老竹'):
                    patch[thin&(uniques%width==mid),0]=1
            for mid,display in zip(paper['palette'],[(238,190,155),(246,206,179)],strict=True):
                if not scene['materials'][mid]['name'].startswith('灯衣 · '):raise ValueError('Changed lamp material')
                shade=np.rint(255*((np.array(display)/255.+.055)/1.055)**2.4)
                patch[use&(uniques%width==mid)]=[2,*shade]
            if not np.any(patch[:,0]==2):raise ValueError('Missing lantern')
            patch.tofile(out/'lantern.patch')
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
