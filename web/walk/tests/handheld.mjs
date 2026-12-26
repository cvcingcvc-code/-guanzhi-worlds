// Capture the layout at the instant two fingers spread or the wheel moves.
// Read the visible controls, including temporary zoom feedback, before it fades.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/handheld')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const sizes=(process.env.SIZES||'1920x1080 1440x900 1280x800 768x1024 430x932 393x852 390x844 375x812 360x740 844x390 568x320 320x560 812x375 640x500').split(' ').map(s=>s.split('x').map(Number))
const samples=[],failures=[]
await mkdir(out,{recursive:true})
try{
  for(const touch of [false,true]){
    const cases=sizes.filter(([w])=>touch===(w<=900))
    if(!cases.length)continue
    const page=await browser.newPage({viewport:{width:cases[0][0],height:cases[0][1]},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
    const errors=diagnostics(page)
    const cdp=await page.context().newCDPSession(page)
    const points=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    await page.goto(server.origin+'/?scene=river')
    await page.waitForSelector('#game[data-view="3d"][data-near=boat]',{timeout:90000})
    await page.evaluate(()=>{
      const scale=document.getElementById('lens-scale')
      window.ticks=[]
      new MutationObserver(()=>{
        if(scale.hidden)return
        const issues=[]
        const box=scale.getBoundingClientRect()
        if(box.width<1||box.height<1||getComputedStyle(scale).visibility!=='visible')issues.push('missing feedback')
        if(box.top<0||box.bottom>innerHeight)issues.push('off screen')
        for(const el of document.querySelectorAll('#lead,#tips,#stick,.quick button,#head button,#toast,#route,#voyage,.beacon')){
          const css=getComputedStyle(el),b=el.getBoundingClientRect()
          if(!b.width||!b.height||css.visibility!=='visible'||Number(css.opacity)<.05)continue
          if(b.left<box.right&&b.right>box.left&&b.top<box.bottom&&b.bottom>box.top)issues.push(el.id||el.className)
        }
        const lead=document.getElementById('lead')
        if(!lead.hidden&&!lead.checkVisibility())issues.push('lost route')
        window.ticks.push({value:scale.textContent,y:Math.round(box.top),issues})
      }).observe(scale,{attributes:true,childList:true})
    })
    for(const [i,[width,height]] of cases.entries()){
      await page.setViewportSize({width,height})
      const notch=width===393?{top:59,bottom:34,left:0,right:0}:width===812?{top:0,bottom:21,left:44,right:44}:{top:0,bottom:0,left:0,right:0}
      await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:notch})
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>{window.ticks.length=0;done()}))))
      if(touch){
        // On a short phone a pin can legitimately occupy the usual start.
        // Start both fingers on the view, never on a button or joystick.
        const origin=await page.evaluate(()=>{
          const occupied=[...document.querySelectorAll('button,#stick')].map(el=>el.getBoundingClientRect()).filter(b=>b.width&&b.height)
          for(const y of [.54,.45,.61,.4,.65,.35,.7,.76,.31])for(const x of [.5,.46,.54,.42,.58,.36,.64]){
            const safe=[-.163,-.092,.092,.163].every(d=>!occupied.some(r=>r.left-14<(x+d)*innerWidth&&r.right+14>(x+d)*innerWidth&&r.top-14<y*innerHeight&&r.bottom+14>y*innerHeight))
            if(safe)return {x,y}
          }
        })
        assert.ok(origin,'no space for two fingers')
        const pair=dist=>[1,2].map(id=>({id,x:width*(origin.x+(id===1?-1:1)*dist),y:height*origin.y}))
        const near=pair(.092),far=pair(.163)
        const [a,b]=i%2?far:near
        await points('touchStart',a)
        await points('touchStart',a,b)
        await points('touchMove',...(i%2?near:far))
        await points('touchEnd')
      }else{
        await page.mouse.move(width*.5,height*.43)
        await page.mouse.wheel(0,i%2?230:-230)
      }
      await page.waitForFunction(()=>window.ticks.length>0,undefined,{timeout:8000})
      const row=await page.evaluate(()=>window.ticks.at(-1))
      samples.push({width,height,...row})
      if(row.issues.length)failures.push([width,height,...row.issues])
      if(!process.env.NOSHOTS)await page.screenshot({path:out+'/'+width+'x'+height+'.jpg',quality:91})
      assert(!await page.isVisible('#route'))
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Checked zoom feedback across',samples.length,'viewports',failures)
  assert.deepEqual(failures,[])
}finally{
  await writeFile(out+'/handheld.json',JSON.stringify(samples,null,2)+'\n')
  await browser.close();server.close()
}
