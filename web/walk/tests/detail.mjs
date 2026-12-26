import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {PerspectiveCamera,MeshBasicMaterial} from 'three'
const root=fileURLToPath(new URL('../src/',import.meta.url))
const bundle=await build({stdin:{contents:"export * from './kit'; export * from './river'; export * from './palace'",resolveDir:root},bundle:true,format:'esm',write:false})
const {Kit,riverStage,palaceStage}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const eye=new PerspectiveCamera(60,.66,.05,140)
const rig=new Kit(new MeshBasicMaterial())
rig.detail(2,()=>rig.slab(0,.1,0,1,1,0xff0000))
rig.box(0,0,0,.5,1,.5,0xffffff)
rig.detail(1,()=>rig.slab(0,.2,0,.5,.5,0x00ff00))
rig.finish()
const mesh=rig.group.children[0]
function at(z,scale=1,mirror=false){
  eye.position.set(0,0,z);eye.updateMatrixWorld()
  rig.focus(eye,scale,mirror)
  if(!mesh.visible)return 0
  assert.equal(mesh.geometry.index.array[0],4)
  return mesh.geometry.drawRange.count/3
}
assert.equal(at(4),16)
assert.equal(at(10.7),16)
assert.equal(at(12),14)
assert.equal(at(10.7),14)
assert.equal(at(27),12)
assert.equal(at(-4),0)
assert.equal(at(6),16)
assert.equal(at(6,1,true),14)
assert.equal(at(10.7),16)
assert.equal(at(31,2),14)
for(const [create,x,y,z] of [[riverStage,-7,3,13],[palaceStage,-1,3,12]]){
  const k=new Kit(new MeshBasicMaterial())
  create(k);k.finish()
  eye.position.set(x,y,z)
  eye.lookAt(0,1.62,-6);eye.updateMatrixWorld()
  function budget(scale){
    k.focus(eye,scale)
    return k.group.children.reduce((count,m)=>count+(m.visible?m.geometry.drawRange.count:0),0)/3
  }
  const near=budget(50),normal=budget(1),small=budget(.71),far=budget(.001)
  assert(near>=normal&&normal>=small&&small>=far)
  let all=0
  for(const m of k.group.children){
    const g=m.geometry
    for(const i of g.index.array)assert(i<g.attributes.position.count)
    all+=g.index.count
    assert(g.boundingSphere.radius>0&&Number.isFinite(g.boundingSphere.radius))
  }
  assert(near<all/3&&far<near)
  console.log('OK structural draw order, bounds and visible triangles', {all:all/3,near,normal,small,far})
}
const limbs=new Kit(new MeshBasicMaterial())
const o=eye.position.set(0,0,0)
limbs.at(0,0,-3,Math.PI/4,()=>limbs.limb([-2,0,0],[2,0,0],.17,0,5,.127))
const boom=limbs.safeReach(o,0,0,-1,6)
assert(boom>1.9&&boom<2.4)
assert.equal(limbs.safeReach(o,0,0,1,6),6)
assert.equal(limbs.safeReach(o,0,0,-1,1.5),1.5)
console.log('OK camera arm stops before a slanting branch',boom)
