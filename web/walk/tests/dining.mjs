import {launch,local} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,readFile,readdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const out=resolve(process.env.OUT||'.artifacts/walk/dining')
const directory=resolve(process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)))
const files=new Map()
for(const name of (await readdir(directory)).filter(k=>/^chunk-.*\.js$/.test(k)))files.set(name,await readFile(resolve(directory,name),'utf8'))
const route=word=>{
  const found=[...files].filter(([,code])=>code.includes(' as '+word))
  assert.equal(found.length,1)
  return '/'+found[0][0]
}
const part=route('supper'),table=route('setOut')
const server=await local({directory}),browser=await launch()
await mkdir(out,{recursive:true})
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const mobile=width<=900
const samples=[],faults=[],network=[]
try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'})
  page.setDefaultTimeout(57000)
  const tap=s=>mobile?page.tap(s):page.click(s)
  const wait=s=>page.waitForSelector(s)
  const shot=s=>page.screenshot({path:out+'/'+s+'.jpg',quality:92})
  page.on('pageerror',e=>faults.push(e.message))
  page.on('response',r=>{if(!r.ok())network.push([r.status(),new URL(r.url()).pathname])})
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext
    const run=window.run={live:{},contexts:0,lost:0,frames:0,draws:0,background:0}
    const handles=new WeakSet(),active=new WeakSet()
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      const gl=original.call(this,type,...args)
      if(type==='webgl2'&&gl&&this.id==='vista'&&!active.has(gl)){
        active.add(gl);run.contexts++
        this.addEventListener('webglcontextlost',()=>run.lost++)
      }
      return gl
    }
    addEventListener('visibilitychange',()=>{if(document.hidden)run.background++})
    const proto=WebGL2RenderingContext.prototype
    for(const type of ['Buffer','Texture','Shader','Program','Framebuffer','Renderbuffer','VertexArray','Query','Sampler','Sync']){
      const a=type==='Sync'?'fenceSync':'create'+type,b='delete'+type
      const create=proto[a],destroy=proto[b]
      if(!create||!destroy)continue
      run.live[type]=0
      proto[a]=function(...args){
        const obj=create.apply(this,args)
        if(active.has(this)&&obj){handles.add(obj);run.live[type]++}
        return obj
      }
      proto[b]=function(obj){
        if(handles.delete(obj))run.live[type]--
        return destroy.call(this,obj)
      }
    }
    for(const key of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
      const fn=proto[key]
      proto[key]=function(...args){
        if(active.has(this))run.draws++
        return fn.apply(this,args)
      }
    }
    let prev=0
    function count(){
      if(run.draws!==prev){run.frames++;prev=run.draws}
      requestAnimationFrame(count)
    }
    requestAnimationFrame(count)
  })
  for(const path of [table,part]){
    let attempts=0
    await page.route(server.origin+path,r=>{
      if(++attempts===1)return r.fulfill({status:503,body:'unavailable',contentType:'text/javascript'})
      return r.continue()
    })
  }
  const activity='[data-do=meal]'
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')||'null'))
  try{
    await page.goto(server.origin+'/?stop=rice')
    await wait('#game[data-view="3d"][data-near=rice]')
    await tap('#act')
    await tap('.tale-language');await wait('.tale[lang=en]')
    await tap(activity)
    await wait('.sheet-story .tale[lang=en] [role=status]')
    await shot('01-retry')
    assert.equal(await page.locator('blockquote').count(),0)
    await tap(activity)
    await wait('#supper[data-view=paper]')
    await tap('[data-shift="-1"]')
    await tap('button[data-rest]')
    await wait('#supper[data-rest=between]')
    await shot('02-paper')
    await tap('[data-return]')
    assert.equal(await page.locator('blockquote').count(),0)
    const before=await state()
    const sample=async label=>{
      const r=await page.evaluate(()=>window.run)
      samples.push({label,...r})
      console.log(label,r.frames,r.draws,JSON.stringify(r.live))
      assert.equal(r.contexts,1)
      assert.equal(r.lost,0)
      return r
    }
    await sample('story')
    for(let i=0;i<6;i++){
      await tap(activity)
      await wait('#supper[data-view=river][data-painted=apart]')
      const r=await sample('open'+i)
      await tap('[data-shift="-1"]')
      await wait('#supper[data-painted=between]')
      await tap('button[data-rest]')
      await wait('#supper[data-painted=set-between]')
      const a=await sample('set'+i)
      assert(a.draws>r.draws)
      if(i===0){
        await shot('03-both')
        await page.evaluate(()=>new Promise(resolve=>{let cycles=0;function next(){if(++cycles>=8)resolve();else requestAnimationFrame(next)}next()}))
        assert.equal(await page.evaluate(()=>window.run.draws),a.draws)
      }
      await tap('[data-return]')
      await wait('.tale[lang=en] [data-choice="0"]')
      const left=await sample('close'+i)
      assert(left.live.Buffer<a.live.Buffer)
      assert.deepEqual((await state()).found,before.found)
      if(i)assert.deepEqual(left.live,samples.find(r=>r.label==='close0').live)
    }
    await tap('#sheet .close')
    await wait('#act')
    await shot('04-exit')
    assert.deepEqual(faults,[])
    assert.deepEqual(network,[[503,part],[503,table]])
    console.log('OK optional chapters recover manually, 6 releases, no perpetual drawings or early stamp')
  }catch(e){console.log(faults,network);await shot('failed');throw e}
  finally{await writeFile(out+'/lifetime.json',JSON.stringify({samples,faults,network}))}
}finally{await browser.close();server.close()}
