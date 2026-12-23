// Shoot through the assembled face at a regular grid. A lip or brow
// cannot be far in front of the skin, even when the camera turns sideways.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {MeshBasicMaterial,DoubleSide,Vector3,Raycaster} from 'three'
const result=await build({stdin:{contents:"export * from './countenance';export * from './kit'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const {visage,Kit,complexion}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const k=new Kit(new MeshBasicMaterial({side:DoubleSide}))
visage(k,0xd9a27a);k.finish()
const [head]=k.group.children,g=head.geometry,ink=g.attributes.ink,p=g.attributes.position
head.updateMatrixWorld()
const ray=new Raycaster()
const hitsAt=(x,y)=>{
  ray.set(new Vector3(x,y,-.35),new Vector3(0,0,1))
  return ray.intersectObject(head,false)
}
const marksPalette=new Set([0xe6c5a4,0x422726,0x341f1e,0xb56a49,0x453028,0x87432e,0x8d4535,0xc27359])
const data=hit=>{
  const i=4*hit.face.a,r=ink.array[i],b=ink.array[i+2],m=ink.array[i+3],green=ink.array[i+1]
  return {kind:m,stroke:m===complexion&&marksPalette.has((r<<16)|(green<<8)|b)}
}
let samples=0,visible=0,gap=0
for(const side of [-1,1])for(const [x1,x2,y1,y2] of [[15,85,1592,1632],[0,28,1518,1535]]){
  let marks=0
  for(let x=x1;x<=x2;x+=2)for(let y=y1;y<=y2;y+=1){
    const hits=hitsAt(side*x*.001,y*.001)
    const skin=hits.find(h=>data(h).kind===complexion&&!data(h).stroke)
    assert(skin,'missing cheek or chin at '+[x,y])
    samples++
    if(data(hits[0]).stroke){
      visible++;marks++
      gap=Math.max(gap,skin.distance-hits[0].distance)
    }
  }
  assert(marks>32,'visible stroke samples '+[x1,y1,marks])
}
const bridge=hitsAt(0,1.564)[0],cheek=hitsAt(.044,1.564)[0],contour=cheek.distance-bridge.distance
console.log('Face',samples,'rays, strokes',visible,'max clearance mm',gap*1000,'nose to cheek mm',contour*1000,'triangles',g.index.count/3)
assert(gap<.0045)
assert(contour>.016&&contour<.045)
assert(g.index.count/3<2500)
for(let i=0;i<p.count;i++)for(const v of [p,g.attributes.normal])assert(Number.isFinite(v.getX(i)+v.getY(i)+v.getZ(i)))
