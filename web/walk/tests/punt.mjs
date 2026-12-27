// Positions, joints, camera clearance, culling and budget of the working punt.
import {MeshBasicMaterial,PerspectiveCamera,Vector2,Vector3,Vector4} from 'three'
import {build} from 'esbuild'
import {readStudy} from './read-study.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/punt')
await mkdir(out,{recursive:true})
const source=['punt','punt-stroke','boat','kit','river','places'].map(f=>"export * from './"+f+"'").join(';')
const built=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const {vessel,punt,envelope,berth,footing,length,Stroke,Kit,Skiff,riverStage,followBoat,TAU}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'))
const material=new MeshBasicMaterial(),motion=new Stroke(),stats={poses:[]}
const v=new Vector3(),q=new Vector3(),e=new Vector3()
for(const near of [true,false]){
  const {mesh,pose,pole,left,right,neck}=vessel(material,near)
  const {position}=mesh.geometry.attributes
  const row={near,triangles:mesh.geometry.index.count/3,points:position.count,frames:0,grip:0,hat:5,max:0,minRail:3,minWater:0,high:0,post:0,lowest:4,face:4,bounds:0,off:0}
  for(const offset of [0,1.27,2.49,3.68,5.12])for(let i=0;i<=180;i++)for(const watch of [0,.25,.45,.63,.8,1]){
    const clock=i*5.8/180,m=motion.sample(clock,watch,clock+offset)
    pose(m,watch,.886*Math.cos(clock*1.74+offset))
    mesh.updateMatrixWorld()
    const a=left.hand.getWorldPosition(v).distanceTo(m.low),b=right.hand.getWorldPosition(v).distanceTo(m.high)
    row.grip=Math.max(row.grip,a,b)
    const top=pole.localToWorld(q.set(0,length,0))
    row.max=Math.max(row.max,top.y+mesh.position.y)
    // The actual tip must track a fixed spot in the bed during the load.
    const foot=mesh.localToWorld(v.copy(m.foot))
    if(i<=90)row.post=Math.max(row.post,foot.distanceTo(e.set(berth.x+footing+.643,-.232,berth.z)))
    row.minWater=Math.min(row.minWater,foot.y)
    row.high=Math.max(row.high,foot.y)
    const at=(h)=>v.copy(m.foot).addScaledVector(m.axis,(h-m.foot.y)/m.axis.y)
    row.minRail=Math.min(row.minRail,footing-at(.1).z-.59)
    const head=neck.localToWorld(e.set(0,.206,.014))
    row.hat=Math.min(row.hat,at(head.y).distanceTo(head)-.321-.026)
    const face=neck.localToWorld(e.set(0,.133,-.139))
    row.face=Math.min(row.face,at(face.y).distanceTo(face))
    row.frames++
    if(i%6===0){
      for(let j=0;j<position.count;j++){
        const p=v.fromBufferAttribute(position,j)
        row.bounds=Math.max(row.bounds,p.distanceTo(mesh.geometry.boundingSphere.center))
        mesh.localToWorld(p)
        if(!envelope.containsPoint(p))row.off=Math.max(row.off,envelope.distanceToPoint(p))
        row.lowest=Math.min(row.lowest,p.y)
      }
    }
  }
  console.log(row)
  assert.equal(row.off,0,'all vertices inside the culling volume')
  assert(row.grip<1e-6&&row.post<1e-6,'two fixed grips, a planted pole')
  assert(row.hat>.016&&row.face>.115&&row.minRail>.052,'clear of hat, face and gunwale')
  assert(row.minWater<-.16&&row.high>.168,'enters and clears water')
  assert(row.max<2.79&&row.bounds<mesh.geometry.boundingSphere.radius)
  assert(row.triangles<=(near?11000:1400))
  stats.poses.push(row)
}
const model=punt(material),eye=new PerspectiveCamera(58,390/844,.06,160)
const person={x:6.09,z:12.04},distant={x:-6.86,z:12.9},centre=new Vector3(berth.x,1.43,berth.z)
const wake=new Vector4(),at=new Vector2()
const phases=[]
const aim=(x,y,z,back=false)=>{
  eye.position.set(x,y,z)
  eye.lookAt(back?new Vector3(9.5,1.65,13.11):centre);eye.updateMatrixWorld()
}
let time=0
function step(p=distant,reduced=false,opening=true){
  const label=model.update(time,p,opening,reduced)
  if(phases.at(-1)!==label)phases.push(label)
  model.wake(at,wake)
  assert(Number.isFinite(wake.x+wake.y+wake.z+wake.w))
  assert(wake.x>=berth.x+.6&&wake.x<berth.x+1.11&&Math.abs(wake.y-berth.z)<.48)
  time+=.05
}
function focus(mirror=false,quality=1){
  model.focus(eye,quality,mirror)
  const visible=model.group.children.filter(m=>m.visible)
  assert(visible.length<=1)
  return visible[0]
}
step()
aim(6.3,2.16,12,true)
assert(!focus()&&!model.group.children.length,'no lazy allocation behind camera')
aim(-6.4,2.2,12)
const simple=focus()
assert(simple&&model.group.children.length===1)
aim(6.3,2.16,12)
const detail=focus()
assert(detail&&simple!==detail&&model.group.children.length===2)
assert.equal(focus(true),simple)
assert.equal(focus(false,.39),detail)
for(let i=0;i<146;i++){step();focus()}
assert(phases.includes('push')&&phases.includes('recover'))
for(let i=0;i<92;i++){step(person);focus()}
assert(phases.includes('notice')&&phases.at(-1)==='watch')
assert(wake.z<.001)
step({x:berth.x+footing+3.872,z:berth.z})
assert.equal(phases.at(-1),'watch','hysteresis near the edge')
for(let i=0;i<78;i++){step();focus()}
assert(['push','recover'].includes(phases.at(-1)))
step(person,true);focus()
const version=detail.geometry.attributes.position.version
const initial=[...wake.toArray(),...at.toArray()]
for(let i=0;i<36;i++){step(person,true);focus()}
assert.deepEqual([...wake.toArray(),...at.toArray()],initial)
assert.equal(detail.geometry.attributes.position.version,version,'do not stream the same pose when motion is reduced')
step(person,false,false)
assert(['push','recover'].includes(phases.at(-1)),'visiting boat keeps going')
aim(6.3,2.1,-25)
assert(!focus(),'distant cull')
stats.behaviour={phases:[...phases],variants:model.group.children.length,pausedFrames:36}
// Vary the approach across the entire stroke, with very few idle paints.
let longest=0
for(let i=0;i<116;i++){
  const test=punt(material)
  let stamp=0
  for(let j=0;j<=i;j++,stamp+=.05)test.update(stamp,distant,true,false)
  let n=0
  while(test.update(stamp,person,true,false,.34)!=='watch'){
    stamp+=.1
    assert(++n<7,'a long GPU stall cannot strand the turn')
  }
  assert(!test.answering())
  longest=Math.max(longest,n+1)
}
stats.reaction={arrivalPhases:116,maxDraws:longest,elapsedPerDraw:.34}
// Keep the hull, canopy and both ends of the moving oar outside
// the full volume occupied by the working punt. Sample both channels
// at the limits of steer and drift. The gate is the same one used
// for rendering, with no foliage cull or waterline exemption.
const bytes=await readStudy(new URL('../../walk-dist/art/boat.bin',import.meta.url))
const tag=bytes.readUInt32LE(),two=tag>>>16===0x475a
const points=two?tag&65535:tag
let minX=0,maxX=0,minZ=0,maxZ=0
const include=(x,z)=>{
  minX=Math.min(minX,x);maxX=Math.max(maxX,x)
  minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z)
}
for(let i=0;i<points;i++){
  const o=(two?12:8)+10*i,x=bytes.readInt16LE(o)/2000,z=bytes.readInt16LE(o+4)/2000
  include(x,z)
  if(bytes[o+9]===10){
    for(let j=-24;j<=24;j++){
      const a=j*.196/24,c=Math.cos(a),s=Math.sin(a)
      include(-.15+(x+.15)*c-(z-1.76)*s,1.76+(x+.15)*s+(z-1.76)*c)
    }
  }
}
assert(points>20000)
include(-.43,.59)
include(.82,1.72)
const vBoat=new Skiff('boat')
let closest=Infinity,where,count=0,between=Infinity
for(let j=0;j<=2790;j++){
  for(const steer of [-1,0,1])for(const side of [-1,0,1]){
    vBoat.z=11.62-j*.01
    vBoat.drifting=side*8
    vBoat.update(0,steer,0)
    const c=Math.cos(vBoat.course),s=Math.sin(vBoat.course)
    // Include roll, quantisation and oar angle interpolation margin.
    const right=vBoat.x+c*maxX-Math.min(s*minZ,s*maxZ)+.06
    const end=vBoat.z+c*maxZ+Math.max(s*minX,s*maxX)+.06
    const gap=Math.hypot(Math.max(0,envelope.min.x-right),Math.max(0,envelope.min.z-end))
    // Bound the full interval between tested headings. Assume both
    // the beam and length are maximally projected at the same time.
    assert(Math.abs(vBoat.course)<=.206001)
    const outer=vBoat.x+maxX+.206*Math.max(maxZ,-minZ)+.06
    const back=vBoat.z+maxZ+.206*Math.max(maxX,-minX)+.06
    between=Math.min(between,Math.hypot(Math.max(0,envelope.min.x-outer),Math.max(0,envelope.min.z-back)))
    count++
    if(gap<closest){closest=gap;where={x:vBoat.x,z:vBoat.z,side,steer}}
  }
}
stats.passage={points,minX,maxX,minZ,maxZ,count,closest,between,where}
console.log(stats.passage)
assert(between>.16,'margin through all headings')
assert(closest>.16,'the two boats and implements must stay apart')
const measures=[]
for(const [distance,count] of [[18,210],[3,210]]){
  aim(berth.x+distance,2,berth.z)
  const costs=[]
  for(let i=0;i<count+14;i++){
    const start=performance.now()
    step()
    focus(true)
    focus()
    if(i>=14)costs.push(performance.now()-start)
  }
  costs.sort((a,b)=>a-b)
  measures.push({distance,count,p50:costs[Math.floor(count*.5)],p95:costs[Math.floor(count*.95)],max:costs.at(-1)})
}
stats.cpu={environment:'Node, update + two frustum checks and pose uploads prepared, no GPU submission. Cloud CPU shared.',measures}
console.log(stats.behaviour,measures)
await writeFile(out+'/punt.json',JSON.stringify(stats,null,2)+'\n')
