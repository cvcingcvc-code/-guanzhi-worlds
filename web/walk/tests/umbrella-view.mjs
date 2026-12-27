// Saved views at the bend from which the passing canopy covered the player.
// Reopen the journal and turn back with the ordinary game controls.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/umbrella-view')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
await mkdir(out,{recursive:true})
const rows=[]
try{
  for(const size of (process.env.SIZES||'390x844 1280x800 768x1024').split(' ')){
    const [width,height]=size.split('x').map(Number)
    const touch=width<900
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
    const errors=diagnostics(page)
    page.setDefaultTimeout(60000)
    const tap=s=>touch?page.tap(s):page.click(s)
    const yaw=width/height<.83?3.2325:3.0675
    await page.addInitScript(heading=>{
      const river={x:-6.86,z:12.9,yaw:heading,pitch:.139,face:.444,eyes:false}
      localStorage.setItem('guanzhi.walk.v1',JSON.stringify({land:'river',found:['boat'],studied:[],pier:'boat',saved:{river}}))
    },yaw)
    await page.goto(server.origin+'/?scene=river')
    await page.waitForSelector('#game[data-view="3d"][data-near=boat]')
    await tap('#book');await tap('#sheet .close')
    await page.waitForSelector('#act:enabled')
    const pose=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')).saved.river)
    const at=await pose()
    assert(Math.abs(Math.cos(at.yaw)-Math.cos(yaw))<.001)
    const pic=await page.screenshot({path:out+'/turn-'+width+'.png'})
    const check=await page.evaluate(async bytes=>{
      const image=await createImageBitmap(new Blob([Uint8Array.from(atob(bytes),x=>x.charCodeAt(0))],{type:'image/png'}))
      const screen=document.createElement('canvas')
      const w=screen.width=image.width,h=screen.height=image.height
      const ctx=screen.getContext('2d')
      ctx.drawImage(image,0,0)
      const d=ctx.getImageData(w/2-h*.026,h*.5,h*.052,h*.102).data
      let jade=0,red=0
      for(let n=0;n<d.length;n+=4){
        const [r,g,b]=[d[n],d[n+1],d[n+2]]
        jade+=+(g>1.55*r&&b>1.35*r&&g>37)
        red+=+(r>1.63*g&&r>1.44*b)
      }
      return {jade:jade*4/d.length,red:red*4/d.length}
    },pic.toString('base64'))
    console.log(size,check)
    await page.keyboard.down('q')
    await page.waitForFunction(x=>Math.abs(Math.cos(JSON.parse(localStorage.getItem('guanzhi.walk.v1')).saved.river.yaw)-Math.cos(x))>.51,yaw)
    await page.keyboard.up('q')
    await tap('#act');await page.waitForSelector('.tale .choices')
    await tap('#sheet .close');await page.waitForSelector('#act')
    await page.screenshot({path:out+'/back-'+width+'.jpg',quality:94})
    rows.push({width,height,at,check,errors,after:await pose()})
    await page.close()
  }
  for(const row of rows){
    assert.deepEqual(row.errors,[])
    assert(row.check.red<.29,'the canopy covered the traveller at '+row.width)
    assert(row.check.jade>.08,'the jacket must still be visible at '+row.width)
  }
}finally{
  await writeFile(out+'/turns.json',JSON.stringify(rows,null,2)+'\n')
  await browser.close();server.close()
}
