// Re-render the same local exhibit after recreating the document. Run both
// alone and next to a live WebGL surface. Never write to a user's journal.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {local,launch,diagnostics} from '../../tests/serve.mjs'
const out=resolve(process.env.OUT||'.artifacts/walk/reprint')
const {outputFiles}=await build({stdin:{contents:`import {paintCard} from './card'
import {landmarks} from './places'
window.draw=async (land,flip)=>{
  const ids=landmarks[land].map(p=>p.id)
  const node=document.getElementById('result')
  await paintCard(land,{data:{found:flip?ids.reverse():ids}},node)
  const img=node.querySelector('img')
  await img.decode()
  return img.src
}`,resolveDir:process.env.SOURCE||fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,write:false,format:'esm'})
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)),
  files:new Map([['/harness.html','<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><div id="result"></div><script type="module" src="proof.js"></script>'],['/proof.js',outputFiles[0].contents]])})
const browser=await launch(),variants=new Map(),report=[]
try{
  await mkdir(out,{recursive:true})
  for(const touch of [true,false]){
    const page=await browser.newPage({isMobile:touch,hasTouch:touch,viewport:touch?{width:390,height:844}:{width:1280,height:800},deviceScaleFactor:touch?1.5:1})
    const errors=diagnostics(page)
    for(let n=0;n<Number(process.env.ROUNDS||5);n++){
      await page.goto(server.origin+'/harness.html')
      await page.waitForFunction(()=>typeof window.draw==='function')
      if(n%2)await page.evaluate(()=>{
        const surface=document.createElement('canvas')
        document.body.append(surface)
        const gl=surface.getContext('webgl2')
        if(!gl)throw Error('WebGL required')
        gl.clearColor(.1,.2,.3,1);gl.clear(gl.COLOR_BUFFER_BIT)
      })
      for(const land of n%2?['snow','river']:['river','snow']){
        for(const flip of [false,true]){
          const src=await page.evaluate(([land,flip])=>window.draw(land,flip),[land,flip])
          const bytes=Buffer.from(src.split(',')[1],'base64')
          const digest=createHash('sha256').update(bytes).digest('hex')
          const key=[land,touch?'mobile':'desk',flip?'reverse':'forward'].join('-')
          if(!variants.has(key))variants.set(key,new Set())
          const seen=variants.get(key)
          if(!seen.has(digest))await writeFile(out+'/'+key+'-'+seen.size+'.png',bytes)
          seen.add(digest)
          report.push({key,webgl:!!(n%2),round:n,digest,bytes:bytes.length})
        }
      }
      console.log(touch?'mobile':'desktop',n,[...variants.values()].map(s=>s.size).join(','))
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  await writeFile(out+'/reprint.json',JSON.stringify(report))
  for(const [key,seen] of variants){
    assert.equal(seen.size,1,key)
    if(key.endsWith('reverse')){
      const other=variants.get(key.replace('reverse','forward'))
      assert(!other.has([...seen][0]),key+' stamp order was ignored')
    }
  }
  console.log('OK identical copies per sequence, changed order yields a different image',report.length)
}finally{await browser.close();server.close()}
