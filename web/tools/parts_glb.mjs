/** Convert the rigid studies to two independent animated GLBs and verify the compression round-trip. */
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {MeshoptEncoder as enc,MeshoptDecoder as dec} from 'meshoptimizer'
import validator from 'gltf-validator'
import assert from 'node:assert/strict'

const [input,out,light,curve="soft"]=process.argv.slice(2)
assert(["direct","soft"].includes(curve))
if(!input||!out)throw Error('Use Blender extraction folder, new output and optional vertex occlusion folder')
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const json=async file=>JSON.parse(await readFile(file,'utf8'))
const u32=(...v)=>Buffer.from(new Uint32Array(v).buffer)
const asBuf=arr=>Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength)
const pad=(n,byte=0)=>Buffer.alloc((4-n%4)%4,byte)
const ext='EXT_meshopt_compression',quant='KHR_mesh_quantization'
const v3=(arr,i)=>[arr[i],arr[i+1],arr[i+2]]
await Promise.all([enc.ready,dec.ready])
await mkdir(out,{recursive:true})

function face(x,y,z) {
  const a=x[0]-z[0],b=x[1]-z[1],c=x[2]-z[2],d=y[0]-z[0],e=y[1]-z[1],f=y[2]-z[2]
  return [b*f-c*e,c*d-a*f,a*e-b*d]
}
const norm=normal=>Math.hypot(...normal)
function pack(buffer,ambient,offset,span) {
  const f=new Float32Array(buffer.buffer,buffer.byteOffset,buffer.byteLength/4)
  const stride=ambient?16:12
  const points=Buffer.alloc(f.length/6*stride)
  const ids=[]
  const unique=new Map()
  const min=Array(3).fill(65535),max=[0,0,0]
  let original=0,collapsed=0,inverted=0,dropped=0,area=0,error=0
  for(let i=0;i<f.length;i+=18){
    const xyz=[0,6,12].map(t=>v3(f,i+t))
    const before=face(...xyz)
    const surface=norm(before)/2
    if(!surface){original++;continue}
    area+=surface
    const units=xyz.map(pos=>pos.map((x,d)=>Math.round((x-offset[d])/span*65535)))
    const after=face(...units)
    if(!norm(after)){collapsed++;dropped+=surface;continue}
    if(before.reduce((dot,n,d)=>dot+n*after[d],0)<0){inverted++;dropped+=surface;continue}
    for(let corner=0;corner<3;corner++){
      const index=i+corner*6
      const p=unique.size*stride
      const n=v3(f,index+3)
      assert(Math.abs(norm(n)-1)<.001,'Non-unit normal')
      for(let axis=0;axis<3;axis++){
        const v=units[corner][axis]
        const delta=Math.abs(v/65535*span+offset[axis]-f[index+axis])
        error=Math.max(error,delta)
        points.writeUInt16LE(v,p+axis*2)
        points.writeInt8(Math.round(n[axis]*127),p+8+axis)
        if(ambient)points[p+12+axis]=ambient[index/6]
        min[axis]=Math.min(min[axis],v)
        max[axis]=Math.max(max[axis],v)
      }
      const key=points.toString('latin1',p,p+stride)
      if(!unique.has(key))unique.set(key,unique.size)
      ids.push(unique.get(key))
    }
  }
  const order=new Uint32Array(ids)
  const [map,count]=enc.reorderMesh(order,true,true)
  const sorted=Buffer.alloc(count*stride)
  assert.equal(count,unique.size)
  for(let i=0;i<count;i++)points.copy(sorted,map[i]*stride,i*stride,(i+1)*stride)
  const ix=count<=65534?new Uint16Array(order):order
  return {data:sorted,ix,stride,min,max,count,
    stats:{vertices:count,triangles:ix.length/3,original,collapsed,inverted,dropped,area,max_axis_error_m:error}}
}
function cyclic(a,b){
  const same=new a.constructor(b.buffer,b.byteOffset,a.length)
  for(let i=0;i<a.length;i+=3){
    const t=a[i]===same[i]?0:a[i]===same[i+1]?1:2
    for(let j=0;j<3;j++)if(a[i+j]!==same[i+((t+j)%3)])throw Error('Index corruption')
  }
}
function material(m){
  const pbr={baseColorFactor:[...m.albedo,1],metallicFactor:m.metal,roughnessFactor:m.rough}
  const result={name:m.name,pbrMetallicRoughness:pbr,doubleSided:true}
  if(m.emission>0)result.emissiveFactor=m.albedo.map(k=>Math.min(k*m.emission,1))
  return result
}
function soften(material,ambient) {
  // Translucent silk and the long rings of sparse vertices at the foot of each column
  // need a much gentler falloff than a cluster of short, recessed beams.
  const weight=material==='窗纱' ? .42 :
    ['朱髹','stone','ashlar'].includes(material) ? .53 :
    material.endsWith('釉') ? .80 : .76
  return ambient.map(v=>Math.round((1-weight*(1-v/255))*63)*255/63+.5)
}
async function collect(name,file){
  const root=join(input,name),source=await json(join(root,file))
  const saved=await json('docs/snapshots/'+source.source+'.json')
  assert.equal(source.sha256,saved.sha256)
  assert.equal(source.groups.length,name==='bay'?8:7)
  const layers=[]
  for(const group of source.groups){
    assert.equal(group.translation.length,48)
    const parts=[]
    const low=Array(3).fill(Infinity),high=Array(3).fill(-Infinity)
    for(const entry of group.parts){
      const data=await readFile(join(root,entry.file))
      assert.equal(data.length,entry.faces*3*24)
      assert.equal(sha(data),entry.sha256)
      const f=new Float32Array(data.buffer,data.byteOffset,data.length/4)
      for(let i=0;i<f.length;i+=6)for(let k=0;k<3;k++){
        low[k]=Math.min(low[k],f[i+k])
        high[k]=Math.max(high[k],f[i+k])
      }
      let ambient
      if(light){
        ambient=await readFile(join(light,name,entry.file+'.ao'))
        assert.equal(ambient.length,entry.faces*3)
        if(curve==="soft")ambient=soften(entry.material,ambient)
      }
      parts.push({entry,data,ambient})
    }
    const span=Math.max(...high.map((x,i)=>x-low[i]))
    const primitives=[]
    for(const {entry,data,ambient} of parts){
      const record=pack(data,ambient,low,span)
      assert(record.count&&record.stats.triangles,'Empty primitive')
      record.material=Object.keys(source.materials).indexOf(entry.material)
      assert(record.material>=0)
      record.stats.material=entry.material
      primitives.push(record)
    }
    layers.push({...group,low,high,span,primitives})
  }
  return {source,layers}
}
function build({source:s,layers},compress){
  const names=[quant,...(compress?[ext]:[])]
  const doc={
    asset:{version:'2.0',generator:'观止 · 山河 | 构件拆装',extras:{source:s.source,sha256:s.sha256}},
    extensionsUsed:names,extensionsRequired:names,scene:0,scenes:[{name:s.source,nodes:[],extras:{eye:s.eye}}],
    meshes:[],nodes:[],materials:Object.values(s.materials).map(material),buffers:[],bufferViews:[],accessors:[],
    animations:[{name:'拆装',samplers:[],channels:[]}]}
  const bytes=[]
  let at=0,raw=0
  const accessor=obj=>doc.accessors.push(obj)-1
  function append(buf){
    const start=at,filler=pad(buf.length)
    bytes.push(buf,filler)
    at+=buf.length+filler.length
    return start
  }
  function block(buf,count,stride,ix=null){
    const mode=ix?'TRIANGLES':'ATTRIBUTES'
    const part={target:ix?34963:34962,buffer:0,byteLength:buf.length}
    if(!ix)part.byteStride=stride
    if(compress){
      const pack=enc.encodeGltfBuffer(buf,count,stride,mode,0)
      const unpack=new Uint8Array(count*stride)
      dec.decodeGltfBuffer(unpack,count,stride,pack,mode)
      if(ix)cyclic(ix,unpack)
      else assert(buf.equals(unpack))
      part.buffer=1
      part.byteOffset=raw
      part.extensions={[ext]:{buffer:0,byteOffset:append(pack),byteLength:pack.length,byteStride:stride,count,mode}}
      raw+=buf.length+pad(buf.length).length
    }else part.byteOffset=append(buf)
    return doc.bufferViews.push(part)-1
  }
  function channel(values,type,range={}){
    const buf=asBuf(new Float32Array(values))
    const bufferView=doc.bufferViews.push({buffer:0,byteOffset:append(buf),byteLength:buf.length})-1
    return accessor({bufferView,componentType:5126,count:type==='VEC3'?values.length/3:values.length,type,...range})
  }
  const t=channel(Array.from({length:49},(_,i)=>i/24),'SCALAR',{min:[0],max:[2]})
  const motion=doc.animations[0]
  for(const {name,translation,low,high,span,primitives} of layers){
    const built=[]
    for(const {data,ix,stride,min,max,count,material} of primitives){
      const bufferView=block(data,count,stride)
      const ind=block(asBuf(ix),ix.length,ix.BYTES_PER_ELEMENT,ix)
      const attr=(byteOffset,componentType,other={})=>accessor({bufferView,componentType,byteOffset,count,
        normalized:true,type:'VEC3',...other})
      const attributes={POSITION:attr(0,5123,{min,max}),NORMAL:attr(8,5120)}
      if(stride===16)attributes.COLOR_0=attr(12,5121)
      const indices=accessor({bufferView:ind,componentType:ix.BYTES_PER_ELEMENT===2?5123:5125,count:ix.length,type:'SCALAR'})
      built.push({attributes,indices,material})
    }
    const mesh=doc.meshes.push({name,primitives:built})-1
    const node=doc.nodes.push({name,mesh,translation:low,scale:[span,span,span],extras:{label:name,low,high}})-1
    doc.scenes[0].nodes.push(node)
    const values=[...translation,translation.at(-1)].flatMap(p=>p.map((x,k)=>x+low[k]))
    const output=channel(values,'VEC3')
    const sampler=motion.samplers.push({input:t,output,interpolation:'LINEAR'})-1
    motion.channels.push({sampler,target:{node,path:'translation'}})
  }
  doc.buffers.push({byteLength:at})
  if(compress)doc.buffers.push({byteLength:raw,extensions:{[ext]:{fallback:true}}})
  const meta=Buffer.from(JSON.stringify(doc)),header=Buffer.concat([meta,pad(meta.length,32)])
  const binary=Buffer.concat(bytes)
  assert.equal(binary.length,at)
  return Buffer.concat([u32(0x46546c67,2,28+header.length+at),u32(header.length,0x4e4f534a),header,u32(at,0x004e4942),binary])
}

