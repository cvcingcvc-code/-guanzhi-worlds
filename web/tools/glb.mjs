/** Package unlit glTF with quantized world-space geometry. Also validate an expanded equivalent. */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join, dirname } from 'node:path'
import { MeshoptSimplifier as simplify, MeshoptEncoder as encode, MeshoptDecoder as decode } from 'meshoptimizer'
import validator from 'gltf-validator'

const [dir,file,record] = process.argv.slice(2)
if (!record) throw new Error('Usage: node web/tools/glb.mjs batches-directory out.glb record.json')
const scene = JSON.parse(await readFile(join(dir,'batches.json'),'utf8'))
const small = scene.quality === 'light'
const compact = (v) => Buffer.from(v.buffer,v.byteOffset,v.byteLength)
const f4 = (v) => Buffer.alloc((4-v%4)%4)
const u32 = (...values) => {const b=Buffer.alloc(values.length*4); values.forEach((v,i)=>b.writeUInt32LE(v,i*4));return b}
const start = performance.now()
await Promise.all([simplify.ready,encode.ready,decode.ready])
const allowances = {
  water:[6200,1600],hills:[4800,1800],trunk:[15600,4800],willow:[32400,8200],grass:[3200,900],
  town:[3300,1350],bridge:[17900,6300],quay:[6400,2400],coping:[2500,1720],roofline:[336,336],gallery:[57900,16600],arcade:[11900,3920],lantern:[13000,4300],
  boat:[46700,15600],wares:[8600,2600],tea:[24500,9200],
  winter:[37800,14200],palace:[48400,19400],stone:scene.project==='S82'?[3400,1120]:[16000,4100],balustrade:[14500,4850],censer:[7800,2650],cap:[15600,5900],
  tiles:[32400,10000],hall:[32300,9800],gate:[23300,7800],geese:[9160,5550],wing:[29400,11000],ice:[3800,940]
}
const batches=[]
function sameOrCyclic(index, roundtrip) {
  const back = new index.constructor(roundtrip.buffer)
  for(let i=0;i<index.length;i+=3) {
    let ok=false
    for(let j=0; j<3; ++j) {
      if(index[i]===back[i+j] && index[i+1]===back[i+(j+1)%3] && index[i+2]===back[i+(j+2)%3])ok=true
    }
    if(!ok)throw new Error('Index winding changed at triangle '+i/3)
  }
}

async function reduce(source){
  const {group,faces,vertices}=source
  const raw = await readFile(join(dir,group+'.vtx'))
  const tri = await readFile(join(dir,group+'.idx'))
  if(raw.byteLength!==vertices*24 || tri.byteLength!==faces*12)throw new Error('Incomplete source '+group)
  const pos=new Float32Array(raw.buffer,raw.byteOffset,vertices*6)
  const idx=new Uint32Array(tri.buffer,tri.byteOffset,faces*3)
  const target=Math.min(faces,allowances[group][small?1:0])
  const flags=['Prune','Permissive','RegularizeLight']
  const weights=group==='water'||group==='hills'?[0,0,0]:[.015,.02,.01]
  const tolerance=small?.102:.04
  let [index,error]= target<faces ? simplify.simplifyWithAttributes(idx,pos,6,pos,6,[0,0,0,...weights],null,target*3,tolerance,flags) : [idx,0]
  if(scene.project==='J133'&&group==='lantern'){
    // The distant silk is sampled as a continuous surface beyond the two columns.
    // Keep every other lamp on exactly the same simplification path.
    const patch=await readFile(join(dir,'lantern.patch'))
    if(patch.length!==vertices*4)throw Error('Unexpected lantern correction')
    let end=0
    for(let i=0;i<index.length;i+=3){
      const x=index[i],y=index[i+1],z=index[i+2]
      const omit=Number(patch[x*4]===1)+Number(patch[y*4]===1)+Number(patch[z*4]===1)
      if(omit===3)continue
      if(omit)throw Error('Mixed silk and bamboo')
      index[end++]=x;index[end++]=y;index[end++]=z
    }
    console.log('Subpixel ribs removed after simplification:',(index.length-end)/3)
    index=index.slice(0,end)
    for(let i=0;i<vertices;i++)if(patch[i*4]===2)
      for(let j=0;j<3;j++)pos[i*6+3+j]=patch[i*4+1+j]/255
  }
  if(!index.length)return
  const [map,n]=encode.reorderMesh(index,true,true)
  const low=Array(3).fill(Infinity),high=Array(3).fill(-Infinity)
  for(let i=0;i<map.length;i++){
    if(map[i]===0xffffffff)continue
    for(let j=0;j<3;j++){low[j]=Math.min(low[j],pos[i*6+j]);high[j]=Math.max(high[j],pos[i*6+j])}
  }
  const scale=high.map((v,j)=>Math.max(1.e-6,v-low[j]))
  const data=Buffer.alloc(n*12)
  for(let i=0;i<map.length;i++){
    const ix=map[i]
    if(ix===0xffffffff)continue
    if(ix>=n)throw new Error('Invalid remap')
    for(let j=0;j<3;j++){
      data.writeUInt16LE(Math.round(65535*(pos[i*6+j]-low[j])/scale[j]),ix*12+j*2)
      data[ix*12+8+j]=Math.round(255*pos[i*6+3+j])
    }
  }
  const indices=n<=65534?Uint16Array.from(index):index
  const description={...source,goal:target,triangles:index.length/3,kept:n,error,lower:low,span:scale}
  batches.push({name:group,description,data,indices})
  console.log(group,faces,'->',index.length/3,'target',target,'vertices',n)
}

