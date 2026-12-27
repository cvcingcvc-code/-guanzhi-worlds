// Cast independently against the actual posed, indexed figure. No use of
// the production cover dimensions, visibility decision or shadow receiver.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const dir=fileURLToPath(new URL('../src/',import.meta.url))
const built=await build({stdin:{contents:`
export {neighbour} from './neighbour'
export {Walker} from './navigation'
export {MeshBasicMaterial,DoubleSide,PerspectiveCamera,Vector3,Raycaster} from 'three'
`,resolveDir:dir},bundle:true,format:'esm',write:false})
const {neighbour,Walker,MeshBasicMaterial,DoubleSide,PerspectiveCamera,Vector3,Raycaster}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'))
const out=resolve(process.env.OUT||'.artifacts/walk/umbrella-ray')
await mkdir(out,{recursive:true})
const material=new MeshBasicMaterial({side:DoubleSide})
const w=new Walker('river'),n=neighbour(material,'river'),cast=new Raycaster()
const target=new Vector3(w.x,w.y+1.488,w.z)
const stats=[]
for(const [width,height] of [[390,844],[768,1024],[1280,800]]){
  const portrait=width/height<.83
  const cam=new PerspectiveCamera(width/height<.78?67:59,width/height,.065,158)
  const reach=portrait?5.12:5.71
  const log={width,height,poses:0,visible:0,blocked:0,intersections:0,nearest:null,worst:0,examples:[]}
  for(const p of [.139,.119,.155]){
    for(let step=0;step<=80;step++){
      const y=2.85+step*.0075
      cam.position.copy(target).addScaledVector(new Vector3(-Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)),reach)
      cam.rotation.set(-p,-y,0,'YXZ')
      cam.updateMatrixWorld()
      n.show(cam,w,true);log.poses++
      if(!n.group.visible)continue
      log.visible++
      n.group.updateMatrixWorld()
      let c=0
      for(const lift of [-.233,0,.148])for(const side of [-.095,0,.095]){
        const aim=new Vector3(w.x+Math.cos(y)*side,target.y+lift,w.z+Math.sin(y)*side)
        const delta=aim.sub(cam.position)
        cast.set(cam.position,delta.normalize())
        cast.near=.066;cast.far=reach-.22
        const hit=cast.intersectObjects(n.group.children.filter(o=>o.visible))[0]
        if(hit){
          c++
          log.nearest=Math.min(log.nearest??Infinity,hit.distance)
        }
      }
      if(c){
        log.intersections+=c;log.blocked++
        if(c>log.worst){log.worst=c;log.examples.push({yaw:y,pitch:p,c})}
      }
    }
  }
  cam.position.set(w.x,w.y+1.596,w.z);cam.lookAt(n.actor.x,n.actor.y+1.3,n.actor.z)
  cam.updateMatrixWorld();n.show(cam,w,true)
  assert(n.group.visible,'passer-by should still be there when viewed from the pier')
  stats.push(log);console.log(JSON.stringify(log))
}
await writeFile(out+'/rays.json',JSON.stringify(stats,null,2)+'\n')
for(const s of stats){
  assert(s.visible>.25*s.poses,'do not remove the pedestrian to pass the test')
  assert.equal(s.blocked,0)
}
