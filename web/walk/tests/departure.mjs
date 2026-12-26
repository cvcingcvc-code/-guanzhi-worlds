import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
const out=resolve(process.env.OUT||'.artifacts/walk/departure')
await mkdir(out,{recursive:true})
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const server=await local({directory}),browser=await launch()
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const touch=width<=900,quiet=!!process.env.QUIET
const steps=[]
try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:quiet?'reduce':'no-preference'})
  const errors=diagnostics(page),tap=s=>touch?page.tap(s):page.click(s),wait=s=>page.locator(s).first().waitFor()
  page.setDefaultTimeout(72000)
  const shot=async key=>{
    const d=await page.evaluate(()=>{
      const e=document.getElementById('game')
      return {time:Math.round(performance.now()),boat:e.dataset.boat,near:e.dataset.near,scene:e.dataset.scene,view:e.dataset.view,flight:document.querySelector('#vista').dataset.egret}
    })
    steps.push({key,...d})
    assert.equal(d.view,'3d')
    console.log(key,d.time,d.boat,d.flight)
    await page.screenshot({path:out+'/'+key+'.jpg',quality:95})
  }
  try{
    await page.goto(server.origin+'/?scene=river')
    await wait('#game[data-near=boat][data-view="3d"]')
    await shot('open')
    await tap('#board')
    await wait('.sailing[data-boat=boat]')
    await shot('still')
    if(process.env.EYES)await tap('#footer [data-do=eyes]')
    await tap('#act')
    await wait('.sailing[data-boat=auto]')
    for(let i=0;i<18;i++){
      await shot('cross-'+String(i).padStart(2,'0'))
      if(steps.at(-1).boat==='bridge')break
    }
    await wait('.sailing[data-near=bell]')
    await shot('bridge')
    await tap('#act')
    await wait('#sheet[open] .listen')
    assert.match(await page.textContent('#heading'),/钟/)
    await shot('poem')
    if(!quiet&&!process.env.BASELINE){
      // The reader pauses the world. A flight can last longer than a
      // quick crossing. The player need not wait for it before listening.
      await tap('#sheet .close')
      await wait('#vista[data-egret=east]')
      await shot('landed')
    }
    assert.deepEqual(errors,[])
    assert.deepEqual([...server.missing],[])
    if(!process.env.BASELINE){
      assert.equal(steps[0].flight,'west')
      assert.equal(steps[1].flight,'west')
      if(quiet)assert(steps.every(s=>s.flight==='west'))
      else{
        assert(steps.some(s=>s.flight==='air'))
        assert.equal(steps.at(-1).flight,'east')
      }
    }
  }catch(error){await shot('failed');console.log(errors);throw error}
  finally{await writeFile(out+'/departure.json',JSON.stringify({width,height,quiet,steps,errors}))}
}finally{await browser.close();server.close()}
