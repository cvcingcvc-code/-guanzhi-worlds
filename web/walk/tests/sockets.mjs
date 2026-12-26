import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {readStudy} from './read-study.mjs'
import {DoubleSide,MeshBasicMaterial,PerspectiveCamera,Vector3,Raycaster} from 'three'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const folder=process.env.BUILD||fileURLToPath(new URL('../../walk-dist/',import.meta.url))
const src=await readStudy(resolve(folder,'art/bay.bin'))
const {outputFiles}=await build({stdin:{contents:"export * from './kit';export * from './palace'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const {Kit,studyModel,palaceStage}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const n=src.readUInt16LE(0),full=src.readUInt32LE(4),far=src.readUInt32LE(8),offset=12
const model={bytes:src.buffer.slice(src.byteOffset,src.byteOffset+src.length),n,indices:new Uint16Array(src.buffer,src.byteOffset+12+10*n,full+far),offset,full}
const k=new Kit(new MeshBasicMaterial({side:DoubleSide}));const mat=new MeshBasicMaterial({side:DoubleSide})
const mesh=studyModel(model,mat)
mesh.scale.setScalar(.827);mesh.position.set(0,1.93,-19.11)
palaceStage(k);k.finish();k.group.add(mesh);k.group.updateMatrixWorld()
// Eye-level rays into each sill return between the original six doors
// and the two flanks. The light patches were open sky through the shell.
const ray=new Raycaster()
let probes=0,miss=0
for(const distant of [false,true]){
  mesh.geometry.setDrawRange(distant?full:0,distant?far:full)
  for(const side of [-1,1])for(const x of [-.05,.47]){
    const cam=new PerspectiveCamera(59,1.6,.065,158)
    cam.position.set(x*side,1.93+1.596,-15.3)
    cam.lookAt(2.582*side,2.178,-20.73);cam.updateMatrixWorld()
    k.focus(cam,distant?.1:1.48)
    const targets=k.group.children.filter(t=>t.visible)
    for(let u=0;u<22;u++)for(let v=0;v<12;v++){
      const target=new Vector3((2.545+u*.012)*side,1.93+.063+v*.025,-20.724)
      ray.set(cam.position,target.sub(cam.position).normalize())
      probes++
      const hit=ray.intersectObjects(targets,false)[0]
      if(!hit||hit.point.z< -21.48||hit.point.y<1.898)miss++
    }
  }
}
console.log('threshold',probes,'exposed',miss)
mesh.geometry.setDrawRange(0,full)
const rings=[]
for(const [h,r] of [[.689,.580],[.773,.573],[.826,.567]]){
  let short=0,through=0,max=0,rr=0,unpainted=0
  for(const sign of [-1,1])for(let j=0;j<144;j++){
    const a=(j+.25)*Math.PI/72
    const centre=new Vector3(sign*34/11,h,-.383).multiplyScalar(.827).add(mesh.position)
    const dir=new Vector3(Math.sin(a),0,Math.cos(a))
    ray.set(centre.clone().addScaledVector(dir,.545),dir.negate())
    const hit=ray.intersectObject(mesh,false)[0]
    if(!hit){short++;continue}
    const rad=(.545-hit.distance)/.827
    max=Math.max(max,Math.abs(rad-r))
    if(rad<r-.004||rad>r+.004)short++
    const p=hit.face.a*4,ink=mesh.geometry.attributes.ink.array
    if(ink[p]>ink[p+1]*2)through++
    if(ink[p+3]!==8)unpainted++
    rr++
  }
  rings.push({h,r,short,through,max,rr,unpainted})
}
console.log('Metal bands',rings)
// Original 24 lotus lobes and the flat square base in scenes/v3/joinery.py.
let square=0,petals=0,small=0,minRelief=Infinity,sunken=0,stoneLabels=0
for(const sign of [-1,1]){
  const centre=new Vector3(sign*34/11,0,-.383)
  const above=dir=>{
    ray.set(centre.clone().add(dir).multiplyScalar(.827).add(mesh.position),new Vector3(0,-1,0))
    const hit=ray.intersectObject(mesh,false)[0]
    const y=hit?(hit.point.y-1.93)/.827:-1
    if(hit?.object.geometry.attributes.ink.array[hit.face.a*4+3]!==0)stoneLabels++
    return y
  }
  for(const side of [-1,1])for(const end of [-1,1])for(let a=0;a<6;a++)for(let b=0;b<6;b++){
    square++
    const y=above(new Vector3(side*(.566+a*.034),.328,end*(.566+b*.034)))
    if(Math.abs(y-.152)>.0015)sunken++
  }
  function relief(angle){
    const d=new Vector3(Math.cos(angle),0,Math.sin(angle))
    const start=centre.clone().add(new Vector3(0,.49,0)).addScaledVector(d,.82)
    ray.set(start.multiplyScalar(.827).add(mesh.position),d.negate())
    const hit=ray.intersectObject(mesh,false)[0]
    if(hit?.object.geometry.attributes.ink.array[hit.face.a*4+3]!==0)stoneLabels++
    return hit?.distance??1
  }
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12
    const mm=(Math.min(relief(a-Math.PI/24),relief(a+Math.PI/24))-relief(a))*1000
    petals++
    minRelief=Math.min(minRelief,mm)
    if(mm<12)small++
  }
}
console.log('lotus',{square,sunken,petals,small,minRelief,stoneLabels})
assert.equal(miss,0,'close the sill returns at both levels of detail')
for(const r of rings){
  assert.equal(r.short,0,'retain the metal rim within 4 mm')
  assert.equal(r.through,0,'lacquer pokes through a band')
  assert.equal(r.rr,288)
  assert.equal(r.unpainted,0,'use metal surface for both gilt and bronze')
}
assert.equal(sunken,0,'support all four corners of each shoe')
assert.equal(stoneLabels,0,'stone base treated as wood')
assert.equal(small,0,'retain a distinct projection for every petal')
