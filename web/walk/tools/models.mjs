// The exhibition has three carefully framed views per world. For free movement, use
// the two complete study models instead. Preserve their mesh transforms and baked AO.
import {readFile,writeFile} from 'node:fs/promises'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer'
import {Color, Vector3} from 'three'
export async function cook(name,out){
  const raw=await readFile(new URL('../../parts/assets/'+name+'.glb',import.meta.url))
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')
  await MeshoptSimplifier.ready
  scene.updateMatrixWorld(true)
  const vertices=[],indices=[]
  scene.traverse(m=>{
    if(!m.isMesh)return
    const {position,color}=m.geometry.attributes
    const xyz=new Float32Array(position.count*3)
    // Source positions are normalized ushort. Work in floats before baking world space.
    const p=new Vector3()
    for(let i=0;i<position.count;i++)p.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld).toArray(xyz,i*3)
    const input=new Uint32Array(m.geometry.index.array)
    const lit=m.material.emissive.getHex()!==0
    const moving=name==='boat'&&m.name.startsWith('07_')&&!m.name.endsWith('_6')
    const fraction=lit?.8:name==='boat'?.18:.123
    const [ib]=MeshoptSimplifier.simplify(input,xyz,3,Math.floor(input.length*fraction/3)*3,.021,['Prune','Permissive'])
    const lookup=new Map()
    for(const id of ib){
      if(!lookup.has(id)){
        const c=new Color().fromBufferAttribute(color,id).multiply(m.material.color).multiplyScalar(name==='boat'?1.65:1.22)
        if(lit)c.setHex(0xffd287)
        c.convertLinearToSRGB()
        lookup.set(id,vertices.length/4)
        vertices.push(...xyz.subarray(id*3,id*3+3),
          Math.min(255,Math.round(c.r*255)) | Math.min(255,Math.round(c.g*255))<<8 |
          Math.min(255,Math.round(c.b*255))<<16 | ((moving?10:lit?2:1)<<24))
      }
      indices.push(lookup.get(id))
    }
  })
  const n=vertices.length/4
  if(n>=65536)throw Error('Model requires rebatching')
  const b=Buffer.alloc(8+10*n+2*indices.length)
  b.writeUInt32LE(n);b.writeUInt32LE(indices.length,4)
  for(let i=0;i<n;i++){
    const at=8+i*10
    for(let j=0;j<3;j++)b.writeInt16LE(Math.round(vertices[i*4+j]*2000),at+2*j)
    b.writeUInt32LE(vertices[4*i+3],at+6)
  }
  indices.forEach((id,i)=>b.writeUInt16LE(id,8+10*n+i*2))
  await writeFile(out,b)
  console.log(name,n,'vertices',indices.length/3,'triangles',b.length,'bytes')
}
