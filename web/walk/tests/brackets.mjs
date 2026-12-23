// Actual meshes in their local frames. Look up through the seats instead
// of treating coincident screen pixels in an oblique view as a join.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {MeshBasicMaterial,DoubleSide,Vector3,Raycaster} from 'three'
const resolveDir=fileURLToPath(new URL('../src/',import.meta.url))
const contents="export * from './kit';export {bracket} from './joinery';export {bearing} from './eaves'"
const {outputFiles}=await build({stdin:{contents,resolveDir},bundle:true,write:false,format:'esm'})
const {Kit,bearing,bracket}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const built=make=>{
  const k=new Kit(new MeshBasicMaterial({side:DoubleSide}))
  make(k);k.finish()
  k.group.updateMatrixWorld()
  return k.group.children[0]
}
let open=0,holes=0,rays=0,loose=0,seats=0,maxGap=-Infinity
for(const scale of [1.09,.87,.79,.65]){
  const m=built(k=>bracket(k,0,0,0,scale>.8,scale))
  const g=m.geometry
  const edges=new Map()
  const id=i=>new Vector3().fromBufferAttribute(g.attributes.position,g.index.array[i]).toArray().map(v=>Math.round(1e6*v)).join(',')
  for(let i=0;i<g.index.count;i+=3){
    const vertices=[id(i),id(i+1),id(i+2)]
    if(new Set(vertices).size<3)continue // collapsed pole
    for(let j=0;j<3;j++){
      const name=[vertices[j],vertices[(j+1)%3]].sort().join('/')
      edges.set(name,(edges.get(name)||0)+1)
    }
  }
  const bad=[...edges.values()].filter(v=>v!==2).length
  open+=bad
  for(let i=0;i<96;i++)for(const r of [.013,.04,.057]){
    const a=i*Math.PI/48
    const start=new Vector3(r*Math.sin(a),-.177+r*Math.cos(a),1.25).multiplyScalar(scale)
    const ray=new Raycaster(start,new Vector3(0,0,-1))
    const front=ray.intersectObject(m,false)[0]
    rays++
    if(!front||front.point.z/scale<.829)holes++
  }
  console.log('size',scale,'triangles',g.index.count/3,'open or multiply used edges',bad)
  assert(g.index.count/3<=315,'retain a bounded cost per near ornament')
}
for(const radius of [.37,.24]){
  const m=built(k=>bearing(k,0,0,0,radius))
  // Check the exposed bearing pad on each side of the column.
  for(const d of [-1,1])for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++){
    const point=new Vector3(d*1.47*radius+x*.064*radius,-.9,.896+z*.017)
    const heights=new Raycaster(point,new Vector3(0,1,0)).intersectObject(m,false).map(hit=>hit.point.y)
    const top=Math.max(...heights.filter(y=>y>.199&&y<.28&&Math.abs(y-.2485)>.0001))
    const bottom=heights.find(y=>Math.abs(y-.2485)<.0001)
    assert(Number.isFinite(top)&&bottom!==undefined,'missing seat or head beam')
    const gap=bottom-top
    maxGap=Math.max(maxGap,gap)
    if(gap>.0001)loose++
    seats++
  }
}
console.log({open,rays,holes,seats,loose,maxGapMM:Math.round(maxGap*1000)})
assert.equal(open,0,'open or overlapping edge')
assert.equal(holes,0,'tip must cover the cantilever section')
assert.equal(loose,0,'floating bracket')
