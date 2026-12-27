// Use the actual atlas at different sizes without seeding any saves.
// Read positions after rotation, before tapping, while all actions
// must remain usable from the first page.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {local,launch,diagnostics} from '../../tests/serve.mjs'
const dir=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const out=resolve(process.env.OUT||'.artifacts/walk/atlas-fit')
const map=process.env.PLAY==='map'
const browser=await launch(),server=await local({directory:dir})
const rows=[],faults=[],js=[]
const views=(process.env.SIZES||'390x844 360x740 375x812 390x844x47x34 393x852x59x34 430x932x59x34 412x786 400x740 390x854 768x1024 1280x800 1440x900 1920x1080 844x390 844x390x0x21x47 568x320 360x740').split(' ')
await mkdir(out,{recursive:true})
const visit=async scene=>{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:+(process.env.DPR||1)})
  const cdp=await page.context().newCDPSession(page),errors=diagnostics(page)
  try{
    page.setDefaultTimeout(74000)
    await page.goto(server.origin+'/?scene='+scene+(map?'&mode=map':''))
    await page.waitForSelector('#game[data-view="'+(map?'map':'3d')+'"]')
    await page.tap('#head [data-do=atlas]')
    await page.waitForSelector('.sheet-atlas .map-row')
    for(const key of views){
      const [width,height,top=0,bottom=0,side=0]=key.split('x').map(Number)
      await page.setViewportSize({width,height})
      await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top,bottom,left:side,right:side}})
      const row=await page.evaluate(async({top,bottom,side})=>{
        await document.fonts.ready
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
        const sheet=document.querySelector('.sheet-atlas')
        const action=[],bad=[]
        for(const node of sheet.querySelectorAll('button:not([disabled])')){
          const r=node.getBoundingClientRect(),id=node.dataset.do||node.dataset.go||node.className
          if(!r.width||!r.height){bad.push(id+' hidden');continue}
          const x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2)
          const hit=node.contains(document.elementFromPoint(x,y))
          const name=(node.matches('.atlas-pin')?'pin-':node.matches('.map-row')?'row-':'')+id
          if(!hit)bad.push(name+' blocked')
          if(r.left<side-1||r.right>innerWidth-side+1||r.y<top-1||r.bottom>innerHeight-bottom+1)bad.push(name+' edges')
          if(r.width<43.95||r.height<43.95)bad.push(name+' size')
          const area=[r.left,r.top,r.right,r.bottom].map(Math.round)
          for(const b of action){
            const a=b.area
            const w=Math.min(a[2],area[2])-Math.max(a[0],area[0])
            const h=Math.min(a[3],area[3])-Math.max(a[1],area[1])
            if(w>1&&h>1)bad.push(name+' overlap '+b.name)
          }
          action.push({name,x,y,area})
        }
        const extra=sheet.scrollHeight-sheet.clientHeight,over=sheet.scrollWidth-sheet.clientWidth
        const chart=sheet.querySelector('.atlas').getBoundingClientRect().width
        return {extra,over,chart,action,bad}
      },{top,bottom,side})
      const data={scene,key,...row}
      rows.push(data)
      const names=row.action.map(x=>x.name)
      if(row.bad.length||row.extra>1||row.over>1||names.filter(k=>k.startsWith('pin-')).length!==5||
          names.filter(k=>k.startsWith('row-')).length!==5||!['greet','themes','worlds','close'].every(s=>names.includes(s)))faults.push(data)
      console.log(scene,key,row.extra,Math.round(row.chart),row.bad.join(','))
      if(!process.env.NOSHOTS)await page.screenshot({path:out+'/'+scene+'-'+key+'.jpg',quality:93})
    }
    const point=rows.at(-1).action.find(k=>k.name==='greet')
    if(point&&!rows.at(-1).bad.length){
      await page.touchscreen.tap(point.x,point.y)
      await page.waitForSelector('.sheet-chat[open], #route:not([hidden])')
    }
  }finally{js.push(...errors);await page.close()}
}
try{
  for(const scene of (process.env.SCENE||'river snow').split(' '))await visit(scene)
  assert.deepEqual(js,[])
  assert.deepEqual(faults.map(r=>[r.scene,r.key,r.bad]),[])
}finally{
  await writeFile(out+'/fit.json',JSON.stringify({map,rows,js,failed:faults.map(r=>[r.scene,r.key,r.bad])})+'\n')
  await browser.close();server.close()
}
