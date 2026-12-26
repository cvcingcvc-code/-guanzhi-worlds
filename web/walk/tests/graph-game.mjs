import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch(),report=[]
const out=resolve(process.env.OUT||'.artifacts/walk/graph-game')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
await mkdir(out,{recursive:true})
try{
  const touch=width<900,map=process.env.PLAY==='map'
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=diagnostics(page),tap=s=>touch?page.tap(s):page.click(s)
  const shot=name=>page.screenshot({path:out+'/'+name+'.jpg',quality:94})
  const nav=touch?'#quick':'#entry'
  const trials=process.env.ALL?['boat','tea','bell','canal','rice','law','drum','terrace','letter','catkin']:['letter','drum']
  for(const id of trials){
    await page.goto(server.origin+'/graph.html?entry='+(id==='letter'?'law':id))
    await page.waitForSelector('#graph button')
    if(id==='letter'){
      await tap('button[data-axis=person]')
      await shot('filter')
      await tap('.rows [data-item=letter]')
    }
    const title=await page.textContent('#graph h2')
    const source=await page.getAttribute('.refs a','href')
    await shot(id+'-before')
    const href=await page.getAttribute(nav+' .primary','href')
    assert.equal(href,'./?story='+id)
    if(map)await page.goto(server.origin+href.slice(1)+'&mode=map')
    else await tap(nav+' .primary')
    await page.waitForSelector('#game[data-view="'+(map?'map':'3d')+'"][data-near="'+id+'"]')
    await page.waitForSelector('#sheet .choices')
    assert.equal(await page.innerText('#heading'),title)
    await shot(id+'-story')
    await tap('[data-choice="0"]')
    await page.waitForSelector('#sheet blockquote')
    assert.equal(await page.getAttribute('#sheet details a','href'),source)
    await shot(id+'-after')
    report.push({id,title,width,height,map,source})
    console.log('OK',id,title,'walked to pin, same source',map?'map':'3d')
  }
  assert.deepEqual(errors,[])
  await writeFile(out+'/trips.json',JSON.stringify(report))
}finally{await browser.close();server.close()}
