// Does the generated scenery actually close both ends of the water?
// Cast from the river and down through the outer lanes at both LODs.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {PerspectiveCamera,DoubleSide,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import assert from 'node:assert/strict'
const base=fileURLToPath(new URL('../src/',import.meta.url))
const code=await build({stdin:{contents:"export * from './kit';export * from './river'",resolveDir:base},bundle:true,format:'esm',write:false})
const {Kit,riverStage}=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].contents).toString('base64'))
const world=new Kit(new MeshBasicMaterial({side:DoubleSide}))
riverStage(world);world.finish();world.group.updateMatrixWorld()
const surfaces=world.group.children.filter(m=>m.geometry.boundingBox.min.y<.68)
const ray=new Raycaster(new Vector3(),new Vector3())
const failures=[]
for(const side of [-1,1])for(const tier of ['near','far']){
  const bank=surfaces.filter(({geometry:g})=>side<0?g.boundingBox.min.z<-22:g.boundingBox.max.z>22)
  if(tier==='far'){
    // The normal gaze discards batches out of frame. Check each ray
    // against all static structural surfaces, even at a yaw threshold.
    const lens=new PerspectiveCamera(165,4,.05,200)
    lens.position.set(0,1.8,0)
    lens.rotation.y=side>0?Math.PI:0;lens.updateMatrixWorld()
    world.focus(lens,.001)
  }else for(const m of bank)m.geometry.setDrawRange(0,Infinity)
  let samples=0,open=0,worst=0,first
  function check(x,y,z,dy,dz,limit){
    ray.ray.origin.set(x,y,z);ray.ray.direction.set(0,dy,dz)
    ray.far=limit
    const firstHit=ray.intersectObjects(bank,false)[0]
    samples++
    if(!firstHit){
      open++
      first??={x,y,z}
    }else worst=Math.max(worst,firstHit.distance)
  }
  // Deliberately exclude the water mesh. Its half length is 36 m.
  for(let i=-65;i<=65;i++){
    for(const y of [.018,.191])check(i*.08,y,22.17*side,0,side,13.74)
  }
  for(let i=-64;i<=64;i++)for(const t of [28.71,29.82,31.43,33.78,35.96,36.02]){
    check(i*.151,1.023,side*t,-1,0,.704)
  }
  console.log('Waterline',side,tier,{samples,open,worst,first})
  if(open)failures.push({side,tier,open})
}
assert.deepEqual(failures,[])
