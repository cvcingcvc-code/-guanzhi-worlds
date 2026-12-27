// Two physical meshes in one LOD. Check the swept volume independently
// from the frame-rate dependent rendering in the browser.
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import {PerspectiveCamera} from 'three'
const out=resolve(process.env.OUT||'.artifacts/walk/door-model')
const resolveDir=fileURLToPath(new URL('../src/',import.meta.url))
const packed=await build({stdin:{contents:"export * from './knockers';export {doorstep} from './night'",resolveDir},bundle:true,format:'esm',write:false})
const {knockers,doorHinge,doorstep}=await import('data:text/javascript;base64,'+Buffer.from(packed.outputFiles[0].contents).toString('base64'))
const {pair,swing}=knockers()
const eps=1e-5
assert.equal(pair.levels.length,2)
const report={models:[],tolerance:eps,poses:121}
pair.updateMatrixWorld()
let material
for(const [id,level] of pair.levels.entries()){
  const meshes=[]
  level.object.traverse(n=>{if(n.isMesh)meshes.push(n)})
  assert.equal(meshes.length,1)
  const mesh=meshes[0],geometry=mesh.geometry
  const {position:p,normal:n,ink}=geometry.attributes
  const fixed=1,free=2,hinge=.344
  assert.equal(p.count,n.count);assert.equal(p.count,ink.count)
  const faces=geometry.index.count/3
  assert(faces<=(id===0?4500:890))
  for(const index of geometry.index.array)assert(index<p.count)
  material??=mesh.material
  assert.equal(mesh.material,material)
  assert.equal(material.uniforms.angle,swing)
  const sphere=geometry.boundingSphere,box=geometry.boundingBox
  let mobile=0,stationary=0,lowest=Infinity,farPlate=0,deepest=Infinity,closest=Infinity
  const outer=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),tag=ink.array[i*4+3]
    assert([x,y,z,n.getX(i),n.getY(i),n.getZ(i)].every(Number.isFinite))
    if(tag===fixed){
      stationary++
      if(y<-.12&&x<0)farPlate=Math.max(farPlate,z)
      continue
    }
    assert.equal(tag,free)
    assert(x<-.22,'only the near-left ring can move')
    assert(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<eps)
    mobile++
    if(Math.abs(y+.164)<eps&&Math.abs(x+.32)<eps)lowest=Math.min(lowest,z)
    for(let step=0;step<report.poses;step++){
      const a=step*.01,c=Math.cos(a),s=Math.sin(a)
      const ty=c*y+s*(z-hinge),tz=hinge-s*y+c*(z-hinge)
      const m=Math.hypot(x-sphere.center.x,ty-sphere.center.y,tz-sphere.center.z)
      assert(m<=sphere.radius+eps)
      assert(x>=box.min.x-eps&&x<=box.max.x+eps&&ty>=box.min.y-eps&&ty<=box.max.y+eps&&tz>=box.min.z-eps&&tz<=box.max.z+eps)
      deepest=Math.min(deepest,tz)
      if(ty<-.12){
        closest=Math.min(closest,tz)
        if(step===0||step===5)outer[step]=Math.min(outer[step]??Infinity,tz)
      }
    }
  }
  assert(mobile>80&&stationary>70)
  assert(deepest>.313,'no part of the hoop goes through the wooden leaf')
  assert(Math.abs(lowest-farPlate)<eps)
  assert(closest>=farPlate-eps&&outer[5]>outer[0]+.005)
  const origin=mesh.localToWorld(pair.position.clone().set(-.32,0,hinge))
  for(const k of ['x','y','z'])assert(Math.abs(origin[k]-doorHinge[k])<eps)
  assert(Math.abs(origin.z-doorstep+.32)<eps)
  const bytes=Object.values(geometry.attributes).reduce((s,a)=>s+a.array.byteLength,geometry.index.array.byteLength)
  report.models.push({id,vertices:p.count,faces,bytes,mobile,stationary,lowest,farPlate,closest,deepest})
}
const camera=new PerspectiveCamera()
for(const [d,level] of [[1,0],[2.95,1],[2.85,1],[2.68,0],[12,1],[1.4,0]]){
  camera.position.copy(pair.position);camera.position.x-=d
  camera.updateMatrixWorld()
  pair.update(camera)
  assert.equal(pair.getCurrentLevel(),level)
  assert.equal(pair.levels.filter(k=>k.object.visible).length,1)
}
pair.traverse(node=>node.geometry?.dispose())
material.dispose()
await mkdir(out,{recursive:true})
await writeFile(out+'/rings.json',JSON.stringify(report,null,2)+'\n')
console.log('OK plate contact, single hinge, two distances',JSON.stringify(report))
