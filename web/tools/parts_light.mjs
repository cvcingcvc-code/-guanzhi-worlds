/** Cache the original three soft boxes, including all roughness levels, with Three's own PMREM generator. */
import {launch,local,diagnostics} from '../tests/serve.mjs'
import {build} from 'esbuild'
import {gzipSync,gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const out=resolve(process.argv[2])
await mkdir(out,{recursive:true})
const code=(await build({stdin:{contents:"export {WebGLRenderer,PMREMGenerator,DataUtils} from 'three';export {studio} from './studio.js'",resolveDir:resolve('web/parts')},bundle:true,write:false,format:'esm'})).outputFiles[0].contents
const server=await local({files:new Map([['/light.html','<!doctype html><link rel="icon" href="data:,"><canvas></canvas>'],['/bake.js',code]])})
const browser=await launch()
try{
 const page=await browser.newPage()
 const errors=diagnostics(page)
 await page.goto(server.origin+'/light.html')
 const cache=await page.evaluate(async()=>{
   const {WebGLRenderer,PMREMGenerator,DataUtils,studio}=await import('./bake.js')
   const render=new WebGLRenderer({canvas:document.querySelector('canvas')})
   const gl=render.getContext(),light=studio()
   const maker=new PMREMGenerator(render)
   const map=maker.fromEquirectangular(light)
   const levels=map.texture.mipmaps.map(m=>m.width)
   const ratio=4
   const data=[]
   let lo=Infinity,hi=-Infinity,peakError=0
   for(const f of [1,0,2,3,4,5]){
     for(const [lod,side] of levels.entries()){
       render.setRenderTarget(map,f,lod)
       const rgba=new Float32Array(side*side*4)
       gl.readPixels(0,0,side,side,gl.RGBA,gl.FLOAT,rgba)
       if(gl.getError()!==gl.NO_ERROR)throw Error('Cannot read floating-point pixels')
       // A file-backed cube in three.js gets a reflected X axis. Pre-reflect all faces.
       for(let y=0;y<side;y+=ratio)for(let x=side-ratio;x>=0;x-=ratio)for(let i=0;i<4;i++){
         let pixel=0
         for(let dy=0;dy<ratio;dy++)for(let dx=0;dx<ratio;dx++)pixel+=rgba[((y+dy)*side+x+dx)*4+i]
         pixel/=ratio*ratio
         if(!Number.isFinite(pixel)||pixel<0||pixel>32)throw Error('Invalid intensity')
         lo=Math.min(lo,pixel);hi=Math.max(hi,pixel)
         const value=DataUtils.toHalfFloat(pixel)
         data.push(value&255,value>>8)
         peakError=Math.max(peakError,Math.abs(DataUtils.fromHalfFloat(value)-pixel))
       }
     }
   }
   render.setRenderTarget(null)
   map.dispose();maker.dispose();light.dispose();render.dispose()
   return {levels,ratio,lo,hi,peakError,data}
 })
 const {data,...proof}=cache
 assert.deepEqual(errors,[])
 assert.deepEqual(proof.levels,[256,128,64,32,16,8])
 const raw=Buffer.from(data),packed=gzipSync(raw,{level:9})
 assert(raw.equals(gunzipSync(packed)))
 assert(proof.hi>4&&proof.lo<.1)
 Object.assign(proof,{bytes:packed.length,sha256:sha(packed),expanded:raw.length,expanded_digest:sha(raw),
   browser:browser.version(),source:sha(await readFile('web/parts/studio.js')),encoding:'gzip / little-endian RGBA16F'})
 await writeFile(join(out,'studio.bin'),packed)
 await writeFile(join(out,'studio.json'),JSON.stringify(proof,null,2)+'\n')
 console.log(JSON.stringify(proof))
}finally{await browser.close();server.close()}
