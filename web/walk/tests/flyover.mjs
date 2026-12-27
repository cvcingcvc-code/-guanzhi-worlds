// Default, unsteered sailing composition. Project a breast reference
// through the production camera. Visibility through occluders and the
// real boat's interface are separately inspected in departure.mjs.
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {MeshBasicMaterial,PerspectiveCamera,Vector3} from 'three'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
const out=resolve(process.env.OUT||'.artifacts/walk/flyover')
await mkdir(out,{recursive:true})
const script=await build({stdin:{contents:['egret-path','kit','river','boat'].map(k=>'export * from "./'+k+'"').join(';'),resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const {Egret,riverStage,Kit,Skiff,followBoat,seatView}=await import('data:text/javascript;base64,'+Buffer.from(script.outputFiles[0].contents).toString('base64'))
const kit=new Kit(new MeshBasicMaterial())
riverStage(kit);kit.finish()
const report=[]
for(const [width,height] of [[390,844],[360,740],[430,932],[768,1024],[844,390],[1280,800]]){
  for(const eyes of [false,true]){
    const ship=new Skiff('boat'),bird=new Egret()
    const aspect=width/height
    const camera=new PerspectiveCamera(aspect<.78?67:59,aspect,.034,115)
    ship.eyes=eyes
    ship.sail('bell')
    const frames=[],hz=60
    let duration=0,largest=0,streak=0
    for(let i=0;i<hz*5;i++){
      ship.update(1/hz,0,0)
      const p=bird.update(1/hz,ship,true,false)
      const bob=.024*Math.sin(1.57*i/hz)
      if(ship.eyes){
        const eye=seatView(ship,bob)
        camera.position.set(eye.x,eye.y,eye.z)
        camera.rotation.set(-ship.pitch,-ship.yaw,.007*Math.sin(1.38*i/hz),'YXZ')
      }else{
        const {ex,ey,ez,x,y,z}=followBoat(ship,aspect,bob,kit)
        camera.position.set(ex,ey,ez);camera.lookAt(x,y,z)
      }
      camera.updateMatrixWorld()
      const v=new Vector3(p.x,p.y+p.hips+.13,p.z).project(camera)
      const x=width*(1+v.x)/2,y=height*(1-v.y)/2
      const open=v.z<1&&v.z>0&&x>=width*.056&&x<width*.944&&y>Math.max(.113*height,55)&&y<height*.46&&p.airborne>.33
      if(open)duration++
      streak=open?streak+1:0
      largest=Math.max(largest,streak)
      if(i%12===0)frames.push([i/hz,Math.round(x),Math.round(y),+open])
    }
    const row={width,height,eyes,seconds:duration/hz,continuous:largest/hz,frames}
    report.push(row)
    console.log(width,height,eyes,row.seconds.toFixed(2),row.continuous.toFixed(2))
    if(width===390&&process.env.TRACE)console.log(frames.map(item=>item.join('/')).join(' '))
    assert(!bird.flying&&bird.post===1&&ship.bell)
    assert(row.continuous>=(eyes?.2:1.8),'keep a clear stretch over the bow')
  }
}
await writeFile(resolve(out,'flight.json'),JSON.stringify(report,null,2)+'\n')
