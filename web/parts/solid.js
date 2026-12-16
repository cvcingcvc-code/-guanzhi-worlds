/** High-detail orthographic rasterization for software-only clients, using the GLB loader's real buffers. */
import {Color,DataUtils,Vector3} from 'three'
import bytes from './solid.wasm'
const up=new Vector3(0,1,0)
const shade=component=>component<=.0031308?12.92*component:1.055*Math.pow(component,1/2.4)-.055
const block=(n,unit=16)=>Math.ceil(n/unit)*unit
function mapAxes(view,target,scale,width,height){
  const x=new Vector3().crossVectors(up,view).normalize().multiplyScalar(scale)
  const y=new Vector3().crossVectors(x,view)
  const z=view.clone().multiplyScalar(scale)
  const basis=[...x,...y,...z]
  return (position,row)=>{
    const delta=new Vector3().subVectors(position,target)
    row.set(basis)
    row.set([width*.5+x.dot(delta),height*.5+y.dot(delta),z.dot(delta)],9)
  }
}
const coeff=t=>[t.r,t.g,t.b]
export async function software(canvas,environment){
  if(!environment?.isPMREMTexture)throw Error('Need a prefiltered environment')
  const {instance}=await WebAssembly.instantiate(Uint8Array.from(atob(bytes),v=>v.charCodeAt(0)))
  const k=instance.exports
  const ctx=canvas.getContext('2d',{alpha:true,willReadFrequently:true})
  if(!ctx)throw Error('No 2D context')
  let offset=Number(k.__heap_base.value)
  function reserve(n){
    if(!Number.isSafeInteger(n)||n<0||offset+n>80*1024*1024)throw Error('Invalid geometry size')
    const address=offset
    offset+=block(n)
    return address
  }
  function allocate(){
    const gap=offset-k.memory.buffer.byteLength
    if(gap>0)k.memory.grow(Math.ceil(gap/65536))
  }
  const shadowMax=1152,shadow=reserve(shadowMax*shadowMax*4)
  const lut=reserve(4096),atlas=reserve(6*5460*16)
  const axes=reserve(48),setup=reserve(40*4)
  const cursor=offset
  allocate()
  const table=new Uint8Array(k.memory.buffer,lut,4096)
  for(let i=0;i<4096;i++)table[i]=Math.round(255*shade(i/4095))
  const map=new Float32Array(k.memory.buffer,atlas,6*5460*4)
  let at=0
  for(const layer of environment.image)for(const level of layer.mipmaps)
    for(const word of level.data)map[at++]=DataUtils.fromHalfFloat(word)
  if(at!==map.length)throw Error('Invalid environment')
  let model,screenStride=0,output=0,px=0,frame=null
  function modelData(rig){
    const chunks=[]
    let vCount=0,iCount=0
    for(const node of rig.layers){
      const entry={node,start:iCount,begin:vCount}
      node.traverse(mesh=>{
        if(!mesh.isMesh)return
        const g=mesh.geometry,data=g.attributes
        if(!data?.color||!g.index||g.index.count%3||data.position.count!==data.color.count||
            data.position.count!==data.normal.count)throw Error('Invalid attributes')
        vCount+=data.position.count
        iCount+=g.index.count
      })
      chunks.push({...entry,n:iCount-entry.start,count:vCount-entry.begin})
    }
    offset=cursor
    const vertex=reserve(vCount*32),index=reserve(iCount*4)
    const uv=reserve(12*vCount),projected=reserve(12*vCount)
    const material=reserve((1+rig.palette.size)*32)
    screenStride=offset
    frame=null
    allocate()
    const vertices=new Float32Array(k.memory.buffer,vertex,vCount*8)
    const indices=new Uint32Array(k.memory.buffer,index,iCount)
    const mats=new Float32Array(k.memory.buffer,material,(1+rig.palette.size)*8)
    mats.set([...new Color('#8c9697'),0,0,0,0,.88])
    let v=0,i=0,slot=1
    for(const {node} of chunks){
      node.traverse(mesh=>{
        if(!mesh.isMesh)return
        const {position,normal,color}=mesh.geometry.attributes
        const m=rig.palette.get(mesh)
        if(!m)throw Error('Missing study material')
        mats.set([...coeff(m.color),...coeff(m.emissive),m.metalness,m.roughness],slot*8)
        const src=mesh.geometry.index.array
        for(let j=0;j<src.length;j++){
          if(src[j]>=position.count)throw Error('Index outside position buffer')
          indices[i++]=src[j]+v
        }
        const s=node.scale
        for(let j=0;j<position.count;j++){
          const o=v++*8
          vertices[o]=position.getX(j)*s.x
          vertices[o+1]=position.getY(j)*s.y
          vertices[o+2]=position.getZ(j)*s.z
          vertices[o+3]=normal.getX(j)
          vertices[o+4]=normal.getY(j)
          vertices[o+5]=normal.getZ(j)
          vertices[o+6]=color.getX(j)
          vertices[o+7]=slot
        }
        slot++
      })
    }
    if(i!==iCount||v!==vCount||slot!==rig.palette.size+1)throw Error('Incomplete model')
    return {vertex,index,uv,projected,material,chunks,rig}
  }
  function setSize(w,h){
    if(w*h>2260000||w<1||h<1)throw Error('Canvas size')
    if(canvas.width!==w||canvas.height!==h){
      canvas.width=w
      canvas.height=h
      frame=null
    }
  }
  function draw(stage,eye,target,unit){
    if(stage.rig!==model?.rig)model=modelData(stage.rig)
    const {vertex,index,uv,projected,material,chunks}=model
    const w=canvas.width,h=canvas.height
    if(!frame){
      offset=screenStride
      px=reserve(16*w*h)
      output=reserve(4*w*h)
      allocate()
      frame=new ImageData(new Uint8ClampedArray(k.memory.buffer,output,4*w*h),w,h)
    }
    const stale=stage.shadowKey!==model.shadowKey
    // Changing the camera leaves the light-space surface unchanged.
    // Use a smaller dynamic depth pass only when an assembly is moving.
    const side=!stage.travel ? shadowMax : stale ? 544 : model.side
    const key=stage.key
    const axis=new Vector3().subVectors(key.position,key.target.position).normalize()
    const row=new Float32Array(k.memory.buffer,axes,12)
    const screen=mapAxes(eye,target,h/(2*unit),w,h)
    const lamp=mapAxes(axis,key.target.position,side/(2*key.shadow.camera.right),side,side)
    const cast=stale||model.side!==side
    if(cast)k.wipe(0,shadow,side*side)
    k.wipe(px,0,w*h)
    for(const {node,start,begin,n,count} of chunks){
      if(!node.visible)continue
      if(cast){
        lamp(node.position,row)
        k.project(vertex+begin*32,uv+begin*12,count,axes)
        k.cast(uv,index+start*4,n,side,shadow)
      }
      screen(node.position,row)
      k.project(vertex+begin*32,projected+begin*12,count,axes)
      k.visible(projected,index+start*4,n,w,h,px)
    }
    model.shadowKey=stage.shadowKey
    model.side=side
    const powers=[...eye,stage.scene.environmentIntensity]
    const sources=stage.scene.children.filter(c=>c.isDirectionalLight)
    for(const light of sources){
      const d=new Vector3().subVectors(light.position,light.target.position).normalize()
      const half=d.clone().add(eye).normalize()
      powers.push(...d,...light.color.clone().multiplyScalar(light.intensity),...half,Math.max(0,1-d.dot(half))**5)
    }
    const hemi=stage.scene.children.find(c=>c.isHemisphereLight)
    powers.push(...hemi.groundColor.clone().multiplyScalar(hemi.intensity),...hemi.color.clone().multiplyScalar(hemi.intensity))
    if(powers.length!==40)throw Error('Invalid lighting')
    new Float32Array(k.memory.buffer,setup,40).set(powers)
    k.light(px,w*h,output,vertex,uv,material,shadow,side,atlas,lut,setup,stage.mode==='clay')
    ctx.putImageData(frame,0,0)
  }
  return {setSize,draw,shadowMap:{},dispose(){model=null;frame=null}}
}
