"""Relate two cropped Cycles views to original J133 triangles and local material colours."""
import argparse,ctypes as C,json,sys
from pathlib import Path
import numpy as np
from PIL import Image
from batches import bucket
from sightlines import geometry,rail

sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'scripts'))
from audit_frames import inspect
from finish import print_color,PROFILES

def unit(v):return v/np.linalg.norm(v)
def point(v):return np.array([v[0],v[2],-v[1]])

def sample(folder,scene,xyz,tri,library):
    meta=json.loads((folder/'run.json').read_text())
    frame,=inspect(folder)
    cam=scene['camera']
    if (meta['input_sha256']!=scene['sha256'] or frame['frame']!=84 or cam['mm']!=frame['lens'] or
        frame['camera']!=cam['name'] or frame['crop_xywh']!=meta['crop_xywh'] or meta['hidden']):
        raise ValueError('Different projection')
    eye=point(frame['eye'])
    goal=point(meta['target'])
    basis=np.array(cam['matrix'])
    offset=np.array(rail(cam))*[.58,.44,.56]*meta['pose']
    if (np.linalg.norm(eye-basis[:3,:3]@offset-basis[:3,3])>.00001 or
        np.linalg.norm(goal-basis[:3,3]+cam['focus']*basis[:3,2])>.00001):
        raise ValueError('Different travel')
    z=unit(eye-goal)
    x=unit(np.cross([0.,1.,0.],z))
    y=np.cross(z,x)
    matrix=np.eye(4,dtype='<f4')
    matrix[:3,:]=np.stack((x,y,z,eye),axis=1)
    W,H=frame['film_size']
    i,j,w,h=frame['crop_xywh']
    pixels=np.zeros((H,W,3),dtype='uint8')
    pixels[j:j+h,i:i+w]=np.asarray(Image.open(folder/frame['image']).convert('RGB'))
    rgb=print_color(pixels,PROFILES['R02'])[j:j+h,i:i+w]
    ids=np.empty((H,W),dtype='<i4')
    owners=library.resolveSurface
    ptr=C.c_void_p
    owners.argtypes=[ptr,C.c_int,ptr,C.c_int,ptr,C.c_int,C.c_int,C.c_float,C.c_float,ptr]
    owners.restype=None
    owners(xyz.ctypes.data,len(xyz),tri.ctypes.data,len(tri),matrix.ctypes.data,
           W,H,W*cam['mm']/cam['sensor'],cam['clip'][0],ids.ctypes.data)
    return ids[j:j+h,i:i+w],rgb,frame

def measure(folder,plates,lib):
    scene,xyz,tri=geometry(folder)
    if scene['project']!='J133':raise ValueError('Expected J133')
    library=C.CDLL(str(lib.resolve()))
    report=dict(project=scene['project'],source=scene['sha256'],version='R02',views={})
    groups=['arcade','coping','gallery','quay']
    group=np.full(len(tri),-1,dtype='int8')
    for mesh in scene['meshes']:
        key=bucket('J133',mesh)
        if key in groups:group[mesh['f']:mesh['f']+mesh['count']]=groups.index(key)
    parts=np.memmap(folder/'islands.u32',dtype='<u4',mode='r',shape=(len(tri),))
    samples={}
    for side in ('left','right','upper-left','upper-right'):
        ids,rgb,frame=sample(plates/('J133-'+side),scene,xyz,tri,library)
        data=dict(sha256=frame['sha256'],crop=frame['crop_xywh'],materials={})
        report['views'][side]=data
        # Avoid samples at material boundaries. The narrow brass collars
        # can have no such interior and are reported separately.
        m=tri[ids,3].astype('int32')
        m[ids<0]=-1
        g=group[ids]
        inside=(m>=0)&(g>=0)
        for di,dj in ((1,0),(-1,0),(0,1),(0,-1)):
            inside&=(m==np.roll(m,(di,dj),(0,1)))&(g==np.roll(g,(di,dj),(0,1)))
        inside[[0,-1],:]=False
        inside[:,[0,-1]]=False
        # Estimate only indirect light on the east gallery. Exclude the
        # foreground silhouettes and component interfaces from the fit.
        tag=parts[ids].astype('int64')
        valid=inside&(g==0)
        for di,dj in ((1,0),(-1,0),(0,1),(0,-1)):
            valid&=(tag==np.roll(tag,(di,dj),(0,1)))
        for ident in np.unique(tag[valid]):
            mask=(tag==ident)&valid
            for mid in np.unique(m[mask]):
                samples.setdefault((int(ident),int(mid)),[]).append(rgb[mask&(m==mid)])
        for n,key in enumerate(groups):
            rows={}
            data['materials'][key]=rows
            for mid in np.unique(m[(m>=0)&(g==n)]):
                name=scene['materials'][mid]['name']
                mask=(g==n)&(m==mid)
                values=rgb[mask&inside]
                row=dict(pixels=int(mask.sum()),interior=len(values))
                if len(values):row.update(median=np.median(values,axis=0).tolist(),q20_q80=np.percentile(values,[20,80],axis=0).round(2).tolist())
                rows[name]=row
    report['arcade']=[]
    for (ident,mid),hits in sorted(samples.items()):
        pool=np.concatenate(hits)
        if len(pool)<18:continue
        report['arcade'].append(dict(component=ident,index=mid,material=scene['materials'][mid]['name'],
            pixels=len(pool),median=np.median(pool,axis=0).tolist()))
    return report

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder',type=Path)
    cli.add_argument('output',type=Path)
    cli.add_argument('--plates',type=Path,default=Path('evidence/web/light'))
    cli.add_argument('--lib',type=Path,default=Path('build/visibility.so'))
    args=cli.parse_args()
    result=measure(args.folder,args.plates,args.lib)
    with args.output.open('x') as fp:print(json.dumps(result,indent=2,ensure_ascii=False),file=fp)
