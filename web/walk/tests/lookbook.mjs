// Real captures. No edits to app state or hidden camera controls.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
const out=resolve(process.env.OUT||'.artifacts/walk/lookbook')
const stage=process.env.POSE||'full'
const sizes=(process.env.SIZES||'1920x1080 1440x900 1280x800 768x1024 430x932 393x852 390x844 375x812 360x740 844x390')
  .split(' ').map(v=>v.split('x').map(Number))
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const results=[],failures=[]
await mkdir(out,{recursive:true})
try{
  for(const touch of [false,true]){
    const group=sizes.filter(([w])=>(w<=900)===touch)
    if(!group.length)continue
    const [w,h]=group[0],width=touch?390:w,height=touch?844:h
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:Number(process.env.DPR||1),reducedMotion:'reduce'})
    const errors=diagnostics(page)
    const wait=s=>page.waitForSelector(s)
    const tap=s=>touch?page.tap(s):page.click(s)
    const start=async (scene,stop='')=>{
      await page.goto(server.origin+'/?scene='+scene+(stop?'&stop='+stop:'')+(process.env.LIGHT?'&light='+process.env.LIGHT:'')+(process.env.MODE==='map'?'&mode=map':''))
      await wait('#game[data-scene='+scene+'][data-view="'+(process.env.MODE==='map'?'map':'3d')+'"]')
      if(process.env.LIGHT&&process.env.MODE!=='map')await wait('#vista[data-light='+process.env.LIGHT+']')
      if(stop){
        await wait('#game[data-near='+stop+']')
        await page.waitForSelector('#route',{state:'hidden'})
        await page.waitForTimeout(970)
      }
    }
    async function frame(tag){
      const beg=Date.now()
      for(const [width,height] of group){
        await page.setViewportSize({width,height})
        await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
        const name=tag+'-'+width+'x'+height
        const shot=await page.screenshot({path:out+'/'+name+'.jpg',quality:93})
        if(tag==='portrait'){
          // A deferred crop at the old aspect can show black bars for
          // the first frame after tablet rotation. Detect the bars in
          // the actual finder screenshot, inside its gold frame.
          const empty=await page.evaluate(async data=>{
            const img=new Image();img.src='data:image/jpeg;base64,'+data;await img.decode()
            const r=document.querySelector('.opening').getBoundingClientRect()
            const c=document.createElement('canvas');c.width=c.height=64
            const ctx=c.getContext('2d')
            const d=img.naturalWidth/innerWidth
            ctx.drawImage(img,r.x*d,r.y*d,r.width*d,r.height*d,0,0,64,64)
            const pixels=ctx.getImageData(0,0,64,64).data
            const dark=(x,y)=>{const j=4*(y*64+x);return pixels[j]+pixels[j+1]+pixels[j+2]<24}
            let most=0
            for(const i of [2,4,6,57,59,61]){
              let u=0,v=0
              for(let j=3;j<61;j++){u+=dark(i,j);v+=dark(j,i)}
              most=Math.max(most,u,v)
            }
            return most
          },shot.toString('base64'))
          console.log('finder',name,'near-black edge samples',empty,'/58')
          assert(empty<54,'unpainted portrait aperture '+name)
        }
        const metrics=await page.evaluate(()=>{
          const sheet=document.querySelector('dialog[open]'),root=sheet||document.documentElement
          const buttons=sheet?sheet.querySelectorAll('button:not(:disabled),a#keep,summary'):document.querySelectorAll('button:not(:disabled),a#keep')
          const hidden=[],clipped=[],missed=[]
          const sr=sheet?.getBoundingClientRect()
          for(const b of buttons){
            const r=b.getBoundingClientRect(),key=b.dataset.pin||b.id||b.title||b.textContent.trim().slice(0,14)||b.getAttribute('aria-label')
            if(!r.width||!r.height||getComputedStyle(b).visibility==='hidden')continue
            if(r.x<-.7||r.right>innerWidth+.7)clipped.push(key)
            if(r.top<-.7||r.bottom>innerHeight+.7||sr&&(r.bottom>sr.bottom+1||r.top<sr.top-1))hidden.push(key)
            else if(!b.contains(document.elementFromPoint(r.left+r.width*.5,r.top+r.height*.5)))missed.push(key)
          }
          return {sheet:!!sheet,x:root.scrollWidth-root.clientWidth,y:root.scrollHeight-root.clientHeight,hidden,clipped,missed}
        })
        results.push({name,...metrics})
        if(metrics.x>1||metrics.clipped.length||!metrics.sheet&&(metrics.missed.length||metrics.hidden.length))
          failures.push({name,...metrics})
      }
      console.log('Captured',tag,group.length,'sizes',Math.round((Date.now()-beg)/1000)+'s')
      await page.setViewportSize({width,height})
    }
    if(stage==='portrait'){
      await start('snow')
      await wait('#game[data-near=law]')
      await page.keyboard.press('i');await wait('#restore')
      const session=await page.context().newCDPSession(page)
      const event=(type,points)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points})
      const y=height*.45,x=width*.813,r=Math.max(.0034,Math.min(.0079,3.6/width))
      if(touch){
        const pair=d=>[{x:width*.5-d,y,id:0},{x:width*.5+d,y,id:1}]
        await event('touchStart',pair(44))
        await event('touchMove',pair(78))
        await event('touchMove',pair(116))
        await event('touchEnd',[])
      }else{
        await page.mouse.move(x,y)
        for(let i=0;i<5;i++)await page.mouse.wheel(0,-400)
      }
      await wait('#vista[data-zoom="2.300"]')
      for(let i=0;i<2;i++){
        const a=x-Math.PI*.5/r,b=y+.082/(1.5*r)
        if(touch){
          await event('touchStart',[{x,y}])
          await event('touchMove',[{x:a,y:b}])
          await event('touchEnd',[])
        }else{
          await page.mouse.move(x,y);await page.mouse.down()
          await page.mouse.move(a,b);await page.mouse.up()
        }
      }
      await frame('turn')
      await tap('#restore')
      if(touch)await tap('#camera')
      else await page.keyboard.press('p')
      await wait('#game[data-camera=active] #finder')
      assert.equal(await page.getAttribute('[data-lens=figure]','aria-pressed'),'true')
      for(let i=0;i<5;i++)await tap('[data-lens=plus]')
      await frame('portrait')
      await tap('[data-lens=snap]')
      await wait('#picture')
      const img=await page.locator('#picture').evaluate(async img=>{await img.decode();return img.src})
      assert.equal(img,await page.getAttribute('#keep','href'))
      await writeFile(out+'/photo-'+width+'.jpg',Buffer.from(img.split(',')[1],'base64'))
      await tap('#sheet .close')
      await wait('#game[data-near=law] #camera')
      const pose=await page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')).saved.snow)
      assert(Math.abs(pose.yaw)>3&&Math.abs(pose.face)<.1,'only the camera should turn')
      await session.detach()
    }else if(stage==='full'){
      await start('river');await frame('river')
      await tap('.world-select');await frame('menu');await tap('#sheet .close')
      await tap('#act');await frame('story')
      await tap('[data-choice="0"]');await frame('tale')
      await tap('#sheet .close');await tap('#book');await frame('journal')
      await tap('#sheet .close');await tap('#head [data-do=atlas]');await frame('map')
      await tap('#sheet .close');await tap('#board')
      await wait('.sailing[data-boat=boat]');await frame('night')
      await tap('#act');await wait('.sailing[data-boat=bridge]')
      await frame('bridge')
      await tap('#camera');await wait('#finder');await frame('finder')
      await start('snow');await frame('snow')
      await start('snow','catkin');await frame('plum')
      await tap('#act');await tap('[data-choice="2"]');await tap('[data-study=catkin]')
      await wait('.poetry[data-mode="3d"]')
      await tap('[data-wind=tuft]');await frame('poem')
      await start('river','tea');await frame('room')
      await start('snow','terrace');await frame('building')
      if(!process.env.LEGACY){
        await page.keyboard.press('=');await page.keyboard.press('=')
        await page.keyboard.press('i');await wait('#restore');await frame('figure')
      }
      await page.goto(server.origin+'/embed.html')
      await page.frameLocator('iframe').locator('#game[data-view="3d"]').waitFor({timeout:90000})
      await frame('embed')
    }else{
      // Visit both openings before any stops. Saves intentionally restore the last
      // walk position, which is not the opening if a stop was visited first.
      const goals=stage.split(',')
      const opening=id=>id==='river'||id==='snow'
      for(const target of [...new Set(goals.filter(opening)),...goals.filter(id=>!opening(id))]){
        if(opening(target)){
          await start(target)
          await wait('#game[data-near='+(target==='river'?'boat':'law')+']')
        }
        else if(target==='night'||target==='bridge'||target==='astern'){
          await start('river','boat');await tap('#board');await wait('.sailing[data-boat=boat]')
          if(target==='bridge'){await tap('#act');await wait('.sailing[data-boat=bridge]')}
          if(target==='astern'){
            if(touch)await tap('#footer [data-do=eyes]')
            else await page.keyboard.press('v')
            await wait('#footer [data-do=eyes][aria-pressed=true]')
            const {width,height}=page.viewportSize(),y=height*.52,x=width*.816
            const half=Math.PI/2/Math.max(.0034,Math.min(.0079,3.6/width))
            if(touch){
              const session=await page.context().newCDPSession(page)
              for(let i=0;i<2;i++){
                for(const [type,points] of [['touchStart',[{x,y}]],['touchMove',[{x:x-half,y}]],['touchEnd',[]]]){
                  await session.send('Input.dispatchTouchEvent',{type,touchPoints:points})
                }
              }
            }else for(let i=0;i<2;i++){
              await page.mouse.move(x,y);await page.mouse.down()
              await page.mouse.move(x-half,y);await page.mouse.up()
            }
            await tap('#head [data-do=atlas]')
            await wait('#sheet .map-boat')
            const yaw=await page.locator('#sheet .walker').evaluate(el=>el.style.transform)
            assert(Math.abs(Number(yaw.match(/rotate\(([-.\d]+)rad/)[1]))>3,yaw)
            await tap('#sheet .close')
            await wait('.sailing[data-boat=boat]')
          }
        }else await start(['law','letter','drum','catkin','terrace'].includes(target)?'snow':'river',target)
        for(let i=0;i<+(process.env.ZOOM||0);i++)await page.keyboard.press('=')
        if(process.env.QUIET){await page.keyboard.press('i');await wait('#restore')}
        if(process.env.PANEL)for(const selector of process.env.PANEL.split('|'))await tap(selector)
        if(process.env.PANEL?.includes('[data-object')&&process.env.MODE!=='map')await wait('.object-image:not([aria-busy]) canvas')
        await frame(target)
      }
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  assert.deepEqual(failures,[])
  console.log('OK lookbook',results.length)
}finally{
  await writeFile(out+'/report.json',JSON.stringify({results,failures},null,2)+'\n')
  await browser.close();server.close()
}
