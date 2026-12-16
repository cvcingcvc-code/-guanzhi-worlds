/** Inspect the inverse-depth buffer of the limited CPU rail in the built component. */
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {local,launch,fixture,diagnostics,base,open} from './serve.mjs'

const [out,shot='lantern',quality='light',w='704',geometry]=process.argv.slice(2)
const width=Number(w)
assert(out && width>=320 && width%16===0)
const hash=async path=>createHash('sha256').update(await readFile(path)).digest('hex')
const http=await local({files:fixture()}),browser=await launch()
try{
  const page=await browser.newPage({viewport:{width,height:width*9/16+178}})
  const errors=diagnostics(page)
  await page.addInitScript(()=>{
    const original=WebAssembly.instantiate
    WebAssembly.instantiate=async(...args)=>{
      const module=await original.apply(WebAssembly,args),a=module.exports
      if(!a?.weather || !a?.draw || !a?.shade || !a?.clear)return module
      let near,last
      window.readLayer=()=>{
        const [w,h,focal,z,,rgba,,basis]=last,heap=a.memory.buffer
        const canvas=document.createElement('canvas')
        canvas.width=w; canvas.height=h
        const image=new Uint8ClampedArray(heap,rgba,w*h*4)
        canvas.getContext('2d').putImageData(new ImageData(image,w,h),0,0)
        const bytes=new Uint8Array(heap,z,w*h*4)
        let chars=''
        for(let k=0;k<bytes.length;k+=8192)chars+=String.fromCharCode(...bytes.subarray(k,k+8192))
        return {w,h,near,focal,basis:[...new Float32Array(heap,basis,12)],
          depth:btoa(chars),rgb:canvas.toDataURL().split(',')[1]}
      }
      return {exports:{...a,
        draw:(...params)=>{near=params[9];return a.draw(...params)},
        shade:(...params)=>{last=params;return a.shade(...params)}}}
    }
  })
  const models=[]
  await page.route(/\.glb$/,async route=>{
    const id=new URL(route.request().url()).pathname.split('/').pop()
    const data=geometry?await readFile(geometry):(await (await route.fetch()).body())
    models.push({id,sha256:createHash('sha256').update(data).digest('hex'),bytes:data.length})
    await route.fulfill({body:data,contentType:'model/gltf-binary',headers:{'Access-Control-Allow-Origin':'*'}})
  })
  const info=await open(page,http.origin,{engine:'cpu',quality,shot,auto:false,paused:true,weather:0})
  assert.ok(info.ok,JSON.stringify(info.errors))
  await mkdir(out,{recursive:true})
  const rows=[]
  for(const [id,x,y,z] of [['mid',0,0,0],['left',-1,.62,.45],['right',1,-.81,-.86]]){
    const {rgb,depth,...cam}=await page.evaluate(p=>{player.setPose(p);return readLayer()},{x,y,z})
    const png=join(out,id+'.png'),raw=join(out,id+'.f32')
    await writeFile(png,Buffer.from(rgb,'base64'))
    await writeFile(raw,Buffer.from(depth,'base64'))
    rows.push({id,x,y,z,...cam,image:await hash(png),depth:await hash(raw)})
  }
  const disposed=await page.evaluate(()=>{player.destroy();return player.getState()})
  assert.equal(disposed.phase,'destroyed')
  assert.deepEqual(errors,[])
  assert.equal(models.length,1)
  const record={models,browser:browser.version(),date:new Date(),shot,quality,width,
    bundle:await hash(join(base,'index.js')),manifest:await hash(join(base,'manifest.json')),rows}
  await writeFile(join(out,'measure.json'),JSON.stringify(record,null,2)+'\n')
  console.log(shot,quality,rows.map(r=>r.id+' '+r.w+'x'+r.h))
}finally{http.close();await browser.close()}
