import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'
const out=resolve(process.env.OUT||'.artifacts/walk/landing')
await mkdir(out,{recursive:true})
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const port=process.env.PIER||'boat'
const sizes=(process.env.SIZES||'390x844 1280x800').split(' ')
try{
  for(const size of sizes){
    const [width,height]=size.split('x').map(Number)
    const touch=width<910
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'no-preference'})
    const tap=s=>touch?page.tap(s):page.click(s)
    const errors=diagnostics(page)
    page.setDefaultTimeout(75000)
    const wait=s=>page.waitForSelector(s)
    const shot=tag=>page.screenshot({path:out+'/'+port+'-'+tag+'-'+size+'.jpg',quality:94})
    await page.goto(server.origin+'/?scene=river'+(port==='boat'?'':'&stop='+port))
    await wait('#game[data-view="3d"][data-near='+port+']')
    await page.evaluate(()=>{
      window.sequence=[]
      const node=document.querySelector('#game')
      new MutationObserver(()=>window.sequence.push(node.dataset.passage||'off')).observe(node,{attributes:true,attributeFilter:['data-passage']})
    })
    const atSea='#game.sailing[data-boat='+port+']:not([data-passage])'
    const ashore='#game:not(.sailing):not([data-passage])[data-near='+port+']'
    const count=async()=>page.evaluate(()=>window.sequence)
    if(port==='boat'){
      // Same input tick as the route request, before leaving the bank.
      await page.evaluate(()=>{document.querySelector('#board').click();document.querySelector('#route').click()})
      await wait(ashore)
      assert.deepEqual(await count(),[])
    }
    await shot('bank')
    await tap('#board')
    await wait('#game[data-passage=boarding]')
    await shot('walk')
    await wait(atSea)
    await shot('row')
    assert.deepEqual(await count(),['boarding','off'])
    await tap('#board')
    await wait('#game[data-passage=landing]')
    await shot('exit')
    await wait(ashore)
    assert.deepEqual(await count(),['boarding','off','landing','off'])
    await shot('back')
    const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')))
    const pose=(await saved()).saved.river
    assert(Math.abs(pose.x)>5.51&&Math.abs(pose.x)<5.7)
    await tap('#board')
    await wait('#game[data-passage=boarding]')
    await tap('#passage')
    await wait(atSea)
    await tap('#board')
    await wait('#game[data-passage=landing]')
    await page.emulateMedia({reducedMotion:'reduce'})
    await wait(ashore)
    const before=await count()
    await tap('#board');await wait(atSea)
    await tap('#board');await wait(ashore)
    assert.deepEqual(await count(),before,'reduce motion must skip both crossings')
    assert.deepEqual((await saved()).found,[])
    await page.reload()
    await wait(ashore)
    assert.deepEqual(errors,[])
    console.log(port,size,'board/land, skip, reduced motion, ashore reload, no award, OK',before.join(' '))
    await page.close()
  }
}finally{await browser.close();server.close()}
