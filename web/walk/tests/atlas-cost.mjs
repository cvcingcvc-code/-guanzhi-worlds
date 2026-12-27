// Compare two local, trusted builds in the same Chromium renderer.
// Time only parsing/replacing the SVG tree in a detached element.
// Capture renderer-thread CPU time independently of elapsed time.
// Use cartography.mjs for actual hit testing, route travel and screenshots.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'

const out=resolve(process.env.OUT||'.artifacts/walk/atlas-cost')
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const many=Number(process.env.COPIES||20)
const runs=Number(process.env.SAMPLES||12)
assert(many>=1&&many<=80&&Number.isInteger(many))
assert(runs>0&&runs<=64&&runs%2===0)
await mkdir(out,{recursive:true})
const origin=await local({directory})
const reference=await local({directory:process.env.BASEMAP||directory})
const browser=await launch()
const log={engine:browser.version(),reference:!!process.env.BASEMAP,runs,many,
  scope:'Detached SVG only. One renderer. No layout, paint, input, travel or scene updates.',items:[]}
const median=v=>{
  const n=v.slice().sort((a,b)=>a-b)
  return (n[n.length/2-1]+n[n.length/2])/2
}
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  const sheet='#sheet .atlas'
  const read=async (server,land)=>{
    await page.goto(server.origin+'/?mode=map&scene='+land)
    await page.locator('#game[data-view=map][data-scene='+land+']').waitFor()
    await page.tap('#head [data-do=atlas]')
    const panel=page.locator(sheet)
    await panel.waitFor()
    assert.equal(await panel.locator('button[data-go]').count(),5)
    return panel.locator(':scope > svg').evaluate(el=>el.outerHTML)
  }
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Performance.enable',{timeDomain:'threadTicks'})
  async function cpu(){
    const {metrics}=await cdp.send('Performance.getMetrics')
    const field=metrics.find(m=>m.name==='ThreadTime')
    assert(field&&field.value>0,'Renderer thread time not available')
    return field.value
  }
  for(const land of ['river','snow']){
    const old=await read(reference,land),now=await read(origin,land)
    // No user values, HTML or screenshots are saved in this report.
    const sources={prior:old,current:now}
    const meta=await page.evaluate(sources=>{
      const tileStats=html=>{
        const mount=document.createElement('div')
        mount.innerHTML=html
        const root=mount.firstElementChild
        const paths=[...root.querySelectorAll('path')]
        const work=color=>paths.filter(el=>el.getAttribute('stroke')===color)
          .map(el=>el.getAttribute('d').replace(/\s+/g,'')).join('')
        return {nodes:root.querySelectorAll('*').length,bytes:new TextEncoder().encode(html).length,
          signature:[work('#e6d7b6'),work('#c1d9c1'),root.querySelector('.chart-lines').outerHTML,
            root.querySelector('.map-boat')?.outerHTML,root.querySelector('.trail').outerHTML]}
      }
      window.batch=(key,n)=>{
        const box=document.createElement('div')
        const t=performance.now()
        for(let i=0;i<n;i++)box.innerHTML=sources[key]
        const elapsed=performance.now()-t
        return {elapsed,nodes:box.firstElementChild.querySelectorAll('*').length}
      }
      return {prior:tileStats(sources.prior),current:tileStats(sources.current)}
    },sources)
    const hash=v=>createHash('sha256').update(v).digest('hex')
    assert.deepEqual(meta.prior.signature,meta.current.signature)
    for(const key of Object.keys(sources)){
      meta[key].signature=hash(JSON.stringify(meta[key].signature))
      meta[key].source=hash(sources[key])
    }
    const samples=[]
    for(let i=-2;i<runs;i++){
      for(const key of (i%2?['current','prior']:['prior','current'])){
        await cdp.send('HeapProfiler.collectGarbage')
        const start=await cpu()
        const {elapsed,nodes}=await page.evaluate(([key,n])=>window.batch(key,n),[key,many])
        const thread=(await cpu()-start)*1000
        assert(thread>0&&nodes===meta[key].nodes)
        if(i>=0)samples.push({key,round:i,threadMs:thread/many,elapsedMs:elapsed/many})
      }
    }
    const result=Object.fromEntries(['prior','current'].map(k=>[k,median(samples.filter(s=>s.key===k).map(s=>s.threadMs))]))
    console.log(land,'nodes',meta.prior.nodes,meta.current.nodes,'median thread ms per tree',result)
    log.items.push({land,meta,result,samples})
  }
  assert.deepEqual(errors,[])
  for(const server of [origin,reference])assert(!server.requests.some(r=>r.status>=400))
}finally{
  await writeFile(out+'/parsing.json',JSON.stringify(log,null,2)+'\n')
  await browser.close();origin.close();reference.close()
}
