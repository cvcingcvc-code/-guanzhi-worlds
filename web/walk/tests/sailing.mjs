import {trees,inspectEye,inspectHull,verifyCanopy} from './canopy.mjs'
import assert from 'node:assert/strict'
import {readStudy} from './read-study.mjs'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
const out=await build({entryPoints:[fileURLToPath(new URL('../src/boat.ts',import.meta.url))],bundle:true,format:'esm',write:false})
const {Skiff,docks,otherPier,followBoat}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'))
const boat=await readStudy(new URL('../../walk-dist/art/boat.bin',import.meta.url))
const tag=boat.readUInt32LE(),dual=tag>>>16===0x475a
const offset=dual?12:8,count=dual?tag&65535:tag
const far=dual?boat.readUInt32LE(8):0
assert.equal(boat.byteLength,offset+10*count+2*(boat.readUInt32LE(4)+far))
assert(count>20000&&(!dual||far>0))
const points=[]
for(let i=0;i<count;i++){
  const pos=[0,1,2].map(n=>boat.readInt16LE(offset+i*10+2*n)/2000)
  points.push(pos)
  if(boat[offset+i*10+9]===10)for(const angle of [-.196,.196]){
    const [x,y,z]=pos
    points.push([-.15+(x+.15)*Math.cos(angle)-(z-1.76)*Math.sin(angle),y,1.76+(x+.15)*Math.sin(angle)+(z-1.76)*Math.cos(angle)])
  }
}
// Envelope of the standing rower, including the hat and extended sleeve.
for(const x of [-.43,.82])for(const z of [.59,1.72])points.push([x,3.058,z])
let bank=Infinity,arch=Infinity,ticks=0,locations=0,rays=0,headroom=Infinity
let least
const cameras=[],hulls=[]
function optics(v){
  let minimum=Infinity,probe
  const {yaw,pitch}=v
  for(const w of [.45,1.77])for(let q=0;q<48;q++)for(const tilt of [-.043,.213,.64]){
    v.yaw=q*Math.PI/24;v.pitch=tilt
    const cam=followBoat(v,w,.024)
    assert(Number.isFinite(cam.ex+cam.ey+cam.ez))
    const adjusted=followBoat(v,w,.024,trees)
    inspectEye(adjusted,v)
    if(process.env.SWELL)for(const offset of [-.024,0])inspectEye(followBoat(v,w,offset,trees),v)
    rays++
    for(let i=0;i<=36;i++){
      const t=i/36
      const pz=adjusted.ez+t*(adjusted.z-adjusted.ez)
      if(Math.abs(pz+4.5)<=1.68){
        const px=Math.abs(adjusted.ex+t*(adjusted.x-adjusted.ex))+.067,py=adjusted.ey+t*(adjusted.y-adjusted.ey)
        const gap=-.21+2.91*Math.sqrt(Math.max(0,1-(px/4.86)**2))-py
        if(gap<headroom){headroom=gap;least={adjusted,px,py,pz}}
        if(Math.abs(pz+4.5)<=1.555&&gap<minimum){minimum=gap;probe={x:px,y:py,z:pz+4.5}}
      }
      const z=cam.ez+t*(cam.z-cam.ez)
      if(Math.abs(z+4.5)>1.68)continue
      const x=Math.abs(cam.ex+t*(cam.x-cam.ex))+.067,y=cam.ey+t*(cam.y-cam.ey)
      const margin=-.21+2.91*Math.sqrt(Math.max(0,1-(x/4.86)**2))-y
      if(Math.abs(z+4.5)<=1.555&&margin<minimum){minimum=margin;probe={x,y,z:z+4.5}}
      if(margin<headroom){headroom=margin;least={cam,x,y,z}}
    }
  }
  if(probe)cameras.push(probe)
  v.yaw=yaw;v.pitch=pitch
}
function check(v){
  let minimum=Infinity,probe
  const c=Math.cos(v.course),s=Math.sin(v.course)
  for(const [x,y,z] of points){
    const px=Math.abs(v.x+c*x-s*z)+.022
    const pz=v.z+s*x+c*z
    inspectHull(v.x+c*x-s*z,y-.617+.049,pz)
    bank=Math.min(bank,4.943-px)
    if(Math.abs(pz+4.5)<1.66){
      const height=-.21+2.91*Math.sqrt(Math.max(0,1-(px/4.86)**2))
      const margin=height-y+.617-.049
      if(Math.abs(pz+4.5)<=1.555&&margin<minimum){
        minimum=margin;probe={x:px,y:y-.617+.049,z:pz+4.5}
      }
      arch=Math.min(arch,height-y+.617-.049)
    }
  }
  if(probe)hulls.push(probe)
  optics(v);locations++
}
for(const start of ['boat','canal']){
  for(const steer of [-1,1,0]){
    const v=new Skiff(start)
    for(let i=0;i<560;i++){
      v.update(1/40,steer,1,true)
      if(i%3===0)check(v)
      ticks++
      if(v.landed===otherPier(start))break
    }
    assert.equal(v.landed,otherPier(start));assert.equal(v.x,docks[v.landed].x)
    v.reverse()
    v.sail('bell')
    for(let i=0;i<430;i++)v.update(.042,0,0)
    assert(v.bell&&v.stoppedAtBell&&!v.auto)
    v.sail(start);v.update(.05,0,0);v.update(.05,1,0)
    assert(!v.auto)
    v.sail(start)
    for(let i=0;i<700;i++)v.update(.02,0,0)
    assert.equal(v.landed,start)
  }
}
console.log('Sculling', {ticks,locations,vertices:points.length,bank,arch,rays,headroom})
assert(headroom>.07,'Camera can intersect the arch '+JSON.stringify(least))
assert(bank>.08&&arch>.035,'Vessel clearance too small')
const {samplePassage}=await import('./arch.mjs')
samplePassage(cameras,hulls)
verifyCanopy()
