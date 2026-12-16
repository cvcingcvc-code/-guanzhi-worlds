/** Real geometry rasterization for software-only clients. The host canvas presents the resulting RGBA buffer. */
import * as T from 'three'
import bytes from './span.wasm'
import type {Shot} from './scenes'
import type {flight} from './flock'
import type {precipitation} from './weather'

type BufferSet={pos:number;index:number;vertices:number;faces:number;kind:number;hidden:boolean}
type Actor=ReturnType<typeof flight>
type Drops=ReturnType<typeof precipitation>
type Kernel={
  memory:WebAssembly.Memory
  __heap_base:WebAssembly.Global
  clear:(depth:number,colors:number,px:number)=>void
  draw:(...p:number[])=>void
  shade:(...p:number[])=>void
  weather:(...p:number[])=>number
}

const flip=new T.Matrix4().makeScale(1,-1,-1)
const word=(r:number,g:number,b:number)=>r|(g<<8)|(b<<16)
const sky=(rgb:number)=>word(rgb>>16,rgb>>8&255,rgb&255)
const byte=(v:number)=>Math.min(255,Math.round(Math.sqrt(v)*166))
const emission=(v:number)=>Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055))
const p=new T.Vector3()

function pixels(texture:T.Texture){
  const src=texture.image as HTMLImageElement|ImageBitmap
  const canvas=document.createElement('canvas')
  const w=canvas.width=src.width,h=canvas.height=src.height
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!
  if(!texture.flipY){ctx.translate(0,h);ctx.scale(1,-1)}
  ctx.drawImage(src,0,0)
  return {bytes:ctx.getImageData(0,0,w,h).data,w,h}
}
let compiled:Promise<WebAssembly.Module>|undefined
export async function raster(ctx:CanvasRenderingContext2D,model:T.Object3D,lens:T.PerspectiveCamera,
                           front:T.Texture,back:T.Texture,meta:Shot,weather:Drops,actors:Actor|null,detail?:T.Texture,clouds?:T.Texture){
  compiled??=WebAssembly.compile(bytes)
  const instance=await WebAssembly.instantiate(await compiled)
  const k=instance.exports as unknown as Kernel
  let cursor=Number(k.__heap_base.value)
  function space(count:number){
    const start=cursor
    cursor+=Math.ceil(count/16)*16
    if(!Number.isSafeInteger(cursor)||start>cursor||cursor>208*1024*1024)throw new Error('Raster memory limit')
    const left=cursor-k.memory.buffer.byteLength
    if(left>0)k.memory.grow(Math.ceil(left/65536))
    return start
  }
  const put=(a:ArrayBufferView)=>{
    const ptr=space(a.byteLength)
    new Uint8Array(k.memory.buffer,ptr,a.byteLength).set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength))
    return ptr
  }
  const matrix=(ptr:number,m:T.Matrix4)=>{
    const a=new Float32Array(k.memory.buffer,ptr,12)
    const v=m.elements
    for(let i=0;i<12;i++)a[i]=v[(i%4)*4+Math.floor(i/4)]
  }
  const ref=space(48),live=space(48),relative=space(48),toWorld=space(48)
  const basis=flip.clone().multiply(lens.matrixWorldInverse)
  const fx=lens.projectionMatrix.elements[0]*.5
  matrix(ref,basis)
  function lamp(texture:T.Texture){
    const {w,h,bytes}=pixels(texture)
    return {w,h,rgba:put(bytes),z:space(w*h*4)}
  }
  const hero=lamp(front),aux=lamp(back),extra=detail?lamp(detail):undefined
  if(extra&&(extra.w!==aux.w||extra.h!==aux.h))throw new Error('Different auxiliary projections')
  const clear=clouds?pixels(clouds):undefined
  const dome=clear?{rgba:put(clear.bytes),w:clear.w,h:clear.h}:null
  const groups:BufferSet[]=[]
  let largest=0
  function add(geo:T.BufferGeometry,copies:number,kind:number,hidden:boolean,matrix?:T.Matrix4,lantern=false){
    const xyz=geo.getAttribute('position'),col=geo.getAttribute('color'),indices=geo.getIndex()!
    const vertices=xyz.count*copies,faces=indices.count*copies/3
    if(!Number.isInteger(faces)||!col||col.count!==xyz.count)throw new Error('Inconsistent triangle attributes')
    const numbers=new Uint32Array(faces*3)
    for(let i=0;i<indices.count;i++){
      const index=indices.getX(i)
      if(!Number.isInteger(index)||index>=xyz.count||index<0)throw new Error('Invalid mesh index')
      for(let j=0;j<copies;j++)numbers[j*indices.count+i]=index+j*xyz.count
    }
    const index=put(numbers)
    const pos=space(vertices*16)
    largest=Math.max(largest,vertices)
    const coord=new Float32Array(k.memory.buffer,pos,vertices*4)
    const tint=new Uint32Array(k.memory.buffer,pos,vertices*4)
    for(let i=0;i<vertices;i++){
      const j=i%xyz.count
      if(matrix)p.fromBufferAttribute(xyz,j).applyMatrix4(matrix).toArray(coord,i*4)
      const channel=lantern&&col.getX(j)>.8&&col.getZ(j)<.97?emission:byte
      const color=word(channel(col.getX(j)),channel(col.getY(j)),channel(col.getZ(j)))
      tint[i*4+3]=(hidden?0x80000000:0)|(kind<<24)|color
    }
    return {pos,index,vertices,faces,kind,hidden}
  }

  model.updateMatrixWorld(true)
  model.traverse(node=>{
    if(!(node instanceof T.Mesh))return
    const name=node.name
    const kind=name==='water'?1:name==='geese'?5:name==='boat'?6:name==='willow'?7:name==='arcade'?9:meta.detail?.includes(name)?8:0
    groups.push(add(node.geometry,1,kind,meta.hidden.includes(name),node.matrixWorld,meta.source==='J133'&&name==='lantern'))
  })
  const flock=actors?.flock
  const birds=flock?add(flock.geometry,flock.count,5,true):undefined
  const proxy=flock?new T.Mesh(flock.geometry,flock.material):undefined
  const rotation=new T.Matrix4()
  const liveGroups=groups.filter(g=>g.kind!==5)
  // Active geese use an unlit colour. Draw them directly to the finished
  // colour buffer and the same depth field before precipitation.
  if(birds){
    const a=new Uint32Array(k.memory.buffer,birds.pos,birds.vertices*4)
    for(let i=3;i<a.length;i+=4)a[i]|=0xff000000
  }
  const scratch=space(largest*12)
  const cell=put(weather.mesh.geometry.getAttribute('cell').array)
  const life=put(weather.mesh.geometry.getAttribute('life').array)
  for(const map of [hero,aux]){
    const primary=map===hero
    for(const g of groups){
      if(!primary&&g.hidden)continue
      k.draw(g.pos,g.vertices,g.index,g.faces,scratch,ref,map.w,map.h,fx*map.w*(primary?1:meta.scale),
             lens.near,map.z,0,g.kind,0,0)
    }
  }
  if(extra){
    const subset=groups.filter(x=>x.kind===8)
    if(!subset.length||subset.length!==meta.detail?.length||subset.some(g=>!g.hidden))
      throw new Error('Missing detail group')
    // Share the original occluders and restore all objects in this lighting pass.
    new Uint8Array(k.memory.buffer,extra.z,aux.w*aux.h*4).set(new Uint8Array(k.memory.buffer,aux.z,aux.w*aux.h*4))
    for(const g of subset){
      k.draw(g.pos,g.vertices,g.index,g.faces,scratch,ref,extra.w,extra.h,fx*extra.w*meta.scale,
             lens.near,extra.z,0,g.kind,0,0)
    }
  }
  const skyRGB=sky(meta.sky)
  const report=space(16)
  const fixed=cursor
  const eye=new T.Matrix4(),world=new T.Matrix4(),transform=new T.Matrix4()
  const stationary=(g:BufferSet)=>g.kind===0||g.kind===8||g.kind===9
  const masonry=liveGroups.filter(stationary)
  const moving=liveGroups.filter(g=>!stationary(g))
  const river=meta.scene==='river'&&moving.length>0
  // The two snow layers are already shaded. Along the river only the quays stay still.
  const immobile=meta.scene==='snow'&&liveGroups.every(stationary)
  const heldMatrix=new T.Matrix4()
  let held=false
  const metrics={reused:false,calls:0,triangles:0,rasterBytes:k.memory.buffer.byteLength,weatherPixels:0,primary:0,neighbours:0,back:0,unlit:0}
  let z=0,ground=0,quay=0,color=0,rgba=0,w=0,h=0,target:ImageData
  function frame(camera:T.PerspectiveCamera,time:number,rain:number,manual=false){
    const canvas=ctx.canvas
    if(w!==canvas.width||h!==canvas.height||(manual&&river&&!quay)){
      held=false
      w=canvas.width; h=canvas.height
      cursor=fixed
      z=space(w*h*4)
      quay=manual&&river?space(w*h*4):0
      ground=birds||quay?space(w*h*4):0
      color=space(w*h*4)
      rgba=space(w*h*4)
      target=new ImageData(new Uint8ClampedArray(k.memory.buffer,rgba,w*h*4),w,h)
      metrics.rasterBytes=k.memory.buffer.byteLength
    }
    camera.updateMatrixWorld(true)
    metrics.triangles=metrics.calls=0
    metrics.reused=held&&manual&&camera.matrixWorld.equals(heldMatrix)
    if(metrics.reused&&!river){
      // Restore the clean pixels before compositing the new particles into RGBA.
      const memory=new Uint8Array(k.memory.buffer)
      memory.copyWithin(rgba,color,color+4*w*h)
      if(ground)memory.copyWithin(z,ground,ground+4*w*h)
    }else{
      function draw(items:BufferSet[]){
        for(const g of items){
          k.draw(g.pos,g.vertices,g.index,g.faces,scratch,live,w,h,w*fx,lens.near,z,color,g.kind,time,rain)
          metrics.triangles+=g.faces
          metrics.calls++
        }
      }
      if(!metrics.reused){
        held=false
        eye.multiplyMatrices(flip,camera.matrixWorldInverse)
        world.multiplyMatrices(camera.matrixWorld,flip)
        matrix(live,eye)
        matrix(toWorld,world)
        matrix(relative,transform.multiplyMatrices(basis,world))
        k.clear(z,color,w*h)
      }
      if(river&&manual){
        // The first pass resolves visible quay fragments into their own colour slots.
        // Moving vertices always start against the original, unmodified quay depth.
        const mem=new Uint8Array(k.memory.buffer)
        if(metrics.reused){
          mem.copyWithin(z,ground,ground+4*w*h)
          mem.copyWithin(color,quay,quay+4*w*h)
        }else{
          draw(masonry)
          mem.copyWithin(ground,z,z+4*w*h)
          mem.copyWithin(quay,color,color+4*w*h)
          heldMatrix.copy(camera.matrixWorld)
          held=true
        }
        // The boat, leaves and reflected waves must see the same depth field.
        draw(moving)
      }else draw(liveGroups)
      k.shade(w,h,w*fx,z,color,rgba,relative,toWorld,ref,
        hero.w,hero.h,hero.rgba,hero.z,aux.w,aux.h,aux.rgba,aux.z,meta.scale,skyRGB,time,rain,...meta.fog,report,extra?.rgba??0,extra?.z??0,
        dome?.rgba??0,dome?.w??0,dome?.h??0,manual?quay:0)
      const read=new Uint32Array(k.memory.buffer,report,4)
      metrics.primary=read[0]
      metrics.neighbours=read[1]
      metrics.back=read[2]
      metrics.unlit=read[3]
      if(manual&&immobile){
        // After shading, the albedo buffer is scratch space. Depth is still needed for flakes.
        const memory=new Uint8Array(k.memory.buffer)
        memory.copyWithin(color,rgba,rgba+4*w*h)
        if(ground)memory.copyWithin(ground,z,z+4*w*h)
        heldMatrix.copy(camera.matrixWorld)
        held=true
      }
    }
    if(birds&&flock?.visible&&proxy){
      flock.updateMatrixWorld(true)
      const a=new Float32Array(k.memory.buffer,birds.pos,birds.vertices*4)
      const n=flock.geometry.getAttribute('position').count
      for(let i=0;i<flock.count;i++){
        flock.getMatrixAt(i,rotation)
        rotation.premultiply(flock.matrixWorld)
        flock.getMorphAt(i,proxy)
        for(let j=0;j<n;j++){
          proxy.getVertexPosition(j,p)
          p.applyMatrix4(rotation).toArray(a,(i*n+j)*4)
        }
      }
      k.draw(birds.pos,birds.vertices,birds.index,birds.faces,scratch,live,w,h,w*fx,lens.near,z,rgba,birds.kind,time,rain)
      metrics.triangles+=birds.faces
      metrics.calls++
    }
    metrics.weatherPixels=0
    if(weather.mesh.visible){
      const n=weather.mesh.geometry.instanceCount
      metrics.weatherPixels=k.weather(w,h,w*fx,lens.near,z,rgba,live,cell,life,n,meta.scene==='river'?1:0,time,rain)
      metrics.calls++
    }
    ctx.putImageData(target,0,0)
  }
  return {frame,metrics}
}
