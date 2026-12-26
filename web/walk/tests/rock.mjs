// Measure the actual stone under the snow at each courtyard rock. The
// near and far crowns must meet at the rim even with trim switched off.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {MeshBasicMaterial,DoubleSide,Vector3,PerspectiveCamera,Raycaster} from 'three'
const {outputFiles}=await build({stdin:{contents:"export * from './kit';export * from './palace';export * from './places'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const {Kit,palaceStage,props,court,snow,stone}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const k=new Kit(new MeshBasicMaterial({side:DoubleSide}))
palaceStage(k)
k.group.updateMatrixWorld()
const eye=new PerspectiveCamera(58,1,.05,100),ray=new Raycaster()
const profiles=[]
for(const o of props.snow.filter(o=>o.kind==='rock')){
  const {x,z,r}=o
  const m=k.group.children.find(m=>{
    const box=m.geometry.boundingBox
    return box.containsPoint(new Vector3(x,court+.91,z))&&box.max.y<=court+1.31&&box.max.x-box.min.x<2
  })
  assert(m)
  const g=m.geometry,ink=g.attributes.ink,p=g.attributes.position
  const kind=hit=>ink.array[4*hit.face.a+3]
  let radius=0
  for(let i=0;i<p.count;i++)radius=Math.max(radius,Math.hypot(p.getX(i)-x,p.getZ(i)-z))
  let count=0,supported=0,coated=0,worst=0,min=2,max=0
  for(const distance of [36,16,3]){
    eye.position.set(x,court+1.56,z+distance);eye.lookAt(x,court+.51,z);eye.updateMatrixWorld()
    k.focus(eye,1);assert(m.visible)
    for(let i=0;i<36;i++){
      const angle=(i+.3)*Math.PI/18
      for(const d of [.021,.153,.266,.338,.406,.451]){
        ray.set(new Vector3(x+d*Math.sin(angle),court+2,z+d*Math.cos(angle)),new Vector3(0,-1,0))
        const hits=ray.intersectObject(m,false)
        ++count
        const under=hits.find(h=>kind(h)===stone)
        if(under)supported++
        if(!hits.length)continue
        if(d===.338){
          min=Math.min(min,hits[0].point.y)
          max=Math.max(max,hits[0].point.y)
        }
        if(kind(hits[0])===snow){
          coated++
          worst=Math.max(worst,under?under.distance-hits[0].distance:1000)
        }
      }
    }
  }
  const height=g.boundingBox.max.y-court,root=g.boundingBox.min.y-court
  profiles.push({x,r,radius,root,height,count,supported,coated,worst,relief:max-min})
}
console.log('Garden rocks',JSON.stringify(profiles))
assert.equal(profiles.length,2)
for(const {radius,r,root,height,count,supported,coated,worst,relief} of profiles){
  assert(radius<=r&&radius<=.7)
  assert(root<=0&&height<=1.28)
  assert.equal(supported,count)
  assert(coated>.68*count)
  assert(worst<.119)
  assert(relief>.118)
}
assert.notEqual(profiles[0].relief,profiles[1].relief)
