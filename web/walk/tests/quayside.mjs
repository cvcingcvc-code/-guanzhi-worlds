// Probe both actual street meshes, including cracks, at a walkable
// sample of positions, without the superimposed shop signs and roofs.
import assert from 'node:assert/strict'
import {DoubleSide,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
const bundle=await build({stdin:{contents:"export * from './kit'; export * from './places'; export * from './river'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,write:false,format:'esm'})
const {Kit,bank,wet,bridges,walkable,riverStage,seeded}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const k=new Kit(new MeshBasicMaterial({side:DoubleSide}))
riverStage(k)
k.finish()
k.group.updateMatrixWorld()
const banks=k.group.children.filter(m=>{
  const b=m.geometry.boundingBox
  return b.max.y<bank+.06&&b.min.y<bank-.95&&b.max.z-b.min.z>14
})
assert.equal(banks.length,6)
const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
const random=seeded(217302)
let samples=0,drops=0,low=1,high=-1,sides=0,hits=0,missing=0
const heights=new Set(),joints=[]
for(const m of banks){
  const g=m.geometry,p=g.attributes.position,t=g.attributes.ink
  for(let i=0;i<p.count;i+=4){
    if(t.array[4*i+3]!==wet)continue
    if(p.getY(i)!==p.getY(i+2)){sides++;continue}
    const x=(p.getX(i)+p.getX(i+1))*.5
    if(Math.abs(x)<5.51||Math.abs(x)>9.55)continue
    const z=p.getZ(i)
    if(Math.abs(z)>20.8)continue
    heights.add(Math.round((p.getY(i)-bank)*1000))
    joints.push({x,z})
  }
}
const cuts=joints.filter(a=>joints.some(b=>Math.abs(a.x-b.x)>.32&&Math.abs(a.x-b.x)<1.18&&Math.abs(a.z-b.z)<.08))
for(const sign of [-1,1])for(let i=0;i<8000;i++){
  const x=sign*(5.52+4.03*random()),z=43.8*(random()-.5)
  if(!walkable('river',x,z)||bridges.some(b=>Math.abs(z-b)<1.72))continue
  ray.ray.origin.set(x,bank+.15,z)
  const hit=ray.intersectObjects(banks,false)[0]
  samples++
  if(!hit){missing++;continue}
  const offset=(hit.point.y-bank)*1000
  low=Math.min(low,offset);high=Math.max(high,offset)
  if(offset<-8)drops++
  if(Math.abs((hit.face?.normal.y||0))>.999&&offset>=-2.1)hits++
}
console.log('Quays',banks.length,'samples',samples,'holes',missing,'drops',drops,'max depth mm',-low,'max rise mm',high,
  'level',hits,'wear heights',heights.size,'near coincident cross joints',cuts.length,'of',joints.length,'bevels',sides)
assert(samples>10300&&hits/samples>.81)
assert.equal(missing,0)
assert.equal(drops,0)
assert(low>=-7.1&&high<=2.1)
assert(joints.length>220&&cuts.length<joints.length*.23)
assert(heights.size>=4&&sides>=2000)
