import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
const out=resolve(process.env.OUT||'.artifacts/walk/observation')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const mode=process.env.PLAY||'3d'
const groups={river:['boat','tea','bell','canal','rice'],snow:['law','drum','terrace','letter','catkin']}
const all=Object.values(groups).flat(),samples=[]
await mkdir(out,{recursive:true})
try{
  const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
  const touch=width<900
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
  const errors=diagnostics(page),wait=s=>page.waitForSelector(s)
  const press=s=>touch?page.tap(s):page.click(s)
  const shot=tag=>page.screenshot({path:out+'/'+tag+'.jpg',quality:94})
  if(!process.env.FRESH){
    // Deliberately exercise a returning reader. The ten first-time readings are covered in journey.mjs.
    await page.addInitScript(([found,pier])=>localStorage.setItem('guanzhi.walk.v1',JSON.stringify({found,pier,saved:{}})),[all,process.env.PIER||'boat'])
  }
  await page.goto(server.origin+'/?scene=river'+(mode==='map'?'&mode=map':''))
  await wait('#game[data-view="'+mode+'"][data-near=boat]')
  const glyphs=new Set()
  for(const [land,ids] of Object.entries(groups)){
    if(land==='snow'){
      await press('.world-select');await press('[data-land=snow]')
      await wait('#game[data-view="'+mode+'"][data-near=law]')
    }
    if(mode==='3d'){
      for(const path of await page.locator('.beacon .target path').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('d')))){
        assert(path&&!path.includes('undefined'));glyphs.add(path)
      }
    }
    for(const id of ids){
      if(process.env.FRESH&&id!==ids[0])continue
      if(process.env.ONLY&&!process.env.ONLY.split(',').includes(id))continue
      const digests=[]
      if(process.env.FRESH){
        await press('#act');await press('[data-choice="0"]')
      }else{
        await press('#book')
        await press('[data-review='+id+']')
      }
      const old=await page.locator('#sheet blockquote').innerText()
      const source=await page.locator('#sheet details a').first().getAttribute('href')
      const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')))
      const before=await state()
      if(id==='boat'||id==='tea')await shot(id+'-note')
      await press('[data-object='+id+']')
      await wait('.object-page')
      for(let i=0;i<2;i++){
        if(i)await press('[data-angle="1"]')
        const whole=await page.locator('.object-page').innerText()
        assert.match(whole,/策展解读/);assert.match(whole,/虚构/)
        assert.equal(await page.locator('[data-angle][aria-pressed=true]').count(),1)
        assert.equal(await page.getAttribute('[data-angle="'+i+'"]','aria-pressed'),'true')
        if(mode==='3d'){
          await wait('.object-image:not([aria-busy]) canvas[data-pose="'+i+'"]')
          const canvas=page.locator('.object-image canvas')
          const data=await canvas.evaluate(c=>c.toDataURL('image/jpeg',.92))
          assert(data.length>3200,id+' empty image')
          const jpeg=Buffer.from(data.slice(data.indexOf(',')+1),'base64')
          const sig=createHash('sha256').update(jpeg).digest('hex')
          digests.push(sig)
          await writeFile(out+'/'+id+'-image-'+i+'.jpg',jpeg)
          samples.push({id,i,sig,bytes:jpeg.length})
        }else assert.match(await page.innerText('.paper-object'),/纸上观物/)
        assert.equal(await page.locator('#sheet').evaluate(d=>d.scrollWidth<=d.clientWidth+1),true)
        await shot(id+'-'+i)
      }
      if(mode==='3d')assert.notEqual(...digests)
      await press('.object-page summary')
      assert.equal(await page.locator('.object-page blockquote').innerText(),old)
      assert.equal(await page.locator('.object-page details a').first().getAttribute('href'),source)
      if(id==='tea')await page.keyboard.press('Escape')
      else await press('.object-page .primary')
      await wait('#sheet .tale')
      assert.equal(await page.locator('#sheet blockquote').innerText(),old)
      const after=await state()
      assert.deepEqual(before.saved,after.saved)
      assert.deepEqual(before.found,after.found)
      await press('#sheet .close')
      console.log('OK',id,width,mode,digests.length)
    }
  }
  if(mode==='3d')assert.equal(glyphs.size,10)
  assert.deepEqual(errors,[])
}finally{
  await writeFile(out+'/report.json',JSON.stringify(samples,null,2))
  await browser.close();server.close()
}
