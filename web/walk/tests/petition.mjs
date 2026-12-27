import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/letter')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const mode=process.env.PLAY||'3d'
const sizes=(process.env.SIZES||'1920x1080 1440x900 1280x800 768x1024 430x932 393x852 390x844 375x812 360x740 844x390').split(' ')
await mkdir(out,{recursive:true})
const fails=[]
try{
  for(const touch of [true,false]){
    const group=sizes.filter(size=>(+size.split('x')[0]<900)===touch)
    if(!group.length)continue
    const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:800},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
    const errors=diagnostics(page)
    const press=sel=>touch?page.tap(sel):page.click(sel)
    const visible=sel=>page.waitForSelector(sel)
    const shot=name=>page.screenshot({path:out+'/'+name+'.jpg',quality:94})
    await page.goto(server.origin+'/?scene=snow&stop=letter'+(mode==='map'?'&mode=map':''))
    await visible('#game[data-view="'+mode+'"][data-near=letter]')
    await page.waitForSelector('#route',{state:'hidden'})
    await press('#act')
    await press('[data-choice="1"]')
    await press('[data-object=letter]')
    if(mode==='3d')await visible('canvas[data-pose="0"]')
    await shot('desk-'+(touch?'mobile':'desktop'))
    await press('[data-angle="1"]')
    if(mode==='3d')await visible('canvas[data-pose="1"]')
    await shot('close-'+(touch?'mobile':'desktop'))
    const source=await page.locator('.object-page details a').getAttribute('href')
    await press('[data-unroll]')
    await visible('#letter-title')
    assert.equal(await page.locator('.petition a').getAttribute('href'),source)
    for(const size of group){
      const [width,height]=size.split('x').map(Number)
      await page.setViewportSize({width,height})
      for(let i=0;i<3;i++){
        if(i===0)await press('[data-strip="0"]')
        else await press('[data-advance]')
        assert.equal(await page.getAttribute('[data-strip="'+i+'"]','aria-pressed'),'true')
        assert((await page.innerText('.leaf-words')).includes(['妾父','改过自新','官婢'][i]))
        const layout=await page.evaluate(()=>{
          const text=document.querySelector('.leaf-words')
          const range=document.createRange()
          range.selectNodeContents(text)
          const r=range.getBoundingClientRect(),frame=document.querySelector('.roll').getBoundingClientRect()
          const dialog=document.querySelector('#sheet')
          return [r.left-frame.left,frame.right-r.right,r.top-frame.top,frame.bottom-r.bottom,dialog.clientWidth-dialog.scrollWidth]
        })
        if(layout.some(x=>x<-.5))fails.push({size,i,layout})
        if(i===1||size==='390x844')await shot('sheet'+i+'-'+size)
      }
      console.log('Checked',size,'3 readings')
    }
    await page.keyboard.press('Escape')
    await visible('[data-unroll]')
    await press('[data-unroll]')
    await press('[data-strip="2"]')
    await press('[data-advance]')
    await visible('[data-unroll]')
    await press('[data-return]')
    await visible('.tale')
    await press('.close')
    await visible('#game[data-near=letter]')
    assert.deepEqual(errors,[])
    await page.close()
  }
  assert.deepEqual(fails,[])
  console.log('OK petition',mode)
}finally{await browser.close();server.close()}
