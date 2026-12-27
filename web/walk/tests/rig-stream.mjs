// Exact geometry checks and paired CPU update times. The companion
// browser study measures the bytes actually passed to WebGL.
import {build} from 'esbuild'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const out=resolve(process.env.OUT||'.artifacts/walk/rig-stream')
const current=fileURLToPath(new URL('../src/',import.meta.url))
const source=`import {MeshBasicMaterial,PerspectiveCamera} from 'three'
import {teaKeeper,counter} from './tea-keeper'
import {vessel} from './punt'
import {Stroke} from './punt-stroke'
const mat=new MeshBasicMaterial()
export function rig(kind,near){
  const eye=new PerspectiveCamera()
  if(kind==='vessel'){
    const prop=vessel(mat,near),stroke=new Stroke()
    return {mesh:prop.mesh,sample(i){
      const t=i*.083,v=i%73<39?0:Math.sin(i*.013)**2
      prop.pose(stroke.sample(t%5.8,v,t),v,.72*Math.sin(.16*i))
    }}
  }
  const person=teaKeeper(mat)
  eye.position.set(counter.x+(near?3.4:10),1.82,counter.z)
  eye.lookAt(counter.x,1.24,counter.z);eye.updateMatrixWorld()
  const sample=i=>{
    if(i%53===1)person.offer()
    const info=person.show(eye,{x:counter.x+3.42,z:counter.z+1.31*Math.cos(i*.033)},true,.1,false)
    if(info.tier!==(near?2:1))throw Error('Wrong distance')
  }
  sample(0)
  return {mesh:person.group.children[0],sample}
}`
async function factory(resolveDir){
  const js=await build({stdin:{contents:source,resolveDir},bundle:true,write:false,format:'esm'})
  return (await import('data:text/javascript;base64,'+Buffer.from(js.outputFiles[0].contents).toString('base64'))).rig
}
const groups=[]
if(process.env.FROM)groups.push(['before',await factory(resolve(process.env.FROM))])
groups.push(['current',await factory(current)])
const details={node:process.version,scope:'CPU pose preparation only, interleaved blocks of 32 updates on the same Node process. Geometry bytes hashed independently at 191 times. No rendering.',results:[]}
await mkdir(out,{recursive:true})
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
const streams=['position','normal']
for(const kind of ['vessel','keeper'])for(const near of [true,false]){
  const list=groups.map(([label,make])=>({label,...make(kind,near),times:[]}))
  for(const q of list){
    const g=q.mesh.geometry,a=g.attributes
    const sha=createHash('sha256')
    sha.update(bytes(g.index.array))
    const total=a.position.array.byteLength*2
    let span=0
    for(let i=0;i<191;i++){
      q.sample(i)
      for(const key of [...streams,'ink'])sha.update(bytes(a[key].array))
      if(i===0){
        q.last=streams.map(k=>a[k].array.slice())
      }else{
        for(const [k,name] of streams.entries()){
          const attribute=a[name],v=attribute.array,ranges=attribute.updateRanges
          assert(ranges.length<=1,'avoid accumulating one range per sample')
          const {start,count}=ranges.length?ranges[0]:{start:0,count:v.length}
          assert(start>=0&&start+count===v.length)
          span+=count*4
          q.last[k].set(v.subarray(start),start)
          assert(bytes(q.last[k]).equals(bytes(v)),'declared updates must cover every changed value')
          if(process.env.FROM&&q.label==='current')assert(start>0,'a fixed part should never be re-uploaded')
          if(i%7===1)attribute.clearUpdateRanges() // skip several uploads as during culling
        }
      }
    }
    q.geometry={vertices:a.position.count,faces:g.index.count/3,total,perFrame:span/190,sha256:sha.digest('hex')}
  }
  assert.equal(new Set(list.map(q=>q.geometry.sha256)).size,1,'geometry changed')
  for(let j=0;j<44;j++){
    for(const q of j%2?list:list.slice().reverse()){
      const start=performance.now()
      for(let i=0;i<32;i++)q.sample(i+32*j)
      const ms=performance.now()-start
      if(j>=4)q.times.push(ms/32)
      for(const k of streams)q.mesh.geometry.attributes[k].clearUpdateRanges()
    }
  }
  for(const q of list){
    const sorted=q.times.slice().sort((a,b)=>a-b)
    const row={kind,near,label:q.label,...q.geometry,p50:(sorted[19]+sorted[20])*.5,p95:sorted[37]}
    console.log(kind,near,q.label,row.vertices,row.total,row.perFrame,row.p50.toFixed(4),row.p95.toFixed(4))
    details.results.push({...row,ms:q.times})
  }
}
await writeFile(out+'/stream.json',JSON.stringify(details,null,2)+'\n')
