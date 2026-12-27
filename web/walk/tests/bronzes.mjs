// Validate the actual two props in their final orientations and LOD
// tiers. Use the court grid, not a screenshot, to measure the opening
// between the suspended ring and its mount.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {MeshBasicMaterial,DoubleSide,Vector3,PerspectiveCamera,Raycaster} from 'three'
const bundle=await build({stdin:{contents:"export * from './kit';export * from './palace';export * from './places'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const {Kit,palaceStage,props,court,snow,copper}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const k=new Kit(new MeshBasicMaterial({side:DoubleSide}))
palaceStage(k)
k.group.updateMatrixWorld()
const camera=new PerspectiveCamera(53,1,.05,100),ray=new Raycaster()
const stat=[]
let pedestal=0,lids=0,handles=0
for(const item of props.snow.filter(o=>o.kind==='lion')){
  const {x,z,r}=item
  const m=k.group.children.find(m=>{
    const p=m.geometry.boundingBox.getCenter(new Vector3())
    return Math.hypot(p.x-x,p.z-z)<.01
  })
  assert(m)
  const g=m.geometry,ink=g.attributes.ink,p=g.attributes.position
  const kind=hit=>ink.array[4*hit.face.a+3]
  let envelope=0,metal=0
  for(let i=0;i<p.count;i++){
    const d=Math.hypot(p.getX(i)-x,p.getZ(i)-z)
    envelope=Math.max(envelope,d)
    if(p.getY(i)>court+.54)metal=Math.max(metal,d)
  }
  const y=g.boundingBox.min.y-court,h=g.boundingBox.max.y-court
  stat.push({x,r,envelope,metal,y,h})
  for(const distance of [38,16,2]){
    camera.position.set(x,court+1.37,z+distance)
    camera.lookAt(x,court+1,z)
    camera.updateMatrixWorld()
    k.focus(camera,1)
    assert(m.visible)
    for(let i=0;i<32;i++){
      const angle=i*Math.PI/16
      for(const radius of [.114,.192,.311,.434,.515]){
        ray.set(new Vector3(x+Math.sin(angle)*radius,4,z+Math.cos(angle)*radius),new Vector3(0,-1,0))
        const all=ray.intersectObject(m,false)
        assert(all.length>0)
        const top=all[0],lid=all.find(hit=>kind(hit)===copper)
        if(kind(top)===snow&&lid&&top.distance<=lid.distance&&lid.distance-top.distance<=.071)lids++
        if(all.some(hit=>hit.point.y<=court+.5))pedestal++
      }
    }
    if(distance>20)continue
    for(const side of [-1,1]){
      const depth=(dy,dx)=>{
        ray.set(new Vector3(x+dx,court+1.145+dy,z+side*2),new Vector3(0,0,-side))
        const hit=ray.intersectObject(m,false)[0]
        return hit&&kind(hit)===copper?2-hit.distance:0
      }
      for(let i=0;i<18;i++){
        const dx=Math.sin(i*Math.PI/9),dy=Math.cos(i*Math.PI/9)
        if(dy>.6)continue // mounting ear crosses the centre at the top
        if(depth(dy*.128,dx*.128)>.667&&depth(dy*.07,dx*.07)<.623)handles++
      }
    }
  }
}
console.log('Vessels',JSON.stringify(stat),'ground below',pedestal,'thin snow over metal',lids,'ring clearance',handles)
assert.equal(stat.length,2)
assert.equal(pedestal,960)
assert(lids>=420)
assert.equal(handles,104)
for(const {y,h,r,metal,envelope} of stat){
  assert(envelope<=r+.01)
  assert(y<=.001&&y>=-.009&&h<1.95)
  assert(metal<=.744)
}
