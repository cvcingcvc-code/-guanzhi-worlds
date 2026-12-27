// Test the complete surface at grazing angles, with off-axis lenses and
// both signs of roll. Rays are independently unprojected from the viewport.
import {Box3,Frustum,Matrix4,PerspectiveCamera,Vector3} from 'three'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const code=await build({entryPoints:[fileURLToPath(new URL('../src/reflected-banks.ts',import.meta.url))],format:'esm',bundle:true,write:false})
const {WaterFootprint,waterWidth}=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].contents).toString('base64'))
const frustum=new Frustum(),clip=new Matrix4(),camera=new PerspectiveCamera()
const bank=waterWidth/2
const bounds=new Box3(new Vector3(-bank-.01,-.018,-36.1),new Vector3(bank+.01,.018,36.1))
const lens=new WaterFootprint(),v=new Vector3()
let seed=5423
const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const rows=[]
for(const [width,height] of [[390,844],[1280,800],[568,320],[768,1024],[320,568],[1920,1080]]){
  const row={width,height,views:0,rays:0,hit:0,old:0,now:0,removed:0,edges:0}
  for(let i=0;i<2304;i++){
    const z=next()*43-21.5
    const x=i%4?(5.52+next()*8.1)*(i%2?1:-1):next()*9-4.5
    const y=.8+next()*6.15
    camera.aspect=width/height;camera.fov=38+next()*36;camera.near=.04;camera.far=158
    camera.zoom=.65+next()*1.65
    if(i%3===0)camera.setViewOffset(width,height,(next()-.5)*width*.53,(next()-.5)*height*.29,width*1.12,height*1.12)
    else camera.clearViewOffset()
    camera.position.set(x,y,z)
    if(i%5===0){
      const point=v.set((i%2?1:-1)*(bank-.0001),0,i%10===0?35.9999:-35.9999)
      camera.lookAt(point)
      camera.clearViewOffset()
      row.edges++
    }else camera.rotation.set(next()*1.92-1.08,next()*Math.PI*2,(next()-.5)*.85,'YXZ')
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const old=frustum.intersectsBox(bounds),draw=lens.enters(frustum,bounds)
    row.old+=+old;row.now+=+draw;row.removed+=+(old&&!draw);row.views++
    assert(!draw||old)
    let hits=0
    for(const s of [-.9999,-.7,-.28,0,.39,.77,.9999])for(const t of [-.9999,-.46,0,.61,.9999]){
      v.set(s,t,0).unproject(camera).sub(camera.position)
      row.rays++
      if(v.y>=0)continue
      v.multiplyScalar(-y/v.y).add(camera.position)
      if(Math.abs(v.x)>bank||Math.abs(v.z)>36)continue
      if(Math.abs(v.applyMatrix4(clip).z)>1)continue
      hits++
      assert(draw,'a water hit must always keep the reflection')
    }
    if(i%5===0)assert(hits>0,'aim at the very corner')
    if(hits)row.hit++
  }
  assert(row.hit&&row.removed)
  rows.push(row)
  console.log(width,height,row.views,row.hit,row.old,row.now,row.removed)
}
const out=resolve(process.env.OUT||'.artifacts/walk/water-footprint')
await mkdir(out,{recursive:true})
await writeFile(out+'/rays.json',JSON.stringify({rows},null,2)+'\n')
