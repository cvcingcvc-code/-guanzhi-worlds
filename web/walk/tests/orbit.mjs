import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {trees} from './canopy.mjs'
const out=await build({entryPoints:[fileURLToPath(new URL('../src/boat.ts',import.meta.url))],bundle:true,format:'esm',write:false})
const {Skiff,followBoat}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'))
let gap=0,rotation=0,count=0,worst,worstAngle
const poses=[[-2.268,5.63],[.162,6.308],[-3.1,4.46],[0,-4.5],[.32,-6.48],[-.5,-2.78],[-.2,-.85],[1.215,-.73],[1.48,.98],[2.1,-1.54],[3.34,-16.28],[-3.38,11.62]]
for(const [x,z] of poses)for(const pitch of [-.043,.213,.64])for(const view of [.45,1.77]){
  const v=new Skiff('boat')
  Object.assign(v,{x,z,pitch})
  let last
  for(let i=0;i<=720;i++){
    v.yaw=i*Math.PI/360
    const s=followBoat(v,view,.024,trees)
    const a=s.x-s.ex,b=s.y-s.ey,c=s.z-s.ez
    const t=Math.hypot(a,b,c)
    const d=[a/t,b/t,c/t]
    if(last){
      count++
      const delta=Math.hypot(last.s.ex-s.ex,last.s.ey-s.ey,last.s.ez-s.ez)
      const angle=Math.acos(Math.min(1,Math.max(-1,d.reduce((acc,val,j)=>acc+val*last.d[j],0))))*180/Math.PI
      if(delta>gap){gap=delta;worst={x,z,pitch,view,yaw:v.yaw,prev:last.s,s}}
      if(angle>rotation){rotation=angle;worstAngle={x,z,pitch,view,yaw:v.yaw,prev:last.s,s}}
    }
    last={s,d}
  }
}
console.log('Orbit transitions',{count,gap,rotation})
if(gap>.32||rotation>4)console.log(JSON.stringify({worst,worstAngle}))
assert(gap<.32&&rotation<4)
