// Two approaches to the same post. Read coordinates only through the game's map.
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/banks')
await mkdir(out,{recursive:true})
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))}),browser=await launch()
const results=[]
async function approach(touch){
  const width=touch?390:1000,height=touch?844:660
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'no-preference'})
  const errors=diagnostics(page),wait=s=>page.waitForSelector(s)
  const image=key=>page.screenshot({path:out+'/'+width+'-'+key+'.jpg',quality:95})
  page.setDefaultTimeout(30000)
  const state=()=>page.getAttribute('#vista','data-egret')
  try{
    await page.goto(server.origin+'/?scene=river')
    await wait('#game[data-view="3d"][data-near=boat]')
    await wait('#vista[data-egret=west]')
    const sample={width}
    const session=await page.context().newCDPSession(page)
    const push=async (amount,turn)=>{
      const r=await page.locator('#stick').boundingBox()
      const span=r.width*.286*amount
      const p={x:r.x+r.width/2+span*Math.sin(turn),y:r.y+r.height/2-span*Math.cos(turn),id:1}
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]})
    }
    const release=()=>session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    if(touch){
      await push(.343,.343)
      await page.waitForTimeout(1940)
      await release()
      await image('slow')
      assert.equal(await state(),'west')
      await page.tap('#head [data-do=atlas]')
      const pos=await page.locator('#sheet .walker').evaluate(n=>({x:parseFloat(n.style.left)/2-25,z:parseFloat(n.style.top)/2-25}))
      await image('chart')
      sample.distance=Math.hypot(pos.x+4.87,pos.z-10.965)
      console.log('After a slow approach',pos,sample.distance)
      assert(sample.distance<1.68)
      await page.tap('#sheet .close')
      await push(1,0)
    }else await page.keyboard.down('w')
    await wait('#vista[data-egret=air]')
    if(touch)await release()
    else await page.keyboard.up('w')
    await image('flight')
    if(touch)await wait('#vista[data-egret=east]')
    else{
      await page.emulateMedia({reducedMotion:'reduce'})
      await wait('#vista[data-egret=west],#vista[data-egret=east]')
      const atRest=await state()
      await page.waitForTimeout(550)
      assert.equal(await state(),atRest)
    }
    await image('rest')
    assert(!await page.isVisible('#sheet'))
    assert.equal(await page.textContent('#counter'),'0/5')
    assert.deepEqual(errors,[])
    sample.post=await state()
    results.push(sample)
    console.log('OK',width,sample.post,touch?'quiet then brisk':'walk then reduce motion')
  }finally{await page.close()}
}
try{
  await approach(true)
  await approach(false)
  assert.deepEqual([...server.missing],[])
}finally{
  await writeFile(out+'/banks.json',JSON.stringify(results,null,2))
  await browser.close();server.close()
}
