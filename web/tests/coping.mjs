/** Return a ray from an oblique view to the original projector. No scene files are modified. */
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const f=process.argv[2]
const edge=process.argv.length>3&&!process.argv[3].endsWith(".glb")?process.argv.slice(3):['641,302','644,310','648,320','651,333','655,346','644,280','652,288','670,308,-1','672,313,-1']
const data=await readFile(f)
const asset=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
const info=asset.parser.json.asset.extras
const arch=info.project==='J134'
assert(arch||info.project==='J133')
const pixels=arch?['296,162,-1','299,162,-1','291,163,-1','293,163,-1','296,163,-1',
 '295,162,-1','298,162,-1','292,163,-1','294,163,-1','297,163,-1','297,168,0','308,168,0']:edge
assert.equal(info.quality,'light')
const rows=[]
const ref=info.camera
assert.equal(ref.frame,84)
const lens=new T.PerspectiveCamera(T.MathUtils.radToDeg(2*Math.atan(ref.sensor/(16/9)/ref.mm/2)),16/9,.12,ref.clip[1])
new T.Matrix4().set(...ref.matrix.flat()).decompose(lens.position,lens.quaternion,lens.scale)
lens.updateMatrixWorld(true)
const camera=lens.clone()
const range=new T.Vector3(...info.range).multiply(arch?new T.Vector3(.64,.55,.63):new T.Vector3(.58,.44,.56))
const target=lens.position.clone().addScaledVector(lens.getWorldDirection(new T.Vector3()),ref.focus)
const view=asset.scene
view.traverse(ob=>{if(ob.isMesh)ob.material.side=T.DoubleSide})
view.updateMatrixWorld(true)
const ray=new T.Raycaster()
const txt=v=>v.toArray().map(s=>+s.toFixed(5))
for(const pixel of pixels){
 const [x,y,s=1]=pixel.split(',').map(Number)
 const pose=s===0?[0,0,0]:s===1?[1,-.81,-.86]:[-1,.62,.45]
 camera.position.copy(lens.position).add(new T.Vector3(...pose).multiply(range).applyQuaternion(lens.quaternion))
 camera.lookAt(target)
 camera.updateMatrixWorld(true)
 ray.setFromCamera(new T.Vector2((x+.5)/352-1,1-(y+.5)/198),camera)
 const p=ray.intersectObject(view,true)[0]
 if(!p&&arch){rows.push({pixel:[x,y],pose,group:"sky"});continue}
 assert.ok(p)
 const c=p.point.clone().project(lens)
 ray.setFromCamera(new T.Vector2(c.x,c.y),lens)
 const hits=ray.intersectObject(view,true)
 const blockers=hits.filter(h=>h.distance+1e-3<p.point.distanceTo(lens.position))
 rows.push({pixel:[x,y],pose,...(arch?{eye:camera.position.toArray()}:{}),point:p.point.toArray(),group:p.object.name,
   blockers:blockers.slice(0,5).map(h=>[h.object.name,txt(h.point)])})
}

// Follow the same physical points under the arch throughout a left-to-right
// move. Test both models against the new roof surface, never against a fixed
// screen coordinate that would drift off that surface during the move.
let track
if(arch&&process.argv[3]){
 const old=await readFile(process.argv[3])
 const baseline=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
   old.buffer.slice(old.byteOffset,old.byteOffset+old.byteLength),'')
 const refInfo=baseline.parser.json.asset.extras
 for(const key of ['project','source','camera','quality','range'])assert.deepEqual(info[key],refInfo[key])
 const model=baseline.scene
 model.traverse(ob=>{if(ob.isMesh)ob.material.side=T.DoubleSide})
 model.updateMatrixWorld(true)
 const pts=rows.filter(r=>r.group==='roofline').map(r=>new T.Vector3(...r.point))
 assert.equal(pts.length,7)
 const frames=[]
 const pointsOf=(base)=>{
   const kinds=[]
   for(const q of pts){
     const dest=q.clone().project(camera)
     assert(Math.max(Math.abs(dest.x),Math.abs(dest.y))<1)
     ray.setFromCamera(new T.Vector2(dest.x,dest.y),camera)
     const hit=ray.intersectObject(base,true)[0]
     if(!hit)kinds.push('sky')
     else if(hit.distance>camera.position.distanceTo(q)+.05)kinds.push('behind:'+hit.object.name)
     else kinds.push(hit.object.name)
   }
   return kinds
 }
 for(let i=0;i<=12;i++){
   const pose=i<=6?[-1,.62,.45].map(v=>v*(1-i/6)):[1,-.81,-.86].map(v=>v*(i-6)/6)
   camera.position.copy(lens.position).add(new T.Vector3(...pose).multiply(range).applyQuaternion(lens.quaternion))
   if(i===6)camera.quaternion.copy(lens.quaternion)
   else camera.lookAt(target)
   camera.updateMatrixWorld(true)
   const after=pointsOf(view)
   assert.ok(after.every(k=>k!=='sky'&&!k.startsWith('behind:')))
   frames.push({pose,before:pointsOf(model),after})
 }
 track={baseline:createHash('sha256').update(old).digest('hex'),points:pts.map(p=>p.toArray()),frames,
   note:'Unrounded pixel coordinates. Behind means a ray travelled over 5 cm beyond a sampled roof point.'}
}
console.log(JSON.stringify({project:info.project,source:info.source,glb:createHash('sha256').update(data).digest('hex'),
  viewport:[704,396],time:0,range:range.toArray(),origin:lens.position.toArray(),rows,track}))
