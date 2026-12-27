// Inspect which parts of a real world enter the visible draws. A geometry
// budget is deterministic and complementary to browser frame-time traces.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {PerspectiveCamera,MeshBasicMaterial} from 'three'
import assert from 'node:assert/strict'
const base=fileURLToPath(new URL('../src/',import.meta.url))
const js=await build({stdin:{contents:"export * from './kit';export * from './palace';export * from './river'",resolveDir:base},bundle:true,format:'esm',write:false})
const {Kit,palaceStage,riverStage}=await import('data:text/javascript;base64,'+Buffer.from(js.outputFiles[0].contents).toString('base64'))
const eye=new PerspectiveCamera(67,390/844,.07,160)
const stat=(a)=>Math.round(a.reduce((t,n)=>t+n,0)/a.length)
for(const [name,stage,positions] of [
  ['river',riverStage,[[-8.58,3.26,17.82],[-5.82,2.58,7.82],[-2,3.32,1.58],[6.2,2.28,-11.55]]],
  ['snow',palaceStage,[[-1.28,3.17,16.71],[-14.88,2.1,2.31],[0,2.44,-3.6],[-3,3.1,-12.18]]]
]){
  const k=new Kit(new MeshBasicMaterial())
  stage(k);k.finish()
  console.log(name,'batches',k.group.children.length)
  const rows=k.group.children.map((m,i)=>{
    const g=m.geometry,bb=g.boundingBox
    const p=bb.min.clone().add(bb.max).multiplyScalar(.5)
    const span=bb.max.clone().sub(bb.min)
    return {i,pos:p.toArray().map(Math.round),size:span.toArray().map(Math.round),seen:new Array(4).fill(0)}
  })
  // Moving budget below the R62 means. Allow a small cost for new
  // cultural objects, but fail if the entire street is drawn again.
  const meanLimit=name==='river'?[42400,33100,31500,24750]:[53600,41500]
  for(const [j,[detail,reflected]] of [[1,false],[.39,false],[1,true],[.39,true]].entries()){
    if(name==='snow'&&reflected)continue // There is no canal in the palace.
    const cost=[],draws=[]
    for(const [x,y,z] of positions)for(let i=0;i<48;i++){
      eye.position.set(x,reflected?-y:y,z)
      eye.rotation.set(reflected?.21:-.21,i*Math.PI/24,0,'YXZ')
      eye.updateMatrixWorld()
      k.focus(eye,detail,reflected)
      let sum=0,count=0
      for(const [i,m] of k.group.children.entries())if(m.visible){
        const triangles=m.geometry.drawRange.count/3
        sum+=triangles;count++;rows[i].seen[j]+=triangles
      }
      cost.push(sum);draws.push(count)
    }
    assert(Math.min(...cost)>0)
    assert(stat(cost)<meanLimit[j],name+' '+detail+' geometry')
    assert(stat(draws)<=17,name+' '+detail+' draw calls')
    console.log(name,detail,reflected,cost.length,stat(cost),Math.max(...cost),stat(draws),Math.max(...draws))
  }
  if(process.env.LIST){
    for(const a of rows.sort((l,r)=>r.seen[1]-l.seen[1]).slice(0,20))console.log(a.i,a.pos.join(','),a.size.join(','),a.seen.map(n=>Math.round(n/(48*positions.length))).join(','))
  }
}
