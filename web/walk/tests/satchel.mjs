// Sample the actual scarf mesh against conservative envelopes of the
// bag, roll and clasp in the moving torso's frame. No world-space offsets.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {MeshBasicMaterial,DoubleSide,Raycaster,Box3,Vector3,Triangle} from 'three'
import assert from 'node:assert/strict'
const resolveDir=fileURLToPath(new URL('../src/',import.meta.url))
const contents="export * from './wanderer';export * from './navigation';export * from './landing';export * from './scull'"
const {outputFiles}=await build({stdin:{contents,resolveDir},bundle:true,format:'esm',write:false})
const {traveller,Walker,transit,Passage,stern,headway}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const c=traveller(new MeshBasicMaterial({side:DoubleSide})),w=new Walker('snow')
const body=c.root.children[0],tails=body.getObjectByName('scarf-tails')||body.children[2]
const mesh=tails.children[0],g=mesh.geometry
const rect=(a,b)=>new Box3(new Vector3(...a),new Vector3(...b))
const old=tails.name!=='scarf-tails'
const bounds=old?[rect([-.1535,1.192,.2485],[.2135,1.352,.2935]),rect([-.1435,1.079,.153],[.2035,1.343,.269])]:
  [rect([-.166,1.054,.141],[.198,1.287,.285]),rect([-.226,1.263,.172],[.258,1.393,.27]),rect([-.006,1.105,.271],[.038,1.212,.303])]
const triangle=new Triangle()
let poses=0,crossings=0,nearest=Infinity,reach=0
const sample=()=>{
  poses++
  tails.updateMatrix()
  let clear=true
  for(let i=0;i<g.index.count;i+=3){
    for(const [j,v] of [triangle.a,triangle.b,triangle.c].entries()){
      v.fromBufferAttribute(g.attributes.position,g.index.getX(i+j)).applyMatrix4(tails.matrix)
      nearest=Math.min(nearest,...bounds.map(b=>b.distanceToPoint(v)))
      reach=Math.max(reach,v.z)
    }
    if(bounds.some(b=>b.intersectsTriangle(triangle)))clear=false
  }
  if(!clear)crossings++
}
for(const speed of [0,1.17,2.07,3.15])for(let i=0;i<300;i++){
  Object.assign(w,{speed,steps:i*.051,z:9.5,x:0})
  c.animate(w,i*.046,false);sample()
}
for(const port of ['canal','boat'])for(const aboard of [false,true]){
  const p=new Passage(port,aboard,0)
  for(let i=0;i<=180;i++){
    p.time=headway*i/180
    c.animate(w,i*.023,false,transit(p,stern[1]-.617,stern[0],stern[2]));sample()
  }
}
for(const power of [0,.35,.79,1])for(let i=0;i<240;i++){
  c.scull(i*.049,Math.sin(i*.086)*.19*power,power)
  sample()
}
// Cast end-on through both paper rims. The ray must meet the end,
// not the shoulder, lining or a distant band.
const direction=new Vector3(...(old?[.442,.224,-.036]:[1,.068,0])).normalize()
const center=new Vector3(...(old?[-.038,1.311,.175]:[.016,1.328,.221]))
const n=new Vector3(0,1,0).cross(direction).normalize(),m=n.clone().cross(direction)
const half=old?.5*Math.hypot(.442,.224,.036):.222
const vertices=body.children[1].children[0].clone()
vertices.updateMatrixWorld(true)
let rays=0,holes=0
for(const side of [-1,1])for(let j=0;j<32;j++)for(const radius of [.025,.031,.037]){
  const a=(j+.36)*Math.PI/16
  const p=center.clone().addScaledVector(direction,side*(half+.02))
    .addScaledVector(n,radius*Math.sin(a)).addScaledVector(m,radius*Math.cos(a))
  const first=new Raycaster(p,direction.clone().multiplyScalar(-side),0,.029).intersectObject(vertices,false)[0]
  rays++
  if(!first||Math.abs(first.distance-.02)>.004)holes++
}
console.log({poses,crossings,nearestVertexMM:Math.round(nearest*1000),reach,holes,rays})
assert.equal(crossings,0)
assert.equal(holes,0)
assert(nearest>.007&&reach<.865)
assert(!old)
