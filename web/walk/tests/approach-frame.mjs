// Separate from approach.mjs. Read the first actual frame before browser
// compositing can discard it. Never time this blocking pixel capture.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/approach-frame')
await mkdir(out,{recursive:true})
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const touch=width<900,server=await local({directory}),browser=await launch()
const report={engine:browser.version(),width,height,frames:[]}
const variants={
  long:'?stop=tea',near:'?stop=boat&quality=smooth',still:'?scene=river',
  smooth:'?stop=tea&quality=smooth',fine:'?stop=tea&quality=fine',snow:'?stop=drum&quality=smooth',
  stop:'?stop=tea&quality=smooth',take:'?stop=tea&quality=smooth'
}
async function inspect(label){
  assert(Object.hasOwn(variants,label))
  const pick=new URL(variants[label],server.origin)
  const mode=pick.searchParams.get('quality')||'auto',target=pick.searchParams.get('stop')
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  page.setDefaultTimeout(90000)
  const row={label,mode,target,errors}
  report.frames.push(row)
  try{
    await page.addInitScript(()=>{
      const events=window.stopEvents=[]
      function point(type){
        const g=document.querySelector('#game')
        if(!g)return
        const b=document.querySelector('#route'),s=g.dataset
        const state=[type,Math.round(performance.now()),s.view,b.hidden?'':b.textContent,s.near,s.composed,s.dialog]
        const prev=events.at(-1)
        if(type!=='state'||!prev||state.slice(2).join('|')!==prev.slice(2).join('|'))events.push(state)
      }
      document.addEventListener('DOMContentLoaded',()=>{
        point('loaded')
        new MutationObserver(()=>point('state')).observe(document.querySelector('#game'),{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','data-near','data-view','data-composed','data-dialog']})
      })
      for(const type of ['pointerdown','pointerup','pointercancel','click','keydown','keyup']){
        document.addEventListener(type,e=>point(type+' '+(e.target.closest?.('button')?.id||e.target.id)),true)
      }

      const proto=WebGL2RenderingContext.prototype
      const save=()=>{const canvas=document.querySelector('#vista')
        if(canvas?.width&&canvas.height){
          ;(window.calls??=[]).push([canvas.width,canvas.height])
          if(!window.first)window.first=canvas.toDataURL()
        }
      }
      // Fine frames do not always submit a fence. Observe the end of the
      // actual first scene draw, independently of the adaptive path.
      let current
      for(const name of ['drawArrays','drawElements']){
        const fn=proto[name]
        proto[name]=function(...args){
          if(!current&&this.canvas.id==='vista'){
            current=true
            queueMicrotask(()=>{current=false;save()})
          }
          return fn.apply(this,args)
        }
      }
    })
    await page.goto(pick.href)
    await page.waitForSelector('#game[data-view="3d"]')
    const testStop=label==='stop'||label==='take'
    if(testStop){
      // Do not transfer the PNG over the debugging connection while
      // trying to interrupt the first few metres.
      const [x,y]=await page.locator('#route').evaluate(b=>{
        const r=b.getBoundingClientRect()
        const pt=[r.x+r.width/2,r.y+r.height/2]
        if(b.hidden||!b.contains(document.elementFromPoint(...pt)))throw Error('No live route')
        return pt
      })
      if(label==='stop'){
        if(touch)await page.touchscreen.tap(x,y)
        else await page.mouse.click(x,y)
      }else{
        await page.keyboard.down('s')
        try{await page.waitForTimeout(123)}finally{await page.keyboard.up('s')}
      }
      await page.waitForSelector('#route',{state:'hidden'})
      assert(!await page.locator('#game[data-near="tea"]').count())
      const issued=await page.evaluate(()=>window.stopEvents.filter(e=>e[0]==='pointerdown route'||e[0]==='keydown game'))
      assert.equal(issued.length,1)
      assert.match(issued[0][3],/临水茶寮/)
      assert(!await page.locator('#sheet[open]').count())
    }else if(target){
      await page.waitForSelector('#game[data-near="'+target+'"]')
      await page.waitForSelector('#route',{state:'hidden'})
    }
    const first=await page.evaluate(()=>window.first)
    assert(first?.startsWith('data:image/png;'))
    await writeFile(out+'/'+label+'-first.png',Buffer.from(first.split(',')[1],'base64'))
    const cap=mode==='smooth'?(height<800||width<850?590000:1030000):mode==='fine'?(height<800||width<850?1800000:3000000):height<800||width<850?1100000:2180000
    const ratio=Math.min(1,Math.sqrt(cap/(width*height)))
    const full=[Math.floor(width*ratio),Math.floor(height*ratio)]
    await page.waitForFunction(([w,h])=>{
      const c=document.querySelector('#vista')
      return c.width===w&&c.height===h
    },full)
    row.calls=await page.evaluate(()=>window.calls)
    row.first=row.calls[0]
    row.rest=await page.locator('#vista').evaluate(c=>[c.width,c.height])
    assert.deepEqual(row.rest,full)
    const expectFull=label==='still'||label==='near'||label==='fine'
    if(expectFull)assert.deepEqual(row.first,full)
    if(!expectFull&&mode==='smooth'&&!process.env.REFERENCE){
      assert(row.first[0]<full[0]&&row.first[1]<full[1])
    }
    if(mode==='fine')assert(row.calls.every(([w,h])=>w===full[0]&&h===full[1]))
    await page.screenshot({path:out+'/'+label+'-rest.jpg',quality:94})
    console.log(label,row.first,'->',row.rest)
    assert.deepEqual(errors,[])
  }catch(error){
    await page.screenshot({path:out+'/'+label+'-problem.jpg',quality:94})
    throw error
  }finally{
    row.events=await page.evaluate(()=>window.stopEvents).catch(()=>[])
    console.log(label,JSON.stringify(row.events).slice(-440))
    await page.close()
  }
}
try{
  for(const label of (process.env.CASES||'long near still smooth fine stop take').split(' '))await inspect(label)
  assert(!server.requests.some(r=>r.status>=400))
}finally{
  await writeFile(out+'/frames.json',JSON.stringify(report,null,2)+'\n')
  await browser.close();server.close()
}
