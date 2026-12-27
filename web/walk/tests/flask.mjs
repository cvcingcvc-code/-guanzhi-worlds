// Compare the larger lobe to the actual animated skirt and right sleeve,
// in torso space. Check the suspension eye at the same time.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {MeshBasicMaterial,DoubleSide,Vector3,Triangle} from 'three'
import assert from 'node:assert/strict'
const resolveDir=fileURLToPath(new URL('../src/',import.meta.url))
const contents="export * from './wanderer';export * from './navigation';export * from './landing';export * from './scull'"
const {outputFiles}=await build({stdin:{contents,resolveDir},bundle:true,format:'esm',write:false})
const {traveller,Walker,transit,Passage,stern,headway}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const c=traveller(new MeshBasicMaterial({side:DoubleSide})),w=new Walker('snow')
const body=c.root.children[0],vessel=body.getObjectByName('hip-gourd')
const skirt=body.children[0],arm=body.children.find(v=>v.position.x>.2&&v.position.y>1.32&&v.children.length>1)
assert(arm)
const origin=new Vector3(),center=new Vector3(),p=new Vector3(),a=new Vector3()
const face=new Triangle(),radius=vessel?.079:.078
function span(part){
  part.updateMatrix()
  const g=part.children[0].geometry
  p.copy(center).sub(part.position).applyQuaternion(part.quaternion.clone().invert())
  let d2=1
  for(let i=0;i<g.index.count;i+=3){
    face.a.fromBufferAttribute(g.attributes.position,g.index.getX(i))
    face.b.fromBufferAttribute(g.attributes.position,g.index.getX(i+1))
    face.c.fromBufferAttribute(g.attributes.position,g.index.getX(i+2))
    face.closestPointToPoint(p,a)
    d2=Math.min(d2,p.distanceToSquared(a))
  }
  return Math.sqrt(d2)-radius
}
let closest=0,samples=0,intersections=0,skirtGap=1,sleeveGap=1,pivotError=0,min=1,max=0
const anchor=new Vector3(.209,1.002,.229)
const sample=()=>{
  samples++
  if(vessel){
    vessel.updateMatrix()
    center.set(-.006,-.185,0).applyMatrix4(vessel.matrix)
    origin.set(0,0,0).applyMatrix4(vessel.matrix)
    pivotError=Math.max(pivotError,origin.distanceTo(anchor))
  }else center.set(.182,.966,.069)
  min=Math.min(center.x,min);max=Math.max(center.x,max)
  const f=span(skirt),s=span(arm)
  if(s<sleeveGap)closest=samples
  skirtGap=Math.min(skirtGap,f);sleeveGap=Math.min(sleeveGap,s)
  if(f<0||s<0)intersections++
}
for(const speed of [0,1.6,3.15])for(let i=0;i<180;i++){
  Object.assign(w,{speed,steps:i*.053,z:i%2?9.5:-8.3-i%40*.093,x:0})
  c.animate(w,i*.063,false);sample()
}
for(const port of ['boat','canal'])for(const aboard of [true,false]){
  const pass=new Passage(port,aboard,.47)
  for(let i=0;i<=120;i++){
    pass.time=headway*i/120
    c.animate(w,i*.031,false,transit(pass,stern[1]-.617,stern[0],stern[2]));sample()
  }
}
for(const power of [0,.5,1])for(let i=0;i<240;i++){
  c.scull(i*.049,Math.sin(i*.086)*.19*power,power)
  sample()
}
console.log({closest,samples,intersections,skirtGap,sleeveGap,pivotError,swing:max-min})
assert.equal(intersections,0)
assert(vessel&&pivotError<1e-6&&max-min>.014&&max-min<.06)
assert(skirtGap>.004&&sleeveGap>.006)
