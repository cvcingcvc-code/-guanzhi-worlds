// The original hull, sampled in its local frame. This isolates canopy
// occlusion from the independent arch / bank / willow checks in sailing.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {readStudy} from './read-study.mjs'
import {DoubleSide,MeshBasicMaterial,Raycaster,Vector3,BufferGeometry,Mesh,BufferAttribute} from 'three'
const base=fileURLToPath(new URL('../src/',import.meta.url))
const packed=await build({stdin:{contents:"export * from './boat';export * from './places'",resolveDir:base},bundle:true,format:'esm',write:false})
const {Skiff,seatView}=await import('data:text/javascript;base64,'+Buffer.from(packed.outputFiles[0].contents).toString('base64'))
const bin=await readStudy(new URL('../../walk-dist/art/boat.bin',import.meta.url))
const n=bin.readUInt16LE(),full=bin.readUInt32LE(4)
assert(full>90000)
const points=new Float32Array(n*3),indices=new Uint16Array(full)
for(let i=0;i<n;i++)for(let j=0;j<3;j++){
  points[3*i+j]=bin.readInt16LE(12+10*i+2*j)/2000
}
for(let i=0;i<full;i++)indices[i]=bin.readUInt16LE(12+10*n+2*i)
const geom=new BufferGeometry()
geom.setAttribute('position',new BufferAttribute(points,3))
geom.setIndex(new BufferAttribute(indices,1))
const hull=new Mesh(geom,new MeshBasicMaterial({side:DoubleSide}))
const trace=new Raycaster(new Vector3(),new Vector3(),.012,5)
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
let total=0,blocked=0,run=0,longest=0,step=0,jump=0,closest=Infinity,at
for(const pier of ['boat','canal']){
  const v=new Skiff(pier)
  v.eyes=true;v.x=v.z=v.course=0
  const before=seatView(v,0)
  v.reverse()
  jump=Math.max(jump,dist(before,seatView(v,0)))
  v.reverse()
  let prev
  for(let j=0;j<=360;j++){
    const yaw=v.forward+j*Math.PI/180
    v.yaw=yaw
    const p=seatView(v,0)
    if(prev)step=Math.max(step,dist(prev,p))
    prev=p
    const hits=[]
    for(const pitch of [-.078,.095,.242]){
      trace.ray.origin.set(p.x,p.y+.617,p.z)
      trace.ray.direction.set(Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
      const hit=trace.intersectObject(hull,false)[0]
      hits.push(hit?.distance||Infinity)
      if(hit&&hit.distance<closest){closest=hit.distance;at={pier,j,pitch}}
    }
    // A nearby piece of the hull covers the horizon and both margins.
    if(Math.max(...hits)<1.98){blocked++;run++}
    else run=0
    longest=Math.max(longest,run)
    total++
  }
}
console.log('Three rays per angle, full turns',{total,blocked,longest,step,jump,closest,at})
let bank=Infinity,arch=Infinity,hat=Infinity,positions=0
for(const pier of ['boat','canal'])for(const steer of [-1,0,1])for(const end of [-1,1]){
  const v=new Skiff(pier)
  v.eyes=true
  if(v.end!==end){
    v.eyes=false;v.reverse();v.eyes=true;v.reverse()
  }
  for(let j=0;j<336;j++){
    v.update(.025,steer,1,true)
    for(let i=0;i<48;i++){
      v.yaw=i*Math.PI/24
      const eye=seatView(v,.024)
      const dx=eye.x-v.x,dz=eye.z-v.z
      const x=Math.cos(v.course)*dx+Math.sin(v.course)*dz
      const z=Math.cos(v.course)*dz-Math.sin(v.course)*dx
      // Hat projects at y >= 2.06. Its conservative swept radius is
      // 54 cm. The sculler occupies a narrower envelope at chest height.
      hat=Math.min(hat,Math.max(2.06-eye.y,Math.hypot(x-.176,z-1.167)-.54))
      bank=Math.min(bank,4.92-Math.abs(eye.x))
      if(Math.abs(eye.z+4.5)<1.71)
        arch=Math.min(arch,-.21+2.91*Math.sqrt(1-((Math.abs(eye.x)+.073)/4.86)**2)-eye.y)
      positions++
    }
  }
}
console.log('First-person eye along both directions',{positions,bank,arch,hat})
assert.equal(jump,0)
assert(step<.026)
assert(arch>.14&&bank>.18&&hat>.062)
assert(closest>.13)
assert(longest<25&&blocked<42)
for(const reduced of [false,true]){
  const v=new Skiff('boat')
  v.eyes=true
  v.reverse()
  const start=v.yaw
  v.update(1/60,0,0,false,reduced)
  if(reduced)assert.equal(v.yaw,v.forward)
  else assert(Math.abs(v.yaw-start)>0&&Math.abs(v.yaw-start)<.224)
  v.turn(.31,-.207)
  const looking=v.yaw,pitch=v.pitch
  v.update(.042,0,0,false,reduced)
  assert.equal(v.yaw,looking)
  assert.equal(v.pitch,pitch)
}
console.log('OK normal turn, no reduced-motion sweep, manual control')
