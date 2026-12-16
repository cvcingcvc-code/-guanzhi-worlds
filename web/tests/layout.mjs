/** Short visual review for the header, figure and annotation layout only. */
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {launch,local,diagnostics} from './serve.mjs'
const [out,...which]=process.argv.slice(2)
const directory=fileURLToPath(new URL('../study',import.meta.url))
const server=await local({directory})
const browser=await launch()
const clips={}
await mkdir(out,{recursive:true})
async function check(id,width,height){
  const touch=id!=='desk'
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  try{
    await page.goto(server.origin)
    await page.evaluate(async()=>{await document.fonts.ready;await document.querySelector('#land').decode()})
    const photo=async name=>page.screenshot({path:join(out,id+'-'+name+'.png')})
    const actions=await page.locator('.actions').boundingBox()
    assert.ok(actions.y+actions.height<=height)
    if(id==='wide'||id==='narrow'){
      await photo('snow')
      await page.locator('#other').tap()
      await page.locator('#land').evaluate(el=>el.decode())
      await photo('river')
    }
    const info={width,height,actions,sheets:[]}
    for(const [key,next] of [['skiff','river-surface'],['joinery','snow-surface']]){
      await page.locator('[data-study-image="'+key+'"]').click()
      for(const name of [key,next]){
        if(name===next)await page.locator('.sheet .action-link').click()
        await page.locator('.sheet img').evaluate(el=>el.decode())
        for(const d of ['.reader','.sheet','body']){
          const r=await page.locator(d).evaluate(e=>[e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight])
          assert.ok(r[1]<=r[0]+1,d+' horizontal overflow')
          if(d==='.reader'&&id==='narrow')assert.ok(r[3]<=r[2]+1,name+' link below the 640×360 sheet')
          info.sheets.push({name,d,r})
        }
        await photo(name)
      }
      await page.keyboard.press('Escape')
    }
    assert.deepEqual(errors,[])
    clips[id]=info
    console.log('OK',id,width,height)
  }catch(e){await page.screenshot({path:join(out,id+'-error.png')});throw e}
  finally{await page.close()}
}
try{
  for(const item of [['desk',1440,900],['pocket',390,844],['wide',844,390],['narrow',640,360]])
    if(!which.length||which.includes(item[0]))await check(...item)
  const files={}
  for(const f of ['index.html','folio.css','folio.js','catalogue.js'])files[f]=createHash('sha256').update(await readFile(join(directory,f))).digest('hex')
  await writeFile(join(out,'layout.json'),JSON.stringify({browser:browser.version(),files,clips},null,2)+'\n')
}finally{await browser.close();server.close()}
