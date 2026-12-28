"""Pigment, plaster and arc length mapped double reveals for the chamber."""
from io import BytesIO
from math import cos,sin,pi,sqrt
import hashlib
from pathlib import Path

import bpy
import numpy as np
from .stage import Mesh, paint
from .earth import place,noise,grains
from .ornament import lunar, scrolls
from coordination.relay import ROOT

# Canonical strokes are stored in Python. These internal names are also stable GLB keys.
MAPS={
    'ceiling': ('井心 · 三兔共耳',lunar.ceiling,3072),
    'fringe': ('垂幔 · 悬叶',scrolls.fringe,2048),
    'field': ('四披 · 千佛',scrolls.field,2560),
    'brocade': ('缘锦 · 宝相花',scrolls.brocade,2048),
    'aureole': ('背光 · 莲焰',scrolls.aureole,2048)
}


def raster(label,preview=False):
    """Pack deterministic RGB PNGs. The checked local cache is expendable."""
    from PIL import Image, __version__
    from .ornament import pen
    from coordination.relay import atomic,load
    from coordination.protocol import require
    name,draw,pixels=MAPS[label]
    size=pixels//2 if preview else pixels
    code=hashlib.sha256((__version__+label+str(size)).encode())
    for module in (pen,lunar if label=='ceiling' else scrolls):
        code.update(Path(module.__file__).read_bytes())
    directory=ROOT/'build/dunhuang/paint'/code.hexdigest()
    require(directory.resolve()==directory,'unexpected texture cache')
    path=directory/(label+'.png')
    meta=directory/'receipt.json'
    if meta.is_file():
        record=load(meta)
        require(path.resolve()==path and record['width']==size,'invalid texture record')
        data=path.read_bytes()
        require(hashlib.sha256(data).hexdigest()==record['sha256'],'altered texture cache')
        with Image.open(BytesIO(data)) as image:
            require(image.size==(size,record['height']) and image.mode=='RGB','invalid bitmap')
            image.verify()
    else:
        import tempfile,os
        directory.mkdir(parents=True,exist_ok=True)
        image=draw(size)
        with tempfile.NamedTemporaryFile(dir=directory,delete=False) as f:
            image.save(f,format='PNG',compress_level=4)
            f.flush()
            os.fsync(f.fileno())
        data=Path(f.name).read_bytes()
        record=dict(name=name,width=size,height=image.height,sha256=hashlib.sha256(data).hexdigest())
        os.replace(f.name,path)
        atomic(meta,record)
    bitmap=bpy.data.images.new(name,width=record['width'],height=record['height'],alpha=False)
    bitmap.filepath_raw='//'+label+'.png'
    bitmap.source='FILE'
    bitmap.pack(data=data,data_len=len(data))
    bitmap['dh_source']=code.hexdigest()
    bitmap['dh_sha256']=record['sha256']
    return bitmap


def pigment(label,preview):
    name=MAPS[label][0]
    mat=paint(name,(1.,1.,1.),.877)
    nt=mat.node_tree
    main=nt.nodes['Principled BSDF']
    main.location=(275,142)
    nt.nodes['Material Output'].location=(608,142)
    texture=place(nt,'TexImage',-475,281,'原创 · 随工程内嵌')
    texture.image=raster(label,preview)
    texture.interpolation='Linear'
    texture.extension='REPEAT' if label in ('brocade','field') else 'EXTEND'
    mat['dh_map']=texture.image.name
    mat['dh_color']=(1.,1.,1.)
    nt.links.new(texture.outputs[0],main.inputs['Base Color'])
    if not preview:
        xyz=place(nt,'TexCoord',-946,-192)
        speck=noise(nt,xyz.outputs['Object'],54.,2.2,-661,-170,.5,0.)
        mix=place(nt,'MixRGB',-324,-230,'砂泥与粉层')
        mix.inputs[0].default_value=.29
        nt.links.new(speck,mix.inputs[1])
        nt.links.new(texture.outputs[0],mix.inputs[2])
        bump=place(nt,'Bump',-117,-129)
        bump.inputs['Strength'].default_value=.22
        bump.inputs['Distance'].default_value=.0029
        nt.links.new(mix.outputs[0],bump.inputs['Height'])
        nt.links.new(bump.outputs[0],main.inputs['Normal'])
        level=place(nt,'MapRange',-98,-440)
        level.inputs['To Min'].default_value=.61
        level.inputs['To Max'].default_value=.96
        nt.links.new(speck,level.inputs['Value'])
        nt.links.new(level.outputs['Result'],main.inputs['Roughness'])
    return mat


