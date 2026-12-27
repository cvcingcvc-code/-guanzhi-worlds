// Vertical probes of the authored mesh, not the navigation approximation.
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {DoubleSide,MeshBasicMaterial,Raycaster,Vector3} from 'three'
const root=fileURLToPath(new URL('../src/',import.meta.url))
const bundle=await build({stdin:{contents:"export * from './kit';export * from './balustrade';export * from './masonry';export * from './places';export * from './gait';export * from './sight'",resolveDir:root},bundle:true,write:false,format:'esm'})
const {Kit,terraceSide,steps,stoneHeight,support,walkable,cameraClear}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const mat=new MeshBasicMaterial({side:DoubleSide})
const k=new Kit(mat),stairs=new Kit(mat)
for(const side of [-1,1])terraceSide(k,side)
k.finish();k.group.updateMatrixWorld()
for(const x of [-11.4,0,11.4])steps(stairs,x)
stairs.finish();stairs.group.updateMatrixWorld()
const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
function top(x,z,model=k){
  ray.ray.origin.set(x,6,z)
  return ray.intersectObjects(model.group.children,false)[0]?.point.y??0
}
let piers=0,treads=0,offsets=0
for(const side of [-1,1]){
  for(const x of [4.39,9.33,13.46]){
    for(let i=0;i<=4;i++){
      const z=-8.15-4.49*i/4,y=stoneHeight(z)
      const height=top(side*x+.003,z+.004)-y
      assert(height>1.094&&height<1.126,JSON.stringify({side,x,z,height}))
      assert(!walkable('snow',side*x,z))
      assert(!cameraClear('snow',side*x,y+.991,z),'camera inside a crown')
      piers++
    }
  }
  for(const x of [4.76,6.62,8.89,13.95,15,16.77])for(const z of [-8.84,-9.7,-10.78,-11.91]){
    const h=top(side*x,z)
    assert(h>2.02&&h<2.03,JSON.stringify({side,x,z,h}))
    assert(!cameraClear('snow',side*x,1.96,z))
    assert(!cameraClear('snow',side*x,2.66,-8.185),'camera inside a level rail')
    offsets++
  }
}
for(const [axis,span] of [[-11.4,1.57],[0,3.916],[11.4,1.57]]){
  for(let i=0;i<14;i++){
    const z=-8-(i+.5)*4.8/14
    for(const fraction of [-1,-.316,0,.316,1]){
      const x=axis+span*fraction
      assert(walkable('snow',x,z))
      assert.equal(top(x,z),0,'stone guard projects into a walkable tread')
      assert(cameraClear('snow',x,stoneHeight(z)+1.59,z))
      if(Math.abs(fraction)<=.316){
        const h=top(x,z,stairs)
        assert(Math.abs(h-support('snow',x,z))<.001,JSON.stringify({x,z,h}))
      }
      treads++
    }
  }
}
console.log('OK crowns above rail, level terrace samples, stair and camera samples',{piers,offsets,treads})