for(const key of ['bay','boat']){
  const obj=await collect(key,'motion.json')
  const expanded=build(obj,false),file=build(obj,true)
  const proof=await validator.validateBytes(new Uint8Array(expanded),{maxIssues:10})
  if(proof.issues.numErrors){console.error(proof.issues);throw Error('Invalid expanded GLB')}
  const groups=obj.layers.map(({name,low,high,primitives})=>({name,low,high,parts:primitives.map(p=>p.stats)}))
  const totals=groups.flatMap(g=>g.parts).reduce((out,p)=>{
    for(const k of ['vertices','triangles','original','collapsed','inverted','dropped','area'])out[k]=(out[k]??0)+p[k]
    out.max_axis_error_m=Math.max(out.max_axis_error_m??0,p.max_axis_error_m)
    return out
  },{})
  assert.equal(totals.triangles+totals.original+totals.collapsed+totals.inverted,obj.source.triangles)
  const report={source:obj.source.source,blend:obj.source.sha256,extraction:sha(await readFile(join(input,key,'motion.json'))),
    sha256:sha(file),bytes:file.length,expanded:expanded.length,groups,totals,
    validation:{software:validator.version(),expanded:proof.issues,compression:'attribute bytes and every cyclic triangle triple checked'},
    timeline:{fps:24,frames:48,duration:2,max_motion_error_m:obj.source.max_motion_error_m},ambient:!!light,...(light&&curve==='soft'?{response:curve}:{})}
  console.log(key,file.length,expanded.length,proof.issues.numWarnings,totals)
  await writeFile(join(out,key+'.glb'),file)
  await writeFile(join(out,key+'.json'),JSON.stringify(report,null,2)+'\n')
}
