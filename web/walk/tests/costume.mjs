// CPU pose and buffer costs only. GPU costs belong in the full browser run.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {MeshBasicMaterial,PerspectiveCamera} from 'three'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const result=await build({stdin:{contents:"export * from './neighbour';export * from './navigation';",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},write:false,bundle:true,format:'esm'})
const {neighbour,Walker}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const material=new MeshBasicMaterial()
const camera=new PerspectiveCamera(60,1,.04,100)
const report={runtime:process.versions.node,units:'ms, Node CPU pose and buffer preparation only',timings:[]}
const land=process.env.LAND||'river'
const w=new Walker(land),started=performance.now(),c=neighbour(material,land)
report.land=land
report.setup=performance.now()-started
const {actor}=c
const size=c.group.children.length
for(const [dist,lod] of [[32,0],[14,1],[3,2],[8,2],[11,1],[8,1],[3,2]]){
  const ts=[]
  function pose(i){
    actor.update(1/60,w)
    camera.position.set(actor.x,actor.y+1.61,actor.z+dist)
    const tick=performance.now();c.show(camera,w,true)
    const elapsed=performance.now()-tick
    if(i>=0)ts.push(elapsed)
    assert.equal(c.level(),lod)
    return elapsed
  }
  const cold=pose(-1)
  for(let i=-60;i<540;i++)pose(i)
  const batch=c.group.visible?c.group.children.filter(m=>m.visible):[]
  const triangles=batch.reduce((n,m)=>n+m.geometry.index.count/3,0)
  const bytes=batch.reduce((n,m)=>n+Object.values(m.geometry.attributes).filter(a=>a.usage===35048).reduce((v,k)=>v+k.array.byteLength,0),0)
  ts.sort((a,b)=>a-b)
  const cut=p=>+ts[Math.floor(p*ts.length)].toFixed(5)
  const row={dist,lod,faces:triangles,batches:batch.length,dirtyBytes:bytes,first:+cold.toFixed(4),samples:ts.length,p50:cut(.5),p95:cut(.95)}
  console.log(row);report.timings.push(row)
  if(lod)assert(bytes>0&&batch.length===2&&triangles<=12000)
  for(const o of batch){
    const g=o.geometry
    if(!g.attributes.normal)continue
    const pos=g.attributes.position
    for(let i=0;i<pos.count;i++){
      const s=g.boundingSphere
      const d=Math.hypot(pos.getX(i)-s.center.x,pos.getY(i)-s.center.y,pos.getZ(i)-s.center.z)
      assert(d<s.radius&&Number.isFinite(d))
    }
  }
}
assert.equal(c.group.children.length,size+1)
const out=resolve(process.env.OUT||'.artifacts/walk/costume')
await mkdir(out,{recursive:true})
await writeFile(out+'/costume.json',JSON.stringify(report))
console.log('OK one far and one near mesh retained, hysteresis, no NaNs')
