// Independent rays through a moving figure. The test does not inspect the
// bounds or margins used by the runtime visibility decision.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/passers')
await mkdir(out,{recursive:true})
const source=`export {neighbour} from './neighbour'
export {Walker} from './navigation'
export {Kit} from './kit'
export {cameraClear} from './sight'
export {riverStage} from './river'
export {palaceStage} from './palace'
export {floor,walkable} from './places'
export {MeshBasicMaterial,DoubleSide,PerspectiveCamera,Vector3,Raycaster} from 'three'`
const js=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const {neighbour,Walker,Kit,cameraClear,riverStage,palaceStage,floor,walkable,
 MeshBasicMaterial,DoubleSide,PerspectiveCamera,Vector3,Raycaster}=await import('data:text/javascript;base64,'+Buffer.from(js.outputFiles[0].contents).toString('base64'))
const cam=new PerspectiveCamera(59,1280/800,.065,158),material=new MeshBasicMaterial({side:DoubleSide})
const target=new Vector3(),aim=new Vector3(),cast=new Raycaster(),dir=new Vector3()
const results=[]
for(const land of ['river','snow']){
 const scene=new Kit()
 ;(land==='river'?riverStage:palaceStage)(scene)
 scene.finish()
 const n=neighbour(material,land),a=n.actor,w=new Walker(land)
 a.settle(w)
 const stats=type=>({land,type,poses:0,seen:0,blocked:0,near:0,worst:0,gaze:null,first:[],closest:null})
 const free=stats('eyes'),orbit=stats('orbit')
 const test=(x,z,yaw,pitch,arm)=>{
  if(!walkable(land,x,z))return
  const y=floor(land,x,z),row=arm?orbit:free
  target.set(x,y+(land==='river'?1.488:1.611),z)
  if(arm){
   dir.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
   arm=scene.safeReach(target,dir.x,dir.y,dir.z,arm)
   for(let t=.15;t<=arm;t+=.12){
    aim.copy(target).addScaledVector(dir,t)
    if(!cameraClear(land,aim.x,aim.y,aim.z)){arm=t-.21;break}
   }
   if(arm<1.95)return
   cam.position.copy(target).addScaledVector(dir,arm)
  }else cam.position.set(x,y+1.596,z)
  cam.rotation.set(-pitch,-yaw,0,'YXZ')
  cam.updateMatrixWorld()
  n.show(cam,{x,y,z},true)
  row.poses++
  if(!n.group.visible)return
  row.seen++
  n.group.updateMatrixWorld()
  const mesh=n.group.children.filter(m=>m.visible)
  let blocks=0,hits=0,nearest=Infinity
  for(const [side,lift] of [[0,0],[0,-.144],[0,.08],[-.083,0],[.083,0]]){
   aim.copy(target)
   aim.x+=Math.cos(yaw)*side;aim.y+=lift;aim.z+=Math.sin(yaw)*side
   if(arm)cast.set(cam.position,aim.sub(cam.position).normalize())
   else cast.setFromCamera({x:side*7.5,y:lift*5},cam)
   cast.near=.001;cast.far=arm?arm-.25:.51
   const hit=cast.intersectObjects(mesh)[0]
   if(!hit)continue
   hits++
   if(arm)blocks++
   nearest=Math.min(nearest,hit.distance)
  }
  if(!hits)return
  const pose={x,z,yaw,pitch,arm,actor:[a.x,a.z,a.face],clock:a.clock,blocks,nearest}
  row.gaze=Math.min(row.gaze??100,nearest)
  if(!row.closest||row.closest.nearest>nearest)row.closest=pose
  if(nearest<.22)row.near++
  if(blocks){
   row.blocked++
   if(blocks>row.worst){row.worst=blocks;row.first.push(pose)}
  }
 }
 for(let step=0;step<20;step++){
  for(let j=0;j<24;j++){
   const yaw=j*Math.PI/12
   for(const pitch of [.13,-.04,.28]){
    for(const arm of [5.12,3.94])for(const length of [1.72,arm-.6,arm+.62]){
     for(const side of [-.71,.71,0]){
      const x=a.x+Math.sin(yaw)*length+Math.cos(yaw)*side,z=a.z-Math.cos(yaw)*length+Math.sin(yaw)*side
      test(x,z,yaw,pitch,arm)
     }
    }
   }
   for(const gap of [.91,1.03,1.24]){
    const x=a.x-Math.sin(yaw)*gap,z=a.z+Math.cos(yaw)*gap
    for(const pitch of [-.3,.13])test(x,z,yaw,pitch,0)
   }
  }
  for(let b=0;b<34;b++)a.update(1/30,w)
 }
 for(const row of [orbit,free]){
  console.log(land,row.type,row.poses,row.seen,row.near,row.blocked,row.worst,row.gaze)
  results.push(row)
 }
}
await writeFile(resolve(out,'rays.json'),JSON.stringify(results,null,2)+'\n')
// The original failed at four orbit poses and one eye-height pose.
// Keep at least as many actor submissions as the previous build.
const minimum=[8450,2790,19844,2880]
for(const [i,row] of results.entries()){
 assert.equal(row.blocked,0,JSON.stringify(row.first))
 assert.equal(row.near,0,JSON.stringify(row.closest))
 assert(row.seen>=minimum[i],'guard hid too many passers-by')
}
