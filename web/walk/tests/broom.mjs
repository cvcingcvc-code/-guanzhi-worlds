import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
const source="export * from './sweeper';export * from './places';export * from './resident';export {winterWrap} from './neighbour'"
const bundle=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},write:false,bundle:true,format:'esm'})
const {sweepPose,Resident,TAU,walkable,distance,winterWrap}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const root=new Group(),torso=new Group(),body=new Group(),shaft=new Group(),brush=new Group()
root.add(torso,shaft,brush)
torso.add(body);body.position.y=-.863
function sleeve(s){
  const upper=new Group(),lower=new Group(),hand=new Group()
  body.add(upper);upper.add(lower);lower.add(hand)
  upper.position.set(.21*s,1.356,0);lower.position.y=-.307;hand.position.y=-.284
  return {upper,lower,hand}
}
const l=sleeve(-1),r=sleeve(1),pose=sweepPose(l,r,shaft,brush)
const v=new Vector3(),centre=new Vector3()
// Enclose the actual draped vertices, not just the previous round collar.
let bound=0,nodes=0
winterWrap({rings(count,levels,kind,point){
  assert.equal(count*levels,270)
  for(let j=0;j<levels;j++)for(let i=0;i<count;i++){
    const [[x,y,z]]=point(j,i)
    assert([x,y,z].every(Number.isFinite))
    bound=Math.max(bound,Math.hypot(x,y-1.39,z))
    nodes++
  }
}})
assert.equal(nodes,270)
assert(bound>.2&&bound<.26)
let shawl=Infinity,cap=Infinity
let max=0,rest=0,stroke=0,highPoint=0,tipClear=Infinity,tests=0
for(let i=0;i<180;i++){
  for(let j=0;j<=10;j++){
    const work=j/10,t=i/180*TAU/3.08,wave=Math.sin(t*3.08),weight=Math.sin(t*5.93)*(1-work),swing=Math.cos(t*5.93)*(1-work)
    torso.rotation.set(-.017-.177*work,-.094*swing-.134*work*wave,.018*weight+.039*work*wave)
    torso.position.set(.018*weight+.043*work*wave,.919-.067*(1-work)**2,0)
    const {low,high,lift}=pose(t,work,swing)
    for(const [arm,target] of [[l,low],[r,high]]){
      max=Math.max(max,arm.hand.getWorldPosition(v).distanceTo(target))
      const local=shaft.worldToLocal(v.copy(target))
      assert(local.y>0&&local.y<1.515&&Math.hypot(local.x,local.z)<1e-6)
    }
    // Conservative radii include the stick. Sample both ends of the
    // upper grip while the body and the pole are moving independently.
    function gap(y,z,radius){
      body.localToWorld(centre.set(0,y,z))
      shaft.worldToLocal(centre)
      centre.y-=Math.max(0,Math.min(1.531,centre.y))
      return centre.length()-radius-.024
    }
    shawl=Math.min(shawl,gap(1.39,0,Math.max(bound,.215)))
    cap=Math.min(cap,gap(1.636,.02,.18))
    assert(lift>=0)
    if(work===1){
      if(lift===0)stroke++
      highPoint=Math.max(highPoint,lift)
    }
    if(work===0)tipClear=Math.min(tipClear,lift)
    rest=Math.max(rest,Math.abs(low.distanceTo(high)-.244))
    tests++
  }
}
console.log('Hand error in mm, grip spacing error, sweep contacts, upstroke, walking clearance',{tests,max:max*1000,rest,stroke,highPoint,tipClear})
console.log('Clearance of the two bounding spheres (m)',{shawl,cap,bound,nodes})
assert(shawl>0&&cap>0)
assert(max<.002&&rest<.00001&&stroke>=85&&highPoint>.09&&tipClear>.12)
for(const p of new Resident('snow').stops){
  const r=new Resident('snow')
  let max=-8,min=9
  for(let n=0;n<2400;n++){
    const w={...p,speed:0}
    r.update(.047,w)
    min=Math.min(distance(r,w),min)
    max=Math.max(max,r.x)
    assert(walkable('snow',r.x,r.z))
  }
  console.log('Blocked stop',p.x,p.z,{min,max,path:r.steps})
  assert(r.steps>38&&max>3.5&&min>.8)
}
console.log('OK hands, shaft and feet')
