// Exercise both decoders through the public player, including a damaged
// archive with a valid HTTP status. The compatibility path is simulated.
import assert from 'node:assert/strict'
import {readFile,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
const out=resolve(process.env.OUT||'.artifacts/walk/packed')
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const server=await local({directory})
await mkdir(out,{recursive:true})
const browser=await launch()
try{
  const files=[]
  for(const native of [true,false]){
    const chosen=native?'native':'fallback'
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
    page.setDefaultTimeout(65000)
    const errors=diagnostics(page)
    if(!native)await page.addInitScript(()=>Object.defineProperty(window,'DecompressionStream',{value:undefined}))
    const stage=land=>page.waitForSelector('#game[data-view="3d"][data-scene="'+land+'"]')
    const requests=new Set()
    page.on('request',r=>{if(r.url().endsWith('.js'))requests.add(new URL(r.url()).pathname)})
    await page.goto(server.origin+'/?scene=river')
    await stage('river')
    assert.equal(await page.evaluate(()=>typeof DecompressionStream==='function'),native)
    await page.waitForSelector('#game[data-near=boat]')
    await page.screenshot({path:out+'/'+chosen+'-river.jpg',quality:95})
    await page.tap('#act')
    await page.tap('[data-choice="1"]')
    assert.equal(await page.textContent('#counter'),'1/5')
    await page.tap('#sheet .close')
    const data=await readFile(resolve(directory,'art/bay.bin'))
    assert.equal(data.toString('ascii',0,4),'GWZ1')
    data[data.length-1]^=1
    await page.route('**/art/bay.bin',r=>r.fulfill({status:200,contentType:'application/octet-stream',body:data}),{times:1})
    await page.goto(server.origin+'/?scene=snow')
    await page.waitForSelector('#game[data-view="map"][data-near=law]')
    await page.screenshot({path:out+'/'+chosen+'-recovery.jpg',quality:91})
    await page.tap('#act')
    await page.tap('[data-choice="0"]')
    assert.equal(await page.textContent('#counter'),'1/5')
    await page.tap('#sheet .close')
    await page.tap('#head [data-do=options]')
    await page.tap('#sheet [data-do=three]')
    await stage('snow')
    assert.equal(await page.textContent('#counter'),'1/5')
    await page.screenshot({path:out+'/'+chosen+'-restored.jpg',quality:95})
    const list=await page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')).found)
    assert(list.includes('boat')&&list.includes('law'))
    assert.deepEqual(errors,[])
    files.push(requests)
    console.log('OK',chosen,'both views, invalid checksum, retry, both stamps')
    await page.close()
  }
  const extra=[...files[1]].filter(key=>!files[0].has(key))
  assert.equal(extra.length,1,'download the alternate decoder only when needed')
  const size=(await readFile(resolve(directory,'.'+extra[0]))).length
  assert(size<9100,'avoid shipping the entire compression library')
  console.log('OK optional decoder',size,'bytes')
}finally{await browser.close();server.close()}
