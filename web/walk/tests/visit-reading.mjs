// Real embedding page → visitor confirmation → walking → free story.
// Never seed a location or manufacture the completion of a journey.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/visit-reading')
await mkdir(out,{recursive:true})
const source=fileURLToPath(new URL('../src/',import.meta.url))
const pkg=await build({stdin:{contents:'export * from "./stories";export * from "./archive/game-texts";export * from "./archive/story-questions"',resolveDir:source},bundle:true,format:'esm',write:false})
const {stories,gameTexts,questions}=await import('data:text/javascript;base64,'+Buffer.from(pkg.outputFiles[0].contents).toString('base64'))
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const server=await local({directory}),browser=await launch()
const mode=process.env.PLAY==='3d'?'3d':'map'
const before=process.env.BEFORE==='1',report=[],external=[],faults=[]
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const touch=width<900
const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:Number(process.env.DPR||1),reducedMotion:'reduce'})
const issues=diagnostics(page)
page.setDefaultTimeout(mode==='3d'?62000:22000)
const frame=page.frameLocator('iframe'),button=s=>frame.locator(s)
const wait=s=>button(s).first().waitFor()
const press=b=>touch?b.tap():b.click()
const tap=s=>press(button(s)),pick=s=>press(page.locator(s))
const title=()=>button('#heading').innerText()
const screenshot=name=>page.screenshot({path:out+'/'+name+'.jpg',quality:94})
page.on('request',r=>{if(!r.url().startsWith(server.origin+'/')||r.method()!=='GET')external.push(r.method())})
await page.addInitScript(()=>{
  if(window===top){
    window.received=[]
    addEventListener('message',e=>{if(e.data?.ns==='guanzhi.walk.v1')window.received.push(e.data)})
  }
})
async function menu(){
  if(await page.isVisible('#choose')&&!await page.isVisible('#chooser'))await pick('#choose')
  await page.waitForSelector('#tailor')
}
async function layout(key,snap=true){
  const row=await button('#sheet').evaluate(async sheet=>{
    await document.fonts.ready
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
    const box=sheet.getBoundingClientRect()
    const tag=node=>node.id||node.className||node.textContent.trim().slice(0,8)
    const controls=[...sheet.querySelectorAll('button,a,summary')].filter(e=>e.offsetWidth&&e.offsetHeight&&(!e.closest('details:not([open])')||e.matches('summary')))
    const small=[],blocked=[],clipped=[]
    for(const node of controls){
      const b=node.getBoundingClientRect(),v=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)
      if(b.width<43.9||b.height<43.9)small.push([tag(node),b.width,b.height])
      if(b.left<box.left-1||b.right>box.right+1||node.scrollWidth>node.clientWidth+1)clipped.push(tag(node))
      if(v&&!node.contains(v)&&v.closest('button,summary,a'))blocked.push([tag(node),tag(v)])
    }
    const tool=sheet.querySelector('.toolroom')
    const scroll=tool?Math.max(sheet.scrollHeight-sheet.clientHeight,...[...tool.querySelectorAll('.lesson')].map(n=>n.scrollHeight-n.clientHeight)):0
    const hidden=tool?controls.filter(n=>{const b=n.getBoundingClientRect();return !n.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2))}).map(tag):[]
    return {w:innerWidth,h:innerHeight,small,blocked,clipped,scroll,hidden,over:Math.max(sheet.scrollWidth-sheet.clientWidth,document.documentElement.scrollWidth-innerWidth)}
  })
  report.push({key,width,height,mode,...row})
  const bad=row.over>1||row.scroll>1||row.hidden.length||row.small.length||row.blocked.length||row.clipped.length
  if(bad)faults.push(report.at(-1))
  if(snap||bad)await screenshot(key)
}
async function present(id,lang,change=false){
  await menu();await pick('#tailor')
  await page.waitForSelector('#present:enabled')
  await page.selectOption('#target','story.'+id)
  await page.selectOption('#audience','guest')
  await page.selectOption('#language',lang)
  const offer={story:id,lang,audience:'guest'}
  const raw=await page.textContent('#offer')
  assert.deepEqual(JSON.parse(raw.slice(raw.indexOf('(')+1,-1)),offer)
  if(!before)assert.match(await page.innerText('.plan-note'),id==='tea'||id==='drum'?/这项练习可用英文/:/单篇可用英文/)
  if(id==='tea')await screenshot('plan-'+lang)
  await pick('#present')
  const brief='.host-brief[data-audience=guest][lang='+lang+']'
  await wait('#sheet:not([inert]) '+brief)
  if(change){await tap('[data-lang]');lang=lang==='zh'?'en':'zh';await wait('.host-brief[lang='+lang+']')}
  await layout('brief-'+id+'-'+lang,id==='tea'||id==='drum')
  const address=await button('.brief-body a').first().getAttribute('href')
  assert.equal(address,stories[id].links[0])
  if(lang==='en')assert.equal(await button('#sheet .close').getAttribute('aria-label'),before?'关闭':'Close')
  await tap('[data-enter]')
  await wait('#game[data-view="'+mode+'"][data-near='+id+']')
  await wait('.tale .tale-language:enabled')
  if(lang==='en'&&before){
    assert.equal(await title(),stories[id].title)
    await layout('prior-'+id)
    console.log('Reproduced',id,lang,await title())
    return
  }
  const en=lang==='en'
  if(en)await wait('.tale[lang=en] .choices')
  assert.equal(await title(),en?gameTexts[id].title:stories[id].title)
  assert.equal(await button('.story-text h3').innerText(),en?questions[id].question:stories[id].ask)
  await layout('story-'+id+'-'+lang,id==='tea'||id==='drum')
  await tap('[data-choice="2"]')
  await wait('.tale .verdict')
  assert.equal(await button('cite').innerText(),stories[id].book)
  assert.equal(await button('.story-text details a').first().getAttribute('href'),address)
  assert.equal(await button('.tale-language').innerText(),en?'中文':'English')
  if(en)assert.equal(await button('.verdict span:first-child').innerText(),'In the text')
  await layout('read-'+id+'-'+lang,false)
  if(en&&(id==='tea'||id==='drum')){
    await tap('.tale [data-study='+id+']')
    await wait('.studio[lang=en][data-mode='+(mode==='3d'?'"3d"':'paper')+']')
    await tap('[data-tool='+(id==='tea'?'heat':'hit')+']')
    if(id==='tea'){
      await tap('[data-tool=scoop]')
      assert.match(await button('.result').innerText(),/第二沸.*set one ladle/)
    }else assert.match(await button('.rubbing p').first().innerText(),/令赵王鼓瑟/)
    await layout('practise-'+id)
    if(id==='tea'){
      for(let i=0;i<2;i++)await tap('[data-tool=scoop]')
      await tap('[data-tool=divide]')
      for(const seat of [0,1,2,0,1,2])await tap('[data-seat="'+seat+'"]')
      await tap('[data-seat="1"]')
      await wait('[data-serving=offer]')
      await layout('serve-'+id)
      if(process.env.ROTATE){
        const same=await button('.serving .tea-turn').innerText()
        for(const size of [...process.env.ROTATE.split(' '),width+'x'+height]){
          const [w,h]=size.split('x').map(Number)
          await page.setViewportSize({width:w,height:h})
          await layout('rotate-'+size)
          await wait('[data-serving=offer]')
          assert.equal(await button('.serving .tea-turn').innerText(),same)
          assert.equal(await button('[data-seat="1"]').getAttribute('aria-pressed'),'true')
        }
      }
      await tap('[data-cup=back]')
    }
    await tap('[data-review='+id+']')
    await wait('.tale[lang=en] .verdict')
  }
  await tap('#sheet .close')
  await button('#sheet').waitFor({state:'hidden'})
  console.log('OK',id,lang,change?'changed by visitor':'as offered')
}
async function original(id){
  // The ordinary v1 control is unaffected by an earlier offer.
  await menu()
  await page.selectOption('#story',id)
  await pick('#open-story')
  await wait('.tale .tale-language:enabled')
  assert.equal(await title(),stories[id].title)
  assert.equal(await button('.tale-language').innerText(),'English')
  await tap('#sheet .close')
  console.log('OK original command',id)
}
try{
  await page.goto(server.origin+'/embed.html?mode='+mode)
  await wait('#game[data-view="'+mode+'"]')
  const cases=(process.env.STORIES||(before?'tea drum':Object.keys(stories).join(' '))).split(' ')
  for(const id of cases)await present(id,'en')
  if(!before&&!process.env.ONLY){
    await original(cases.at(-1))
    await present('tea','en',true)
    await present('drum','zh',true)
    await original('drum')
  }
  assert(!await page.isChecked('#report')&&!await page.isChecked('#complete-only'))
  const events=await page.evaluate(()=>received)
  assert(events.length>0&&events.every(e=>['available','capabilities'].includes(e.type)))
  if(!before){
    const replies=events.filter(e=>e.type==='capabilities')
    assert(replies.length>0)
    assert(replies.every(e=>e.reading==='guanzhi.reading/1'&&Object.keys(e).length===4))
  }
  assert.equal(await button('#game').evaluate(()=>new URL(location.href).searchParams.has('lang')),false)
  assert.deepEqual(external,[])
  assert.deepEqual(issues,[])
  console.log('Checked',mode,width,report.length,'faults',faults.length)
  if(!before)assert.deepEqual(faults,[])
}catch(error){
  await screenshot('problem')
  console.error('Last stage',report.at(-1),issues,external)
  throw error
}finally{
  await writeFile(out+'/visit-reading.json',JSON.stringify({before,report,faults})+'\n')
  await browser.close();server.close()
}
