// Measure the sheet as soon as it enters the browser top layer. A late screenshot
// alone cannot catch a sheet that opens completely transparent on a busy GPU.
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/readiness')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
await mkdir(out,{recursive:true})
const report=[]
const flat=process.env.PLAY==='map'
try{
  for(const size of (process.env.SIZES||'390x844 1440x900').split(' ')){
    const [width,height]=size.split('x').map(Number),touch=width<=876
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'no-preference'})
    page.setDefaultTimeout(70000)
    const errors=diagnostics(page),tap=s=>touch?page.tap(s):page.click(s)
    await page.goto(server.origin+'/?scene=river'+(flat?'&mode=map':''))
    await page.waitForSelector('#game[data-view='+(flat?'map':'"3d"')+'][data-near=boat]')
    if(!flat){
      const collisions=await page.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect()
        const tip=rect('#tips')
        return ['#lead','.quick','#stick'].filter(s=>{
          const a=rect(s)
          return tip.width&&tip.height&&a.width&&a.height&&tip.bottom>a.top&&tip.top<a.bottom&&tip.left<a.right&&tip.right>a.left
        })
      })
      assert.deepEqual(collisions,[])
      await page.screenshot({path:out+'/'+size+'-guide.jpg',quality:94})
    }
    await page.evaluate(()=>{
      const sheet=document.getElementById('sheet')
      window.first=[]
      let stamp=0
      const clicked=e=>{stamp=e.timeStamp}
      window.addEventListener('click',clicked,true)
      new MutationObserver(()=>{
        if(!sheet.open)return
        const style=getComputedStyle(sheet)
        window.first.push({name:sheet.className,opacity:Number(style.opacity),
          dy:style.transform==='none'?0:new DOMMatrix(style.transform).m42,
          ms:Math.round(performance.now()-stamp),motion:style.animationName,focused:sheet.contains(document.activeElement),
          heading:!!sheet.querySelector('#heading')?.textContent})
      }).observe(sheet,{attributes:true,attributeFilter:['open']})
    })
    for(const [turn,btn] of ['#act','#book','#head [data-do=atlas]','.world-select','#head [data-do=options]'].entries()){
      if(turn===4)await page.emulateMedia({reducedMotion:'reduce'})
      await tap(btn)
      await page.waitForSelector('#sheet[open]')
      if(turn===0||turn===2)await page.screenshot({path:out+'/'+size+'-'+turn+'.jpg',quality:93})
      await tap('#sheet .close')
      await page.waitForSelector('#sheet:not([open])',{state:'attached'})
    }
    const first=await page.evaluate(()=>window.first)
    console.log(size,first.map(x=>[x.name,x.opacity,x.dy,x.ms,x.focused,x.heading]))
    report.push({size,first})
    assert.deepEqual(errors,[])
    await page.close()
  }
  for(const {size,first} of report){
    assert.equal(first.length,5)
    for(const row of first){
      assert(row.opacity>=.92&&Math.abs(row.dy)<=6&&row.focused&&row.heading,size+JSON.stringify(row))
    }
    assert.equal(first.at(-1).motion,'none')
  }
}finally{
  await writeFile(out+'/first.json',JSON.stringify(report,null,2)+'\n')
  await browser.close();server.close()
}
