// Continuous zoom sweep on flat ground. The live game separately answers
// what happens when masonry shortens the allowed camera travel.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {PerspectiveCamera,Vector3} from 'three'
const raw=await build({stdin:{contents:'export * from "./speaker-view";export {streetAngle} from "./navigation"',resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},format:'esm',bundle:true,write:false})
const {pairBearing,streetAngle}=await import('data:text/javascript;base64,'+Buffer.from(raw.outputFiles[0].contents).toString('base64'))
const sizes=['320x568','360x740','375x812','390x844','393x852','430x932','768x1024','1280x800','1440x900','1920x1080','568x320','844x390']
let count=0,outside=0,edge=0,maxYaw=0
for(const size of sizes){
  const [w,h]=size.split('x').map(Number),a=w/h,cam=new PerspectiveCamera(a<.78?67:59,a,.065,158)
  const shoulder=a<.83?.49:.65
  const point=new Vector3(),pitch=.051
  for(const snow of [false,true])for(let gap=1.38;gap<=2.311;gap+=.031){
    for(let i=0;i<=39;i++){
      const zoom=.74+i*.04,push=zoom**.63,reach=3.94/push
      cam.zoom=zoom/push;cam.updateProjectionMatrix()
      const slope=a*Math.tan(cam.fov*Math.PI/360)/cam.zoom
      const shift=pairBearing(reach,slope,gap,shoulder,streetAngle)
      maxYaw=Math.max(maxYaw,shift.yaw)
      for(const old of [true,false]){
        const angle=streetAngle-(old?0:shift.yaw)
        const left=shoulder-(old?0:shift.inset)
        cam.position.set(left,(snow?1.611:1.488)-.12+reach*Math.sin(pitch),reach*Math.cos(pitch))
        cam.rotation.set(-pitch,0,0,'YXZ');cam.updateMatrixWorld()
        const x=point.set(gap*Math.sin(angle),1.57,-gap*Math.cos(angle)).project(cam).x
        const u=point.set(0,1.57,0).project(cam).x
        if(old)outside+=+(x>1||u< -1)
        else{
          assert(u<0&&x>0)
          edge=Math.max(edge,Math.abs(x),Math.abs(u))
          count++
        }
      }
    }
  }
}
console.log({count,outside,edge,maxYaw})
assert(outside>0&&edge<.61)
