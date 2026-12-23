import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {MeshBasicMaterial} from 'three'
const root=fileURLToPath(new URL('../src/',import.meta.url))
const bundle=await build({stdin:{contents:"export * from './kit';export * from './places';export * from './sight';export * from './river'",resolveDir:root},bundle:true,format:'esm',write:false})
const {Kit,riverStage,bank,props,walkable,wood,cameraClear,unobstructed}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const stage=new Kit(new MeshBasicMaterial())
riverStage(stage);stage.finish()
const y=bank+1.596
// Cut every willow mesh at the height of the camera. For each walkable
// sample measure both eye clearance and the field of view occupied by
// the trunk, using the actual wood vertices rather than the collider.
const slices=[]
for(const mesh of stage.group.children){
  const {index,attributes:{position:p,ink}}=mesh.geometry
  if(!ink.array.some((v,i)=>i%4===3&&v===15))continue
  const points=[]
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i)
    if(ink.array[a*4+3]!==wood)continue
    for(let j=0;j<3;j++){
      const l=index.getX(i+j),r=index.getX(i+(j+1)%3)
      const h=p.getY(l),diff=p.getY(r)-h
      if(!diff)continue
      const t=(y-h)/diff
      if(t<0||t>1)continue
      const x=p.getX(l)*(1-t)+p.getX(r)*t,z=p.getZ(l)*(1-t)+p.getZ(r)*t
      points.push({x,z})
    }
  }
  if(points.length)slices.push(points)
}
const trees=props.river.filter(o=>o.kind==='tree')
assert.equal(slices.length,trees.length)
let min=9,max=0,eyes=0,blocked=0,checks=0,cleared=0
for(const pts of slices){
  const cx=pts.reduce((sum,p)=>sum+p.x,0)/pts.length,cz=pts.reduce((sum,p)=>sum+p.z,0)/pts.length
  const root=trees.find(o=>Math.hypot(o.x-cx,o.z-cz)<.95)
  assert(root&&pts.length>=10)
  for(const p of pts){
    checks++;if(!cameraClear('river',p.x,y,p.z))blocked++
  }
  for(let r=.741;r<=1.74;r+=.1)for(let i=0;i<180;i++){
    const x=root.x+r*Math.cos(i*Math.PI/90),z=root.z+r*Math.sin(i*Math.PI/90)
    if(!walkable('river',x,z))continue
    const a=cx-x,b=cz-z
    eyes++
    const angles=pts.map(p=>{
      const u=p.x-x,v=p.z-z
      min=Math.min(min,Math.hypot(u,v))
      return Math.atan2(v*a-u*b,u*a+v*b)
    })
    max=Math.max(max,Math.max(...angles)-Math.min(...angles))
    if(!unobstructed('river',{x,y,z},{x:cx+.55*a,z:cz+.55*b},y))cleared++
  }
}
console.log('Willow eye section',{trees:trees.length,eyes,min,maxDegrees:max*180/Math.PI,blocked,checks,occluded:cleared})
assert(eyes>3500)
assert.equal(blocked,checks)
assert.equal(cleared,eyes)
assert(min>.6&&max<.534)
