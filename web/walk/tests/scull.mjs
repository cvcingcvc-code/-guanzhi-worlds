import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {readStudy} from './read-study.mjs'
import {fileURLToPath} from 'node:url'
import {BufferGeometry,BufferAttribute,Mesh,MeshBasicMaterial,DoubleSide,Raycaster,Vector3} from 'three'
const resolveDir=fileURLToPath(new URL('../src/',import.meta.url))
const result=await build({stdin:{contents:"export * from './scull'",resolveDir},bundle:true,write:false,format:'esm'})
const {upper,lower,rigScull,stern,quarter}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const rig=rigScull(),up=new Vector3(0,1,0)
let low=Infinity,high=0,miss=0,poses=0
for(const power of [0,.2,.6,1]){
  let previous
  for(let i=0;i<=720;i++){
    const t=i*.015,a=Math.sin(i*Math.PI/180)*.19*power,c=Math.cos(a),s=Math.sin(a)
    rig.solve(t,a,power)
    const {elbow,anchor,palm,forearm,body,rotation}=rig
    assert(Math.abs(elbow.distanceTo(anchor)-upper)<1e-7)
    assert(Math.abs(forearm.length()-lower)<1e-7)
    const center=elbow.clone().add(forearm).applyQuaternion(rotation).add(body).applyAxisAngle(up,quarter).add(new Vector3(...stern))
    const target=new Vector3(-.15-.096*c+.927*s,2.226,1.76-.096*s-.927*c)
    miss=Math.max(miss,target.distanceTo(center))
    assert(miss<1e-6,'palm left handle')
    const bend=elbow.clone().sub(anchor).angleTo(forearm)*180/Math.PI
    low=Math.min(low,bend);high=Math.max(high,bend)
    if(previous)assert(previous.distanceTo(elbow)<.012,'elbow jumped')
    previous=elbow.clone()
    assert(palm.x<-.11&&elbow.x<-.24)
    poses++
  }
}
assert(low>22&&high<119)
const data=await readStudy(new URL('../../walk-dist/art/boat.bin',import.meta.url))
const n=data.readUInt16LE(0),total=data.readUInt32LE(4)
const xyz=new Float32Array(n*3),indices=new Uint16Array(total)
for(let i=0;i<n;i++)for(let j=0;j<3;j++)xyz[3*i+j]=data.readInt16LE(12+i*10+2*j)/2000
for(let i=0;i<total;i++)indices[i]=data.readUInt16LE(12+n*10+2*i)
const geometry=new BufferGeometry()
geometry.setAttribute('position',new BufferAttribute(xyz,3));geometry.setIndex(new BufferAttribute(indices,1))
const mesh=new Mesh(geometry,new MeshBasicMaterial({side:DoubleSide})),gaps=[]
for(const side of [-1,1])for(const toe of [-.17,-.105,-.055,0,.051]){
  const p=new Vector3(side*.132,0,side*.145+toe).applyAxisAngle(up,quarter).add(new Vector3(...stern))
  const hits=new Raycaster(new Vector3(p.x,p.y+.055,p.z),new Vector3(0,-1,0)).intersectObject(mesh)
  assert(hits.length)
  gaps.push((p.y-hits[0].point.y)*1000)
}
assert(gaps.every(gap=>gap>=-1&&gap<5),gaps)
console.log(poses,'poses, angle',low.toFixed(2),high.toFixed(2),'deg, maximum hand error',miss,'m, deck gaps',gaps.map(g=>+g.toFixed(2)),'mm')
