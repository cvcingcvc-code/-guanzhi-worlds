import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {local,launch,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/card-storage')
const result=await build({stdin:{contents:`import {paintCard} from './card'
import {Progress,matchesPrint} from './progress'
import {cardArchive,clearCardArchive} from './album'
import {landmarks} from './places'
const p=new Progress()
window.keep={
  sync:()=>p.sync(),
  collect:(land,reverse=false)=>{
    const ids=landmarks[land].map(p=>p.id)
    for(const id of reverse?ids.reverse():ids)p.award(id)
  },
  reset:async()=>{p.clear();await clearCardArchive()},
  draw:async land=>{
    const holder=document.getElementById('holder')
    holder.replaceChildren()
    await paintCard(land,p,holder)
    const pic=holder.querySelector('img')
    if(!pic)return {message:holder.textContent}
    await pic.decode()
    const bytes=Uint8Array.from(atob(pic.src.split(',')[1]),s=>s.charCodeAt(0))
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
    return {digest,length:bytes.length,message:holder.textContent}
  },
  stale:()=>{
    const order=landmarks.snow.map(p=>p.id).join('/')
    return cardArchive('snow','old',()=>p.local&&matchesPrint('snow',p.data.epoch,order),'x')
  },
  check:op=>new Promise((ok,no)=>{
    const r=indexedDB.open('guanzhi.walk.photos.v1',1)
    r.onerror=()=>no()
    r.onsuccess=()=>{
      const d=r.result,t=d.transaction(['images','index'],'readwrite')
      const images=t.objectStore('images')
      if(op==='add')images.put('photo',27)
      const a=images.get('five/v1/snow')
      a.onsuccess=()=>{
        if(op==='break')images.put({...a.result,src:a.result.src.slice(0,74)},'five/v1/snow')
        if(op==='unsafe')images.put({...a.result,src:'https://example.invalid/fake.jpg'},'five/v1/snow')
      }
      const k=images.getAllKeys(),i=t.objectStore('index').count(),v=images.get(27)
      t.oncomplete=()=>{d.close();ok({keys:k.result,index:i.result,photo:v.result})}
      t.onabort=()=>no()
    }
  })
}`,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,write:false,format:'esm'})
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)),
  files:new Map([['/harness.html','<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="icon" href="data:,"><style>img{width:100%;max-width:420px}</style><div id="holder"></div><script type="module" src="./proof.js"></script>'],['/proof.js',result.outputFiles[0].contents]])})
const browser=await launch()
try{
  await mkdir(out,{recursive:true})
  const ctx=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844}})
  const a=await ctx.newPage(),b=await ctx.newPage()
  const errors=[diagnostics(a),diagnostics(b)]
  const external=[]
  const high=await ctx.newCDPSession(b)
  await high.send('Emulation.setDeviceMetricsOverride',{deviceScaleFactor:1.5,width:390,height:844,mobile:true})
  async function load(page){
    await page.goto(server.origin+'/harness.html')
    await page.waitForFunction(()=>!!window.keep)
  }
  const shot=(p,name)=>p.screenshot({path:out+'/'+name+'.jpg',quality:93})
  for(const page of [a,b])page.on('request',r=>{if(!r.url().startsWith(server.origin+'/'))external.push(r.url())})
  await load(a)
  await a.evaluate(()=>window.keep.collect('snow'))
  await load(b)
  const snow=page=>page.evaluate(()=>window.keep.draw('snow'))
  if(process.env.SLOW_CARD){
    // The browser really commits the PNG. Hold only the completion event
    // delivered to the app, as can happen behind an overloaded renderer.
    await a.evaluate(()=>{
      const descriptor=Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'oncomplete')
      const emit=descriptor.set
      let intercepted=false
      Object.defineProperty(IDBTransaction.prototype,'oncomplete',{
        ...descriptor,set(fn){
          if(intercepted||typeof fn!=='function'||this.mode!=='readwrite')return emit.call(this,fn)
          intercepted=true
          emit.call(this,event=>{window.completeProof=()=>fn.call(this,event)})
        }
      })
    })
  }
  const painting=snow(a)
  if(process.env.SLOW_CARD){
    await a.waitForFunction(()=>typeof window.completeProof==='function',undefined,{timeout:10000})
    await a.waitForTimeout(710)
    const notice=await a.locator('#holder').textContent()
    await shot(a,'pending')
    console.log('Unconfirmed message',notice)
    assert.equal(await a.locator('#holder img').count(),1)
    assert.match(notice,/正在确认/)
    assert.doesNotMatch(notice,/原图已存/)
    await a.evaluate(()=>window.completeProof())
  }
  const first=await painting
  assert.match(first.message,/已存本机/)
  assert.match(first.message,/。原图已存本机行记/)
  await shot(a,'original')
  const n=()=>server.requests.filter(r=>r.path==='/art/axis.webp').length
  const before=n()
  await load(b)
  const copy=await snow(b)
  assert.deepEqual(copy,first)
  assert.equal(n(),before,'the second tab must need no source image')
  await shot(b,'repeat')
  await a.evaluate(()=>window.keep.check('add'))
  for(const op of ['break','unsafe']){
    await b.evaluate(op=>window.keep.check(op),op)
    const restored=await snow(a)
    assert.equal(restored.digest,first.digest,op)
    assert.match(restored.message,/已存本机/)
    assert.match(restored.message,/。原图已存本机行记/)
  }
  await a.evaluate(()=>window.keep.collect('river'))
  assert((await a.evaluate(()=>window.keep.draw('river'))).digest)
  const stored=await a.evaluate(()=>window.keep.check())
  assert.deepEqual(stored,{keys:[27,'five/v1/river','five/v1/snow'],index:0,photo:'photo'})
  await a.evaluate(()=>window.keep.reset())
  assert.equal(await b.evaluate(()=>window.keep.stale()),undefined)
  assert.deepEqual(await a.evaluate(()=>window.keep.check()),{keys:[27],index:0,photo:'photo'})
  await a.evaluate(()=>window.keep.collect('snow',true))
  await load(b)
  const race=await Promise.all([snow(a),snow(b)])
  assert.notEqual(race[0].digest,first.digest)
  assert.deepEqual(race[0],race[1])
  await shot(a,'reverse')
  await a.addInitScript(()=>Object.defineProperty(window,'indexedDB',{get(){throw new Error('denied')}}))
  await load(a)
  const blocked=await snow(a)
  assert(blocked.digest)
  assert.match(blocked.message,/另存/)
  assert.doesNotMatch(blocked.message,/。原图已存本机行记|正在确认/)
  await shot(a,'blocked')
  assert.deepEqual(errors.flat(),[])
  assert.deepEqual(external,[])
  await writeFile(out+'/storage.json',JSON.stringify({first,copy,stored,race,blocked}))
  console.log('OK saved PNG across DPR, no repaint, corrupt and URL recovery, two slots, photo preserved, stale writer rejected, concurrent reverse order, denied fallback')
}finally{await browser.close();server.close()}
