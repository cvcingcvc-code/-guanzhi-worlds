import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../src/',import.meta.url))
const bundle=await build({stdin:{contents:"export * from './sight';export * from './places';export * from './navigation'",resolveDir:root},bundle:true,format:'esm',write:false})
const {unobstructed,groundTarget,walkable,cameraClear,allPins,nearPin,findPin,floor,Walker}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
for(const pin of allPins){
  const {land,pos:p}=pin
  assert(walkable(land,p.x,p.z))
  const y=floor(land,p.x,p.z)
  assert(cameraClear(land,p.x,y+1.59,p.z),pin.id)
  assert(unobstructed(land,{...p,y:y+1.59},pin.marker,y+pin.height),pin.id+' line of sight on foot')
}
for(const x of [-12.9,-12,-11.14])for(const z of [1,1.125,5.7])assert(!walkable('river',x,z),'bench')
for(const s of [-1,1]){
  assert(!walkable('snow',16.387*s,1.42),'wall')
  assert(!cameraClear('snow',s*16.4,2,3.41),'colonnade')
}
const tea=findPin('tea')
assert(!nearPin('river',{x:-9.4,z:.58}),'no reading through partition')
assert(!unobstructed('river',{x:-7.3,y:3.11,z:14.9},tea.marker,2.42),'tea behind wall')
assert(unobstructed('river',{x:-6.7,y:2.95,z:3.31},tea.marker,2.42),'open door')
assert(!unobstructed('river',{x:.3,y:1,z:-.05},{x:0,z:-10},5),'bridge deck')
assert(unobstructed('river',{x:0,y:1.45,z:-.1},{x:0,z:-10},1.4),'clear arch')
assert(!unobstructed('snow',{x:7,y:1.71,z:-6.4},{x:6,z:-15},2.24),'podium')
assert(!cameraClear('river',-9.16,3.239,1.19),'eave lantern')
assert(cameraClear('river',-9.16,2.17,1.19),'beneath lantern')
assert.equal(groundTarget('river',{x:-8,y:2.6,z:8},{x:1,y:-.15,z:0},walkable),undefined,'water stops ray')
assert.equal(groundTarget('river',{x:-7,y:2.2,z:9.8},{x:-.65,y:-.182,z:-.75},walkable),undefined,'closed shop')
assert(groundTarget('river',{x:-7,y:2.2,z:9.8},{x:0,y:-.5,z:-.866},walkable)?.x===-7)
let arrived=0
for(const first of allPins){
  for(const dest of allPins){
    if(first.land!==dest.land||first===dest)continue
    const w=new Walker(first.land)
    Object.assign(w,first.pos)
    assert(w.go(dest.pos,dest))
    for(let n=0;n<900&&w.route.length;n++){
      w.update(.044,0,0)
      assert(cameraClear(w.land,w.x,w.y+1.596,w.z),[dest.id,w.x,w.z].join(','))
    }
    assert.equal(w.arrived?.id,dest.id)
    arrived++
  }
}
console.log('OK 10 views, arches, benches, walls, lanterns, taps and',arrived,'first-person paths')
for(const [land,x,z] of [['river',-11.875,1.1],['snow',16.4,3.1]]){
  const w=new Walker(land,{x,z,pitch:.5,face:.1,yaw:.4,eyes:false})
  assert(walkable(land,w.x,w.z)&&Math.hypot(w.x-x,w.z-z)<1.3)
}
console.log('OK two pre-existing poses next to a new boundary')
