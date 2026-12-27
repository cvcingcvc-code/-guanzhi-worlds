import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {MeshBasicMaterial,PerspectiveCamera} from 'three'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {readStudy} from './read-study.mjs'
const out=resolve(process.env.OUT||'.artifacts/walk/egret')
await mkdir(out,{recursive:true})
const built=await build({stdin:{contents:['egret','egret-path','kit','river','boat'].map(k=>'export * from "./'+k+'"').join(';'),resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,write:false,format:'esm'})
const {birdPath,Egret,roosts,egret,heron,landing,riverStage,Kit,Skiff}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'))
const material=new MeshBasicMaterial(),kit=new Kit(material)
riverStage(kit);kit.finish()
const limbs=kit.limbs.filter(l=>l.a[2]+Math.max(0,l.axis[2])+l.r>=-3.4&&l.a[2]+Math.min(0,l.axis[2])-l.r<=Math.max(...roosts.map(p=>p.z))+1.73)
const stats={limbs:limbs.length,bodyWidth:0,hullCeiling:0,hullHalf:0,frames:0,maxPerchWidth:0,wingSpan:0,clearBank:10,clearHull:10,clearBranch:10,headroom:10,toBridge:10,fastest:0,turnRate:0,lod:[]}
const path=process.env.BUILD||fileURLToPath(new URL('../../walk-dist/',import.meta.url))
const model=await readStudy(join(path,'art/boat.bin'))
// Bound the envelope in all legal positions, accounting for yaw, roll
// and heave. The sweeping blade remains below the height of the bird.
for(let i=0;i<model.readUInt16LE(0);i++){
  const [x,y,z]=[0,1,2].map(k=>model.readInt16LE(12+10*i+2*k)/2000)
  if(model[21+10*i]===10)continue
  stats.bodyWidth=Math.max(stats.bodyWidth,Math.abs(x))
  stats.hullCeiling=Math.max(stats.hullCeiling,y-.617+.024+.012*Math.abs(x))
  // Maximal absolute x occurs at the edge of the allowed steering band.
  const maxX=3.38+Math.abs(x)+.012*Math.abs(y)+.065*Math.abs(z)
  stats.hullHalf=Math.max(stats.hullHalf,maxX)
}
let worst,bankEdge,wood,head
for(const near of [false,true]){
  const {mesh,pose}=heron(material,near)
  const g=mesh.geometry,P=g.attributes.position.array,N=g.attributes.normal.array,ink=g.attributes.ink.array
  const cost=Array.from({length:400},(_,i)=>{
    const p=birdPath(0,landing*i/399,i/60,0,0)
    const t=performance.now();pose(p)
    return performance.now()-t
  }).slice(40).sort((a,b)=>a-b)
  const m={near,triangles:g.index.count/3,verts:P.length/3,updateBytes:P.byteLength+N.byteLength,p50:cost[180],p95:cost[342]}
  stats.lod.push(m)
  for(const from of [0,1])for(let i=-100;i<=430;i++){
    const t=i/100,p=birdPath(from,t,1.08+t,Math.sin(i*.03),.64)
    pose(p)
    const prev=birdPath(from,t-.01,1.07+t,Math.sin((i-1)*.03),.64)
    stats.fastest=Math.max(stats.fastest,100*Math.hypot(p.x-prev.x,p.z-prev.z,p.y-prev.y))
    const delta=p.yaw-prev.yaw
    stats.turnRate=Math.max(stats.turnRate,Math.abs(100*Math.atan2(Math.sin(delta),Math.cos(delta))))
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
    let low=10,lo=2,hi=-2,seated=0
    for(let v=0;v<P.length;v+=3){
      const x=p.x+c*P[v]+s*P[v+2],y=p.y+P[v+1],z=p.z+c*P[v+2]-s*P[v]
      low=Math.min(low,y)
      stats.toBridge=Math.min(stats.toBridge,z+4.5-1.8)
      lo=Math.min(lo,P[v]);hi=Math.max(hi,P[v])
      assert(Number.isFinite(x+y+z)&&Number.isFinite(N[v]+N[v+1]+N[v+2]))
      if(5.52-Math.abs(x)<stats.clearBank){stats.clearBank=5.52-Math.abs(x);bankEdge={x,y,z,t,from}}
      const d=Math.max(Math.abs(x)-stats.hullHalf,y-stats.hullCeiling)
      if(d<stats.clearHull){worst={x,y,z,near,t,from};stats.clearHull=d}
      const gap=Math.max(Math.abs(x)-4.06,y-2.39)
      if(gap<stats.headroom){stats.headroom=gap;head={x,y,z,t,from}}
      if((i<=0||t>=landing)&&P[v+1]<.008){
        const r=Math.hypot(P[v],P[v+2])
        assert(r<.085&&P[v+1]>-.009)
        if(ink[4*(v/3)]>90)seated++
      }
    }
    if(i<=0||t>=landing){
      stats.maxPerchWidth=Math.max(stats.maxPerchWidth,hi-lo)
      assert(seated>6&&Math.abs(low-roosts[from].y)<.01)
    }
    stats.wingSpan=Math.max(stats.wingSpan,hi-lo)
    for(const {a,axis,len2,r} of limbs){
      const v=[p.x-a[0],p.y+.34-a[1],p.z-a[2]]
      const f=Math.min(1,Math.max(0,v.reduce((sum,x,j)=>sum+x*axis[j],0)/len2))
      const d=Math.hypot(...v.map((x,i)=>x-axis[i]*f))-r
      const gap=d-mesh.geometry.boundingSphere.radius
      if(gap<stats.clearBranch){stats.clearBranch=gap;wood={x:p.x,y:p.y,z:p.z,from,t,a,axis,r}}
    }
    stats.frames++
  }
}
console.log(stats,worst,bankEdge,wood,head)
assert(stats.maxPerchWidth<.39&&stats.wingSpan>1.08)
assert(stats.clearBank>.12&&stats.clearHull>0&&stats.clearBranch>0&&stats.headroom>0)
assert(stats.toBridge>.17&&stats.fastest<21&&stats.turnRate<9)
assert(stats.lod[0].triangles<stats.lod[1].triangles&&stats.lod[1].triangles<4700)
const visitor={x:-5.59,z:roosts[0].z+.08,speed:.8}
const bird=new Egret()
for(let i=0;i<200;i++)bird.update(.03,visitor,false,false)
assert(!bird.flying)
const rest=bird.update(.03,visitor,false,false)
assert(rest.alert>.9)
visitor.speed=3.2
bird.update(.05,visitor,false,true)
assert(!bird.flying)
bird.update(.05,visitor,false,false)
assert(bird.flying)
for(let i=0;i<157;i++)bird.update(.04,visitor,false,false)
assert(!bird.flying&&bird.post===1)
const other={...roosts[1],speed:3}
for(let i=0;i<100;i++)bird.update(.05,other,false,false)
assert(!bird.flying&&bird.post===0)
for(const t of [.4,2.9]){
  const changed=new Egret()
  changed.update(.05,visitor,false,false)
  for(let j=0;j<Math.round(t/.05);j++)changed.update(.05,visitor,false,false)
  assert(changed.flying)
  const last=changed.update(.05,visitor,false,true)
  assert(!changed.flying&&changed.post===Number(t>landing/2))
  assert.deepEqual(last,changed.update(.05,visitor,false,true))
}
const canoe=new Skiff('boat'),bank=new Egret()
canoe.sail('bell')
let seen=false
for(let i=0;i<240;i++){
  canoe.update(.025,0,0)
  bank.update(.025,canoe,true,false)
  if(bank.flying)seen=true
}
assert(seen&&bank.post===1)
const actor=egret(material),camera=new PerspectiveCamera()
for(const d of [5,7,9,8,17,27,12,5,.2,3]){
  camera.position.set(roosts[0].x,roosts[0].y,d+roosts[0].z)
  actor.show(camera,visitor,false,0,false)
  const visible=actor.group.visible?actor.group.children.filter(c=>c.visible):[]
  assert.equal(visible.length,Number(d>1&&d<22))
  assert(actor.group.children.length<=2)
}
console.log('OK unhurried, pass, release, recoil, reduced motion, both posts, actual skiff, LOD and clip')
await writeFile(join(out,'egret.json'),JSON.stringify(stats))
