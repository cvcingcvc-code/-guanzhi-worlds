"""Check the two edge views of the east gallery against the original, unsimplified quay models."""
import argparse
import json
import subprocess
from pathlib import Path
import numpy as np
from sightlines import geometry


def hits(origin,point,triangles):
    # Möller–Trumbore, double-sided. t=1 reaches the approximated GLB point.
    a,b,c=triangles.astype('float64').transpose(1,0,2)
    ab,ac=b-a,c-a
    delta=point-origin
    cross=np.cross(delta,ac)
    def dot(u,v):return (u*v).sum(axis=1)
    den=dot(ab,cross)
    with np.errstate(divide='ignore',invalid='ignore'):
        u=dot(origin-a,cross)/den
        q=np.cross(origin-a,ab)
        v=dot(delta,q)/den
        t=dot(ac,q)/den
    return t[(u>=0)&(v>=0)&(u+v<=1)&(t>0)&(t<=1.008)]


def inspect(src,out):
    scene,points,tri=geometry(src)
    geometry_file=src/'light.glb'
    result=json.loads(subprocess.check_output(['node','web/tests/coping.mjs',geometry_file]))
    if result['project']!=scene['project'] or scene['sha256']!=result['source']:
        raise ValueError('Different source')
    if result['glb']!=json.loads((src/'light.json').read_text())['sha256']:
        raise ValueError('Non-matching GLB')
    region=[m for m in scene['meshes'] if m['group'].startswith('01 ')]
    result.update(scope='Opaque masonry in collection 01 only. Time 0. Pixel centre, top left origin.',
                  units='fraction along reference ray ending at GLB hit, record first hit per original object until 1.008')
    o=np.array(result['origin'])
    for row in result['rows']:
        outliers=[]
        for part in region:
            indices=tri[part['f']:part['f']+part['count'],:3]
            found=hits(o,np.array(row['point']),points[indices])
            if found.size:outliers.append((round(float(found.min()),6),part['name']))
        row['original']=sorted(outliers)
        print(row['pixel'],row['group'],row['original'][:1])
    with out.open('x') as f:json.dump(result,f,ensure_ascii=False,indent=2);f.write('\n')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('src',type=Path)
    cli.add_argument('out',type=Path)
    inspect(**vars(cli.parse_args()))
