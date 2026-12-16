"""Cross-check the moved atmosphere branch, archived shots and the inputs used to place the soundtrack."""
import argparse,json
from pathlib import Path
from PIL import Image
import numpy as np
from audit_frames import inspect
from present import save,sha
from restore import catalog


def read(path):
    return json.loads(path.read_text())


def inspect_scene(label):
    root=Path('evidence/jiangnan')
    original,control={'J91':('J56','K05base'),'J92':('J82','K01arch')}[label]
    new_folder=root/label
    old_folder=root/original
    a,=catalog()[original]
    b,=catalog()[label]
    scene=read(new_folder/'run.json')
    if (not scene['reopened'] or scene['external_files']!=0 or scene['sha256']!=b['delta']['compressed_sha256'] or
        scene['settings']['source_sha256']!=a['sha256'] or scene['settings']['base']!=original):
        raise ValueError('Wrong atmosphere or missing checkpoint')
    rows=inspect(new_folder)
    row,=rows
    cross=root/'air'/control
    ref,=[v for v in inspect(cross) if v['image']=='weighted-0084.png']
    if read(cross/'run.json')['input_sha256']!=a['sha256']:raise ValueError('Wrong A/B source')
    for k in ('camera','samples','frame','size','seed','eye','rotation','lens'):
        if row[k]!=ref[k]:raise ValueError(('Render setup changed',k))
    def pixels(folder,r):
        with Image.open(folder/r['image']) as data:return np.array(data.convert('RGB'))
    delta=np.abs(pixels(cross,ref).astype('int16')-pixels(new_folder,row))
    if delta.any():raise ValueError('Candidate does not reproduce the reference')
    inputs=read(Path('showcase/films/soundtrack/wind.json'))['inputs']
    checks=['trajectory','voyage','rain','arbor','wake','berth','scull']
    if label=='J92':checks+=['headroom','silhouette']
    comparisons={}
    guide={}
    for key in checks:
        x,y=[p/'qa'/(key+'.json') for p in (old_folder,new_folder)]
        old,fresh=map(read,(x,y))
        if key in ('trajectory','scull') and inputs[str(x)]!=sha(x):
            raise ValueError('Stale sound timing '+str(x))
        identity={'trajectory':'sha256','rain':'asset','arbor':'source','berth':'asset','silhouette':'source'}.get(key,'project')
        if old.pop(identity)!=a['sha256'] or fresh.pop(identity)!=b['sha256']:raise ValueError(key+' source mismatch')
        if key=='trajectory' and (old.pop('project')!=original+'.blend' or fresh.pop('project')!=label+'.blend'):
            raise ValueError('Unrecognized project filename')
        if not fresh.get('passed',True):raise ValueError('Safety check failed '+key)
        if label=='J91' and key=='voyage':
            # The two projects save different test resolutions. Repeat the projection
            # at the source's width. Require exact equality with the complete original.
            matched=y.with_name('voyage-608.json')
            cross=read(matched)
            if (cross.pop('guide_width_override')!=608 or cross.pop('project')!=b['sha256'] or cross!=old):
                raise ValueError('Camera or geometry changed at matching projection size')
            xg,yg=old['framing'],fresh['framing']
            xy=lambda g:np.asarray(g['guide'],dtype=np.float64)
            d=np.abs(xy(xg)-xy(yg))
            bounds=max(abs(xg['closest_to_edges'][i]-yg['closest_to_edges'][i]) for i in xg['edges'])
            if (d.shape!=(168,7) or d[:,6].any() or not max(d.max(),bounds)<1.01e-7):
                raise ValueError('Unexpected change at native projection size')
            guide=dict(reference_width=608,new_width=704,matched_guide=sha(matched),
                       native_max_normalized=float(d.max()),native_max_edge_change=bounds,
                       native_max_px_at_1920=float(d.max()*1920),full_guide_equal_at_608=True)
            # All metadata, margins in world space, speed and the entire path
            # must still agree even for the 704px guide.
            for k in ('guide','closest_to_edges'):
                del xg[k],yg[k]
        if fresh!=old:
            raise ValueError(('Non-identity data changed',key,[k for k in set(old)|set(fresh) if old.get(k)!=fresh.get(k)]))
        comparisons[key]=dict(reference=sha(x),actual=sha(y))
    return dict(source=original,candidate=label,original_sha256=a['sha256'],candidate_sha256=b['sha256'],
        region='full frame',frame=84,trial=ref['sha256'],reopened=row['sha256'],size=row['size'],
        rgb_max_error=int(delta.max()),rgb_different_px=int((delta.any(axis=2)).sum()),checks=comparisons,projection=guide,
        test='With equal projection width, parsed QA documents match after omitting only project identifiers and the width flag. J91 native 704-wide margins are also checked against 608. Original pose and scull data also match all corresponding soundtrack input hashes.')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    data=[inspect_scene(k) for k in ('J91','J92')]
    save(args.output,data)
    print('Two exact image matches and',sum(len(d['checks']) for d in data),'matched checks')
