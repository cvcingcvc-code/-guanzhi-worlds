"""Reduce the packed cloth stream while bounding the world-space error.

Input and output use ordinary float32 glTF attributes. Only animated deltas on
painted figures are rounded. Bind positions, colours, weights, pose matrices,
cameras, water, architecture and all timing data remain unaltered.
"""
import argparse
from hashlib import sha256
import json
from math import floor, log2, sqrt
from pathlib import Path
import struct

import numpy as np


def unpack(path):
    raw=path.read_bytes()
    magic,version,size,length,kind=struct.unpack_from('<5I',raw)
    assert (magic,version,size,kind)==(0x46546C67,2,len(raw),0x4E4F534A)
    end=20+length
    doc=json.loads(raw[20:end])
    length,kind=struct.unpack_from('<2I',raw,end)
    assert (length,kind)==(size-end-8,0x004E4942)
    assert doc['buffers']==[{'byteLength':length}]
    return doc,bytearray(raw[end+8:]),sha256(raw).hexdigest()


def write(path,doc,data):
    text=json.dumps(doc,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode()
    text+=b' '*(-len(text)%4)
    with path.open('xb') as f:
        f.write(struct.pack('<5I',0x46546C67,2,28+len(text)+len(data),len(text),0x4E4F534A))
        f.write(text)
        f.write(struct.pack('<2I',len(data),0x004E4942))
        f.write(data)


def narrow(doc,data,source):
    mural=doc['scenes'][0]['extras']['mural']
    assert 'rounding' not in mural and mural.get('skins')
    limit=mural['toleranceM']
    clip,=doc['animations']
    parts={p['node']:p for p in mural['motion']}
    used=set()

    def floats(key,stride):
        accessor=doc['accessors'][key]
        view=doc['bufferViews'][accessor['bufferView']]
        assert not accessor.get('byteOffset') and not view.get('byteStride') and not view['buffer']
        assert accessor['componentType']==5126 and view['byteLength']==4*stride*accessor['count']
        return np.frombuffer(data,offset=view['byteOffset'],count=accessor['count']*stride,dtype='<f4'
                             ).reshape(-1,stride)

    records=[]
    for channel in clip['channels']:
        target=channel['target']
        if target['path']!='weights':
            continue
        node=target['node']
        original=parts[node]
        attrs=doc['nodes'][node]
        primitive,=doc['meshes'][attrs['mesh']]['primitives']
        if '_DH_INK' not in primitive['attributes']:
            continue
        assert original['method'] in ('morph','skin+morph')
        sampler=clip['samplers'][channel['sampler']]
        assert sampler['interpolation']=='LINEAR'
        targets=primitive['targets']
        weights=floats(sampler['output'],1).reshape(-1,len(targets)).astype('f8')
        assert weights.shape==(len(mural['motionFrames']),original['targets'])
        # These skins bind every vertex rigidly to one joint. Include any
        # near-unit scale from the exporter's matrix decomposition.
        assert not any(c['target']['node']==node and c['target']['path']!='weights'
                       for c in clip['channels'])
        amplification=1.
        if 'skin' in attrs:
            assert 'JOINTS_0' in primitive['attributes']
            skin=doc['skins'][attrs['skin']]
            joints=skin['joints']
            assert joints==doc['nodes'][skin['skeleton']]['children'] and 'inverseBindMatrices' not in skin
            for channel in clip['channels']:
                target=channel['target']
                if target['node'] in joints and target['path']=='scale':
                    scales=clip['samplers'][channel['sampler']]
                    assert scales['interpolation']=='LINEAR'
                    amplification=max(amplification,float(np.abs(floats(scales['output'],3)).max()))
            assert amplification<1.0001
        # At pose k, the change is at most sum_j |w_kj| * ||delta_j||.
        # This convex bound also holds between adjacent poses for LINEAR glTF
        # interpolation. Keep extra space for arithmetic in the browser.
        terms=np.abs(weights)*amplification
        l1=float(terms.sum(axis=1).max())
        error=original['maxSampleErrorM']
        remaining=limit-error
        assert l1>0 and remaining>0
        unit=2.**floor(log2(.875*remaining*2/(sqrt(3)*l1)))
        deltas=[]
        changed=[]
        for target in targets:
            index=target['POSITION']
            assert index not in used
            used.add(index)
            xyz=floats(index,3)
            before=xyz.astype('f8')
            xyz[:]=np.rint(before/unit)*unit+0.
            diff=xyz-before
            deltas.append(float(np.linalg.norm(diff,axis=1).max()))
            changed.append(diff.ravel())
            doc['accessors'][index].update(min=xyz.min(axis=0).tolist(),max=xyz.max(axis=0).tolist())
        extra=float((terms@deltas).max())
        assert extra<=remaining and error+extra<=limit
        # Independently transform each vertex's actual signed corrections
        # through every sampled pose. Block the multiplication to bound memory.
        changed=np.stack(changed)
        measured=0.
        for first in range(0,len(weights),16):
            xyz=(weights[first:first+16]@changed).reshape(-1,3)
            measured=max(measured,float(np.linalg.norm(xyz,axis=1).max()))
        assert measured*amplification<=extra+1.e-12
        records.append(dict(node=node,name=original['name'],frames=len(weights),targets=len(targets),
                            vertices=changed.shape[1]//3,maxCorrectionM=measured,
                            stepM=unit,largestWeightSum=l1/amplification,scaleBound=amplification,
                            beforeM=error,addedBoundM=extra,
                            combinedBoundM=error+extra))
    assert records
    mural['rounding']=dict(sourceRaw=source,objects=records,limitM=limit,
                           maxCombinedBoundM=max(r['combinedBoundM'] for r in records))
    return mural['rounding']


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('input',type=Path)
    cli.add_argument('output',type=Path)
    args=cli.parse_args()
    doc,data,source=unpack(args.input)
    stats=narrow(doc,data,source)
    write(args.output,doc,data)
    print(len(stats['objects']),'parts, maximum bound in metres',stats['maxCombinedBoundM'])
