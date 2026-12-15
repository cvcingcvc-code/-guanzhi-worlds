/** Return a ray from an oblique view to the original projector. No scene files are modified. */
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const f=process.argv[2]
const pixels=['641,302','644,310','648,320','651,333','655,346','644,280','652,288','670,308,-1','672,313,-1']
const data=await readFile(f)
const asset=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
const info=asset.parser.json.asset.extras
assert.equal(info.project,'J133')
assert.equal(info.quality,'light')
const rows=[]
const ref=info.camera
assert.equal(ref.frame,84)
const lens=new T.PerspectiveCamera(T.MathUtils.radToDeg(2*Math.atan(ref.sensor/(16/9)/ref.mm/2)),16/9,.12,ref.clip[1])
new T.Matrix4().set(...ref.matrix.flat()).decompose(lens.position,lens.quaternion,lens.scale)
lens.updateMatrixWorld(true)
const camera=lens.clone()
const range=new T.Vector3(...info.range).multiply(new T.Vector3(.58,.44,.56))
const target=lens.position.clone().addScaledVector(lens.getWorldDirection(new T.Vector3()),ref.focus)
const view=asset.scene
view.traverse(ob=>{if(ob.isMesh)ob.material.side=T.DoubleSide})
view.updateMatrixWorld(true)
const ray=new T.Raycaster()
const txt=v=>v.toArray().map(s=>+s.toFixed(5))
for(const pixel of pixels){
 const [x,y,s=1]=pixel.split(',').map(Number)
 const pose=s===1?[1,-.81,-.86]:[-1,.62,.45]
 camera.position.copy(lens.position).add(new T.Vector3(...pose).multiply(range).applyQuaternion(lens.quaternion))
 camera.lookAt(target)
 camera.updateMatrixWorld(true)
 ray.setFromCamera(new T.Vector2((x+.5)/352-1,1-(y+.5)/198),camera)
 const p=ray.intersectObject(view,true)[0]
 assert.ok(p)
 const c=p.point.clone().project(lens)
 ray.setFromCamera(new T.Vector2(c.x,c.y),lens)
 const hits=ray.intersectObject(view,true)
 const blockers=hits.filter(h=>h.distance+1e-3<p.point.distanceTo(lens.position))
 rows.push({pixel:[x,y],pose,point:p.point.toArray(),group:p.object.name,
   blockers:blockers.slice(0,5).map(h=>[h.object.name,txt(h.point)])})
}

console.log(JSON.stringify({project:info.project,source:info.source,glb:createHash('sha256').update(data).digest('hex'),
  viewport:[704,396],time:0,range:range.toArray(),origin:lens.position.toArray(),rows}))
