// Project actual world points, then ray-test against the assembled
// palace. The close-ups and the overview share one ratio in all layouts.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {DoubleSide,MeshBasicMaterial,PerspectiveCamera,Vector3,Raycaster} from 'three'
import assert from 'node:assert/strict'
const resolveDir=fileURLToPath(new URL('../src/',import.meta.url))
const contents="export * from './kit';export * from './palace';export * from './structure'"
const {outputFiles}=await build({stdin:{contents,resolveDir},bundle:true,format:'esm',write:false})
const {Kit,palaceStage,outlook,members}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const k=new Kit(new MeshBasicMaterial({side:DoubleSide}))
palaceStage(k);k.finish()
k.group.updateMatrixWorld()
const membersInOrder=[]
for(const pose of [outlook,...members.map(m=>m.close)]){
  const camera=new PerspectiveCamera(pose.fov,4/3,.034,115)
  camera.position.set(...pose.from);camera.lookAt(...pose.aim);camera.updateMatrixWorld()
  k.focus(camera,1.48)
  for(const member of members){
    if(pose!==outlook&&member.close!==pose)continue
    const target=new Vector3(...member.at),point=target.clone().project(camera)
    const ray=new Raycaster(camera.position,target.clone().sub(camera.position).normalize())
    const hit=ray.intersectObjects(k.group.children.filter(m=>m.visible),false)[0]
    assert(hit,'no surface at '+member.name)
    const distance=hit.point.distanceTo(target),loc=hit.face.a*4
    const ink=hit.object.geometry.attributes.ink.array
    const color=(ink[loc]<<16|ink[loc+1]<<8|ink[loc+2]).toString(16)
    const x=(1+point.x)/2,y=(1-point.y)/2
    console.log(pose.name,member.name,'UV',x.toFixed(3),y.toFixed(3),'delta mm',Math.round(distance*1000),'ink',color,'hit',hit.point.toArray().map(c=>+c.toFixed(3)))
    membersInOrder.push({main:pose===outlook,x,y,color,distance})
  }
}
const overview=membersInOrder.filter(a=>a.main)
for(const row of membersInOrder){
  assert(row.distance<.025,'which component covers this anchor?')
  assert(Math.min(row.x,row.y,1-row.x,1-row.y)>.109)
}
for(const a of overview)for(const b of overview){
  if(a===b)continue
  assert(Math.hypot(a.x-b.x,.75*(a.y-b.y))*241>48,'tap targets are too close')
}