def palette(preview=False):
    mats={label:pigment(label,preview) for label in MAPS}
    for name,word,colour in (('clay','甬道 · 素土','94684c'),('red','龛座 · 绛','9e4635'),
        ('stone','窟底 · 铺地','7a5945'),('gold','钩边 · 黄土','dc9a4c'),
        ('base','壁脚 · 砂岩','946650'),('dark','龛内 · 石青','1c4245')):
        mats[name]=grains(word,colour,'mud' if name!='stone' else 'ground',
                          rough=.88,detail=0 if preview else 1)
    return mats


def face(g,name,m,fn,nu,nv,*,uv=lambda u,v:(u,v),rough=.007,seed=407,flip=False):
    """Patch with registered UVs and normal displacement tapered to zero on the seam."""
    u,v=np.meshgrid(np.linspace(0.,1.,nu+1),np.linspace(0.,1.,nv+1))
    xyz=np.stack(np.broadcast_arrays(*fn(u,v),u)[:3],axis=-1)
    st=np.stack(np.broadcast_arrays(*uv(u,v),u)[:2],axis=-1)
    if rough:
        import cv2
        cv2.setNumThreads(1)
        rng=np.random.default_rng(seed)
        normal=np.cross(np.gradient(xyz,axis=1),np.gradient(xyz,axis=0))
        normal/=np.maximum(1.e-12,np.linalg.norm(normal,axis=2,keepdims=True))
        def roughness(samples):
            field=rng.normal(size=(max(3,nv//samples),max(3,nu//samples)))
            return cv2.resize(field,(nu+1,nv+1),interpolation=cv2.INTER_CUBIC)
        fade=np.minimum(1.,8.*np.minimum.reduce((u,v,1.-u,1.-v)))
        loss=.51*roughness(7)+.26*roughness(3)+.112*roughness(1)
        xyz += rough*normal*(loss*fade)[:,:,None]
    if flip:
        xyz=xyz[:,::-1]
        st=st[:,::-1]
    mesh=Mesh()
    mesh.strip(xyz,m,smooth=True)
    ob=mesh.finish(name,g)
    me=ob.data
    uvmap=me.uv_layers.new(name="彩绘")
    ids=np.empty(len(me.loops),np.int32)
    me.loops.foreach_get('vertex_index',ids)
    uvmap.data.foreach_set('uv',st.reshape(-1,2)[ids].astype('f').ravel())
    me.update()
    return ob


def edge_height(x,r,h,radius):
    d=np.maximum(np.abs(x)-(r-radius),0)
    return h-radius+np.sqrt(np.maximum(0.,radius**2-d**2))


def corners(radius,top,wide,y,g,m,name):
    """An uninterrupted painted rim spanning two rounded shoulders and both jambs."""
    rows=[]
    def point(x,z,nx,nz):
        rows.append((x,z,nx,nz))
    for s in np.linspace(.6,top-radius,34,endpoint=False):
        point(-wide,s,-1,0)
    for a in np.linspace(pi,pi/2,20,endpoint=False):
        point(-wide+radius+radius*cos(a),top-radius+radius*sin(a),cos(a),sin(a))
    for x in np.linspace(-wide+radius,wide-radius,72,endpoint=False):
        point(x,top,0.,1.)
    for a in np.linspace(pi/2,0.,20,endpoint=False):
        point(wide-radius+radius*cos(a),top-radius+radius*sin(a),cos(a),sin(a))
    for s in np.linspace(top-radius,.6,34):
        point(wide,s,1.,0.)
    xyz=np.array(rows)
    arc=np.cumsum([0.,*np.linalg.norm(np.diff(xyz[:,:2],axis=0),axis=1)])
    def loc(u,v):
        i=np.rint(u*(len(rows)-1)).astype(int)
        x,z,nx,nz=(xyz[i,j] for j in range(4))
        d=v*.184-.006
        return x+nx*d,y-.012-.036*np.sin(pi*v)**.48,z+nz*d
    face(g,name,m['brocade'],loc,len(rows)-1,10,rough=.0017,
         uv=lambda u,v:(arc[np.rint(u*(len(rows)-1)).astype(int)]/2.945,v))
