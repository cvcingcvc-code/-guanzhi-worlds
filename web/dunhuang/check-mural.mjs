/** CPU-side round trip. Blender world points are independent of Three's transforms and mixer. */
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {MeshBasicMaterial,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'meshoptimizer/decoder'
import {Poses,Trail,start} from './trail.ts'

const [asset,samples,out] = process.argv.slice(2)
const bytes = await readFile(asset)
const truth = JSON.parse(await readFile(samples))
assert.equal(truth.sha256,createHash('sha256').update(bytes).digest('hex'))
const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
const mural = gltf.scene.userData.mural
const trail = new Trail(mural)
const mixer = new Poses(gltf)
const camera = gltf.cameras[0].clone()
const objects = new Map()
let triangles=0
gltf.scene.traverse(node=>{
  if (!node.isMesh) return
  assert.ok(node.material instanceof MeshBasicMaterial)
  assert.ok(node.geometry.attributes.color && node.geometry.attributes._dh_wash)
  triangles+=node.geometry.index.count/3
  objects.set(gltf.parser.associations.get(node).nodes,node)
})
assert.equal(triangles,gltf.scene.userData.counts.triangles)

const convert = ([x,y,z])=>new Vector3(x,z,-y)
function nearest(mesh,point) {
  let best=Infinity, index=-1
  const v=new Vector3()
  for (let i=0;i<mesh.geometry.attributes.position.count;i++) {
    const d = mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).distanceToSquared(point)
    if (d<best) {best=d; index=i}
  }
  assert.ok(index>=0 && best<.00001,JSON.stringify({index,errorM:Math.sqrt(best),name:mesh.name}))
  return index
}
const maximum=()=>({frames:0,projected:0,points:0,maxPixelError:0,maxPointErrorM:0})
const info = {sha256:truth.sha256,blend:truth.blend,triangles,animations:gltf.animations.length,
  duration:trail.seconds,checks:{sampled:maximum(),interpolated:maximum()},nodes:{}}
const matches = new Map()
for (const sample of truth.frames) {
  const group=sample.key?'sampled':'interpolated'
  const stat=info.checks[group]
  stat.frames++
  const t = (sample.frame-trail.first)/(trail.last-trail.first)
  trail.set(camera,{...start(),at:t},16/9)
  mixer.setTime(t*trail.seconds)
  gltf.scene.updateMatrixWorld()
  for (const point of sample.points) {
    const p=convert(point).project(camera)
    const err=Math.hypot((1+p.x)*960-point[3],(1-p.y)*540-point[4])
    assert.ok(Number.isFinite(err))
    stat.maxPixelError=Math.max(stat.maxPixelError,err)
    stat.projected++
  }
  for (const part of mural.motion) {
    const object=objects.get(part.node)
    assert.ok(object,part.name)
    const points=sample.motion[part.node].map(convert)
    if (!matches.has(part.node)) matches.set(part.node,points.map(p=>nearest(object,p)))
    const indices=matches.get(part.node)
    const result = info.nodes[part.node] ??= {name:part.name,method:part.method,sampled:0,interpolated:0}
    for (const [i,point] of points.entries()) {
      const p = object.getVertexPosition(indices[i],new Vector3()).applyMatrix4(object.matrixWorld)
      const error = p.distanceTo(point)
      stat.maxPointErrorM=Math.max(stat.maxPointErrorM,error)
      result[group]=Math.max(result[group],error)
      stat.points++
    }
  }
}
// A route-bound mesh must remain at its current pose while time passes on the
// water and leaves. The inverse must hold if a visitor pauses wind and scrubs.
const clocks=info.clocks={pathTracks:mixer.pathTracks,ambient:mixer.moving,
  onPath:{parts:mixer.linked.size,movedM:0,heldDriftM:0},
  atRest:{parts:mural.motion.length-mixer.linked.size,movedM:0,heldDriftM:0}}
function positions(free,path) {
  mixer.setTime(free,path)
  gltf.scene.updateMatrixWorld()
  const result=new Map()
  for (const [node,ids] of matches) {
    const object=objects.get(node)
    result.set(object,ids.map(i=>object.getVertexPosition(i,new Vector3()).applyMatrix4(object.matrixWorld)))
  }
  return result
}
const atStart=positions(0,0)
for (const scale of [1/7,1/3,1/2,4/5,1]) {
  const t=scale*trail.seconds
  for(const follow of [false,true]) for(const [node,values] of positions(follow?0:t,follow?t:0)) {
    const linked=mixer.linked.has(node)
    const section=linked?clocks.onPath:clocks.atRest
    const field=linked===follow?'movedM':'heldDriftM'
    for(const [i,value] of values.entries())
      section[field]=Math.max(section[field],value.distanceTo(atStart.get(node)[i]))
  }
}
mixer.dispose()
await writeFile(out,JSON.stringify(info,null,2)+'\n',{flag:'wx'})
console.log(info.checks)
console.log(clocks)
for (const section of [clocks.onPath,clocks.atRest]) assert.ok(section.heldDriftM<.000001)
if (clocks.pathTracks) assert.ok(clocks.onPath.movedM>0)
if (clocks.ambient) assert.ok(clocks.atRest.movedM>0)
assert.ok(info.checks.sampled.maxPixelError<.02)
if (mural.motionFrames) assert.ok(info.checks.interpolated.maxPixelError<.02)
assert.ok(info.checks.sampled.maxPointErrorM<mural.toleranceM+.00005)
console.log('OK',asset)
