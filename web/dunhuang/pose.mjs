/** Reduce the heavily subdivided extremities of a single glTF pose. All other
 * bytes of the artist's geometry, including face, ornaments and UV seams, survive.
 */
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {MeshoptSimplifier} from 'meshoptimizer'
import {createHash} from 'node:crypto'
import validator from 'gltf-validator'

const [input,output]=process.argv.slice(2)
assert.ok(input && output?.endsWith('.glb'))
const raw=await readFile(input)
const end=20+raw.readUInt32LE(12), binary=raw.subarray(end+8)
const doc=JSON.parse(raw.subarray(20,end))
const viewBytes=doc.bufferViews.map(({buffer,byteOffset,byteLength})=>{
  assert.equal(buffer,0)
  return binary.subarray(byteOffset,byteOffset+byteLength)
})
const info=doc.scenes[0].extras
assert.ok(info.face && !info.reduction && doc.buffers.length===1)
const full=await validator.validateBytes(new Uint8Array(raw),{maxIssues:0})
assert.equal(full.issues.numErrors,0,JSON.stringify(full.issues))
await MeshoptSimplifier.ready
const reduced=info.reduction={source:createHash('sha256').update(raw).digest('hex'),triangles:info.counts.triangles,
  vertices:info.counts.vertices,objects:[],fullWarnings:full.issues.numWarnings}
const component={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}
const read=accessor=>{
  const b=viewBytes[accessor.bufferView], type=component[accessor.componentType]
  return new type(b.buffer,b.byteOffset,b.length/type.BYTES_PER_ELEMENT)
}
const write=(a,array,count)=>{
  viewBytes[a.bufferView]=Buffer.from(array.buffer,array.byteOffset,array.byteLength)
  a.count=count
  if (a.min) {
    const step=array.length/count
    for(let i=0;i<step;i++) {
      let lo=Infinity,hi=-Infinity
      for(let p=i;p<array.length;p+=step) {lo=Math.min(lo,array[p]);hi=Math.max(hi,array[p])}
      a.min[i]=lo
      a.max[i]=hi
    }
  }
}
for (const mesh of doc.meshes) {
  if(!/^持莲 · (手臂与指|足) [LR]$/.test(mesh.name)) continue
  assert.equal(mesh.primitives.length,1)
  const part=mesh.primitives[0]
  assert.ok(!Object.hasOwn(part.attributes,'TEXCOORD_0'))
  const {POSITION,NORMAL,COLOR_0}=part.attributes
  assert.equal(doc.accessors[COLOR_0].componentType,5123)
  const vertex=doc.accessors[POSITION], source=doc.accessors[part.indices]
  const pos=read(vertex),idx=read(source),norm=read(doc.accessors[NORMAL]),dye=read(doc.accessors[COLOR_0])
  const n=vertex.count, t=idx.length/3
  const attributes=new Float32Array(n*6)
  for(let i=0;i<n;i++) for(let j=0;j<3;j++) {
    attributes[6*i+j]=norm[3*i+j]
    attributes[6*i+3+j]=dye[4*i+j]/65535
  }
  const hand=mesh.name.includes('手')
  const limit=hand ? .00038 : .00064
  const [smaller,error]=MeshoptSimplifier.simplifyWithAttributes(
    new Uint32Array(idx),pos,3,attributes,6,[.001,.001,.001,.007,.007,.007],null,
    3*Math.floor(t*(hand ? .22 : .15)),limit,['LockBorder','ErrorAbsolute','PreserveFolds'])
  assert.ok(smaller.length>0 && smaller.length<=idx.length && error<=limit+1e-6)
  // Preserve original positions and colours. Renumber on first use only.
  const oldToNew=new Int32Array(n).fill(-1), order=[]
  for(let i=0;i<smaller.length;i++) {
    const old=smaller[i]
    if(oldToNew[old]<0) {oldToNew[old]=order.length;order.push(old)}
    smaller[i]=oldToNew[old]
  }
  for(const i of Object.values(part.attributes)) {
    const a=doc.accessors[i], values=read(a), stride=values.length/n
    const slice=new values.constructor(order.length*stride)
    for(const [j,k] of order.entries()) for(let m=0;m<stride;m++) slice[j*stride+m]=values[k*stride+m]
    write(a,slice,order.length)
  }
  source.componentType=order.length<65535?5123:5125
  write(source,new component[source.componentType](smaller),smaller.length)
  info.counts.vertices-=n-order.length
  info.counts.triangles-=t-smaller.length/3
  reduced.objects.push({name:mesh.name,from:t,to:smaller.length/3,error,limit})
}
assert.equal(reduced.objects.length,4)
const chunks=[]
let size=0
for (const [i,bytes] of viewBytes.entries()) {
  const view=doc.bufferViews[i]
  view.byteOffset=size
  view.byteLength=bytes.length
  const pad=Buffer.alloc((4-bytes.length%4)%4)
  size+=bytes.length+pad.length
  chunks.push(bytes,pad)
}
doc.buffers[0].byteLength=size
const json=Buffer.from(JSON.stringify(doc))
const meta=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)])
const u32=(...data)=>Buffer.from(new Uint32Array(data).buffer)
const result=Buffer.concat([u32(0x46546c67,2,28+size+meta.length,meta.length,0x4e4f534a),
  meta,u32(size,0x004e4942), ...chunks])
await writeFile(output,result,{flag:'wx'})
console.log(reduced,info.counts)
