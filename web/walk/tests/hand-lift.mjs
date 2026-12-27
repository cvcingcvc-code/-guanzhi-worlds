// Test-only observer. Read matrices after the production pose applies, never
// replace the grip, animation, route or visibility decision with a mock.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/courtesy')
await mkdir(out,{recursive:true})
const source=`export {neighbour} from './neighbour'
export {Walker} from './navigation'
export {MeshBasicMaterial,PerspectiveCamera,Vector3} from 'three'`
const observer={name:'read-hand',setup(api){
 api.onLoad({filter:/[/\\]neighbour\.ts$/},async({path})=>{
  const original=await readFile(path,'utf8')
  const contents=original.replace('return {mesh,pose,cane}','return {mesh,pose,cane,carry}').replace('    if(cover&&d<','    globalThis.poseReadout=figure\n    if(cover&&d<')
  assert(contents.includes('poseReadout=figure')&&contents.includes('pose,cane,carry'))
  return {contents,loader:'ts'}
 })
}}
const result=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},plugins:[observer],bundle:true,format:'esm',write:false})
const {neighbour,Walker,MeshBasicMaterial,PerspectiveCamera,Vector3}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const camera=new PerspectiveCamera(59,1,.065,158),test=neighbour(new MeshBasicMaterial(),'river')
const {actor:a}=test
const w=new Walker('river')
a.settle(w)
const p=new Vector3(),q=new Vector3(),y=new Vector3()
const obs={poses:0,series:0,pointing:0,grip:0,upper:0,lower:0,roll:0,minRaise:Infinity,maxRaise:-Infinity,worstStep:0,geometry:[],maxRadius:0}
function pose(gap,angle,far,gesture){
 const d=a.face+angle
 const x=a.x+Math.sin(d)*gap,z=a.z-Math.cos(d)*gap
 // The camera points from behind the participant to the performer.
 camera.position.set(a.x+Math.sin(d)*(far?11:4),a.y+1.48,a.z-Math.cos(d)*(far?11:4))
 camera.lookAt(a.x,a.y+1.41,a.z);camera.updateMatrixWorld()
 globalThis.poseReadout=null
 test.show(camera,{x,y:a.y,z},true,gesture)
 const r=globalThis.poseReadout
 assert(r&&test.group.visible&&test.level()===(far?1:2))
 const {cane,carry:{upper,lower,hand},mesh}=r
 const shaft=p.setFromMatrixPosition(cane.matrixWorld)
 const palm=q.setFromMatrixPosition(hand.matrixWorld)
 obs.grip=Math.max(obs.grip,shaft.distanceTo(palm))
 obs.upper=Math.max(obs.upper,Math.abs(y.setFromMatrixPosition(upper.matrixWorld).distanceTo(q.setFromMatrixPosition(lower.matrixWorld))-.307))
 obs.lower=Math.max(obs.lower,Math.abs(palm.setFromMatrixPosition(hand.matrixWorld).distanceTo(y.setFromMatrixPosition(lower.matrixWorld))-.284))
 y.set(0,1,0).transformDirection(cane.matrixWorld)
 obs.roll=Math.max(obs.roll,Math.acos(Math.min(1,y.y)))
 const g=mesh.geometry,triangles=g.index.count/3
 if(!obs.geometry.includes(triangles))obs.geometry.push(triangles)
 const radial=g.boundingSphere
 if(gap<1.1||gesture&&gesture.amount===1){
  for(let i=0;i<g.attributes.position.count;i++){
   const dist=q.fromBufferAttribute(g.attributes.position,i).distanceTo(radial.center)
   assert(dist<=radial.radius,'pose outside the render bounds')
   obs.maxRadius=Math.max(obs.maxRadius,dist)
  }
 }
 obs.poses++
 if(gesture)obs.pointing++
 return shaft.clone()
}
for(const far of [false,true]){
 for(let i=0;i<4;i++){
  Object.assign(a,{working:i===1?1:0,speed:i>1?1.16:0,clock:i*1.73,paces:i*.197,steps:i*.822})
  for(const angle of [0,-1.3,1.3,Math.PI]){
   const rest=pose(3.6,angle,far)
   let last=rest,turn
   for(let j=1;j<=270;j++){
    const current=pose(3.6-(j<=135?j:270-j)*.02,angle,far)
    obs.worstStep=Math.max(obs.worstStep,current.distanceTo(last))
    if(j===135)turn=current
    last=current
   }
   const delta=turn.y-rest.y
   obs.minRaise=Math.min(obs.minRaise,delta)
   obs.maxRaise=Math.max(obs.maxRaise,delta)
   assert(last.distanceTo(rest)<1e-5,'grip did not return')
   obs.series++
  }
  for(const dir of [-2.8,-.93,.93,2.8]){
    for(let j=0;j<=20;j++)pose(1.85,0,far,{way:{bearing:a.face+dir},amount:j/20})
  }
 }
}
console.log(JSON.stringify(obs))
await writeFile(resolve(out,'grip.json'),JSON.stringify(obs,null,2)+'\n')
assert(obs.grip<1e-6&&obs.upper<1e-6&&obs.lower<1e-6)
assert(obs.roll<.5&&obs.geometry.length===2)
assert(obs.minRaise>.15&&obs.maxRaise<.36&&obs.worstStep<.01)