for (const part of scene.batches)await reduce(part)

const label='EXT_meshopt_compression'
function serialize(compress) {
  const used=['KHR_mesh_quantization','KHR_materials_unlit']
  const required=['KHR_mesh_quantization']
  if(compress){used.push(label);required.push(label)}
  const {camera,source,project,quality,range}=scene
  const doc={
    asset:{version:'2.0',generator:'Guanzhi · river and palace study',extras:{project,source,camera,quality,range}},
    extensionsUsed:used,extensionsRequired:required,
    scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[
      {name:'Baked palette',doubleSided:true,extensions:{KHR_materials_unlit:{}},
       pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.9}}
    ],buffers:[],bufferViews:[],accessors:[]
  }
  const chunks=[]
  let actual=0,raw=0
  function view(data,stride,mode,sourceIndices=null){
    const count=data.byteLength/stride
    const target=mode==='ATTRIBUTES'?34962:34963
    const v={buffer:compress?1:0,target,byteOffset:raw,byteLength:data.byteLength}
    if(target===34962)v.byteStride=stride
    let blob=data
    if(compress){
      blob=encode.encodeGltfBuffer(data,count,stride,mode,0)
      const back=new Uint8Array(count*stride)
      decode.decodeGltfBuffer(back,count,stride,blob,mode)
      if(sourceIndices)sameOrCyclic(sourceIndices,back)
      else if(!data.equals(back))throw new Error('Attribute round trip failed')
      v.extensions={[label]:{buffer:0,byteOffset:actual,byteLength:blob.byteLength,byteStride:stride,count,mode}}
    }
    actual+=blob.byteLength+f4(blob.byteLength).length
    raw+=data.byteLength+f4(data.byteLength).length
    chunks.push(blob,f4(blob.byteLength))
    return doc.bufferViews.push(v)-1
  }
  for(const {name,description:d,data,indices} of batches){
    const bufferView=view(data,12,'ATTRIBUTES')
    const ind=view(compact(indices),indices.BYTES_PER_ELEMENT,'TRIANGLES',indices)
    const position=doc.accessors.push({
      bufferView,componentType:5123,type:'VEC3',normalized:true,count:d.kept,
      min:[0,0,0],max:d.span.map(v=>v>1.e-6?65535:0)
    })-1
    const color=doc.accessors.push({
      bufferView,byteOffset:8,componentType:5121,type:'VEC3',normalized:true,count:d.kept
    })-1
    const elements=doc.accessors.push({
      bufferView:ind,componentType:indices.BYTES_PER_ELEMENT===2?5123:5125,type:'SCALAR',count:indices.length
    })-1
    const mesh=doc.meshes.push({name,primitives:[{attributes:{POSITION:position,COLOR_0:color},indices:elements,material:0}]})-1
    doc.scenes[0].nodes.push(doc.nodes.push({name,mesh,translation:d.lower,scale:d.span})-1)
  }
  doc.buffers.push({byteLength:actual})
  if(compress)doc.buffers.push({byteLength:raw,extensions:{[label]:{fallback:true}}})
  const json=Buffer.from(JSON.stringify(doc))
  const js=Buffer.concat([json,f4(json.length).fill(32)])
  const bin=Buffer.concat(chunks)
  if(bin.length!==actual)throw new Error('Incorrect chunk length')
  return Buffer.concat([u32(0x46546c67,2,28+js.length+bin.length),u32(js.length,0x4e4f534a),js,u32(bin.length,0x004e4942),bin])
}

const expanded=serialize(false),glb=serialize(true)
const proof=await validator.validateBytes(new Uint8Array(expanded),{maxIssues:8})
if(proof.issues.numErrors){console.error(proof.issues);throw new Error('Invalid base glTF')}
const report={...scene,batches:batches.map(b=>b.description),triangles:batches.reduce((s,b)=>s+b.description.triangles,0),
  encoding:{validator:validator.version(),expanded:proof.issues,codec:label,roundtrip:'every attribute and cyclic triangle index triple checked'},
  bytes:glb.length,expanded:expanded.length,sha256:createHash('sha256').update(glb).digest('hex'),
  seconds:Math.round(performance.now()-start)/1000}
for(const path of [file,record])await mkdir(dirname(path),{recursive:true})
await writeFile(file,glb)
await writeFile(record,JSON.stringify(report,null,2)+'\n')
console.log('GLB',report.triangles,'triangles',glb.length,'bytes from',expanded.length,'in',report.seconds,'s')
