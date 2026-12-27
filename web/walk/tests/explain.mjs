// Check the actual packed bytes, including offline/file access, navigation
// by touch, label geometry in each SVG and the four-page print layout.
import {launch,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises'
import {execFileSync,spawn} from 'node:child_process'
import {resolve,dirname} from 'node:path'
import {once} from 'node:events'
import {pages as figures} from '../field/explain.mjs'
import {unzipSync} from 'fflate'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/figures')
await mkdir(out,{recursive:true})
const kit=fileURLToPath(new URL('../tools/kit.mjs',import.meta.url))
const info=JSON.parse(execFileSync(process.execPath,[kit],{encoding:'utf8',env:{...process.env,OUT:out}}))
const content=unzipSync(await readFile(info.dest))
const tmp=await mkdtemp(out+'/examine-')
const browser=await launch(),checks=[],issues=[],views=[],loaded=[],vectors=[],errors=[],forbidden=[]
let run,done,origin=''
const names=['system','guide','play','publish']
const sizes=(process.env.SIZES||'1920x1080 1440x900 1280x800 768x1024 430x932 393x852 390x844 375x812 360x740 844x390 568x320 320x568').split(' ')
try{
  for(const [name,bytes] of Object.entries(content)){
    assert(/^[.\/a-zA-Z0-9_-]+$/.test(name)&&!name.startsWith('/')&&!name.includes('..'))
    const dest=resolve(tmp,name)
    assert(dest.startsWith(tmp+'/'))
    await mkdir(dirname(dest),{recursive:true})
    await writeFile(dest,bytes,{flag:'wx'})
    if(name.startsWith('diagram-'))await writeFile(out+'/'+name,bytes)
  }
  const sample='diagram-guide.svg'
  await writeFile(tmp+'/'+sample,'<svg/>')
  assert.throws(()=>execFileSync(process.execPath,['run.mjs','--check'],{cwd:tmp,stdio:'pipe'}),/文件大小异常 diagram-guide.svg/)
  await writeFile(tmp+'/'+sample,content[sample])
  checks.push('refuse incomplete guide diagram')
  const file=pathToFileURL(tmp+'/').href
  run=spawn(process.execPath,['run.mjs','--port=0'],{cwd:tmp,stdio:['ignore','pipe','pipe']})
  done=once(run,'exit')
  for await(const chunk of run.stdout){
    const matched=String(chunk).match(/http:\/\/127\.0\.0\.1:\d+\//)
    if(matched){origin=matched[0];break}
  }
  assert(origin,'Local kit did not start')
  const ctx=await browser.newContext({hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  ctx.on('page',p=>{errors.push(diagnostics(p));p.setDefaultTimeout(32000)})
  await ctx.route('**/*',r=>{
    const u=r.request().url()
    if(u.startsWith(origin)||u.startsWith(file))return r.continue()
    forbidden.push(u);return r.abort()
  })
  const intro=await ctx.newPage()
  await intro.goto(process.env.NOFILE?origin+'#still':file+'index.html')
  const [paper]=await Promise.all([ctx.waitForEvent('page'),intro.tap('#figures')])
  await paper.waitForSelector('main img',{state:'attached'})
  assert.equal(await paper.locator('section').count(),4)
  assert.equal(await paper.locator('a.app:visible').count(),0)
  await paper.setViewportSize({width:360,height:740})
  await paper.waitForSelector('#steps-system:visible')
  await paper.tap('a[href="#play"]')
  assert.match(paper.url(),/#play$/)
  await paper.screenshot({path:out+'/offline.jpg',quality:92})
  await paper.tap('footer a')
  await paper.waitForSelector('#figures')
  assert.equal(new URL(paper.url()).hash,'#still')
  assert.equal(await paper.isVisible('#ways'),false)
  await paper.close()
  await intro.goto(origin)
  const [page]=await Promise.all([ctx.waitForEvent('page'),intro.tap('#figures')])
  await page.waitForSelector('a.app:visible')
  await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
  const snap=key=>page.screenshot({path:out+'/'+key+'.jpg',quality:94})
  for(let i=0;i<sizes.length;i++){
    const [width,height]=sizes[i].split('x').map(Number)
    const name=names[i%4]
    await page.setViewportSize({width,height})
    await page.tap('nav a[href="#'+name+'"]')
    await page.evaluate(()=>new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f))))
    const button='#'+name+' button',article='#steps-'+name
    const open=await page.isVisible(article)
    assert.equal(open,width<=875)
    assert.equal(await page.isVisible('#'+name+' img'),width>875)
    await snap('show-'+sizes[i])
    await page.tap(button)
    assert.equal(await page.isVisible(article),!open)
    assert(await page.isVisible('#'+name+' img'))
    if(width===320||width===390)await snap('chart-'+sizes[i])
    await page.tap(button)
    assert.equal(await page.isVisible(article),open)
    const state=await page.evaluate(()=>{
      const bad=[]
      for(const b of document.querySelectorAll('a,button,h1,h2,ol,li,article,.logic')){
        const r=b.getBoundingClientRect()
        if(!r.width)continue
        if(b.matches('a,button')&&(r.width<44||r.height<44))bad.push(['small',b.textContent])
        if(b.scrollWidth>b.clientWidth+1||r.x<-.1||r.right>innerWidth+.1)bad.push(['overflow',b.tagName,r.width])
      }
      return {errors:bad,length:document.images.length,viewport:innerWidth}
    })
    assert.equal(state.length,4)
    assert.equal(state.viewport,width)
    if(state.errors.length)issues.push({size:sizes[i],...state})
    views.push({size:sizes[i],name,open})
    await page.tap('#'+name+' .top')
    assert.match(page.url(),/#start$/)
  }
  await page.setViewportSize({width:1280,height:800})
  for(const name of names){
    const [chart]=await Promise.all([ctx.waitForEvent('page'),page.tap('#'+name+' [href$=".svg"]')])
    await chart.waitForSelector('svg')
    const shape=await chart.evaluate(async()=>{
      await document.fonts.ready
      const wrong=[],words=[]
      for(const t of document.querySelectorAll('text')){
        const b=t.getBBox()
        const tr=t.parentNode.tagName==='g'?t.parentNode.transform.baseVal.getItem(0).matrix:{e:0,f:0}
        if(t.parentNode.tagName==='g'&&(b.x<0||b.x+b.width>395))wrong.push(['column',t.textContent,b.width])
        const l=b.x+tr.e,r=l+b.width,top=b.y+tr.f,bottom=top+b.height
        if(l<40||r>1484||top<8||bottom>942)wrong.push(['edge',t.textContent,l,r])
        for(const w of words)if(l<w.r&&r>w.l&&top<w.bottom&&bottom>w.top)wrong.push(['collision',w.line,t.textContent])
        words.push({l,r,top,bottom,line:t.textContent})
      }
      return {count:words.length,wrong}
    })
    assert(shape.count>=30)
    if(shape.wrong.length)issues.push({name,...shape})
    vectors.push({name,...shape})
    await chart.close()
    const [p]=await Promise.all([ctx.waitForEvent('page'),page.tap('#'+name+' .app')])
    const target={system:'#host iframe',guide:'#note',play:'.route-page',publish:'#fields [name=title]'}[name]
    await p.waitForSelector(target)
    assert(p.url().startsWith(origin+'app/'))
    if(name==='guide'){
      const question=figures.find(x=>x.id==='guide').subtitle.match(/「(.+)」/)[1]
      await p.fill('#note',question)
      await p.tap('#send')
      await p.tap('[data-confirm]')
      await p.waitForSelector('[data-start]')
      assert.match(await p.innerText('body'),/三站读法 · 何为抵达/)
      assert.match(await p.getAttribute('[data-start]','href'),/#trail=distance$/)
      assert(!decodeURI(p.url()).includes(question))
      await p.screenshot({path:out+'/question.jpg',quality:94})
    }
    loaded.push(name)
    await p.close()
  }
  const printer=await browser.newPage({viewport:{width:1400,height:900},javaScriptEnabled:false})
  await printer.goto(origin+'explain.html')
  assert.equal(await printer.locator('section button:visible,a.app:visible').count(),0)
  assert.equal(await printer.locator('article li:visible').count(),24)
  checks.push('all 24 steps and no dead buttons when scripts are off')
  await printer.emulateMedia({media:'print'})
  await printer.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
  const pdf=await printer.pdf({path:out+'/diagrams.pdf',printBackground:true,preferCSSPageSize:true,tagged:true,outline:true})
  const pages=pdf.toString('latin1').match(/\/Type\s*\/Page(?!s)\b/g)?.length
  console.log({views:views.length,vectors,pages,loaded,issues})
  assert.equal(pages,4)
  checks.push('four pages for printing')
  assert.deepEqual(forbidden,[])
  assert.deepEqual(errors.flat(),[])
  assert.deepEqual(issues,[])
}finally{
  await browser.close()
  if(run){run.kill();await done}
  await rm(tmp,{recursive:true,force:true})
  const {id,game,files,gameBytes}=info
  await writeFile(out+'/figures.json',JSON.stringify({id,game,files,gameBytes,staticVia:process.env.NOFILE?'loopback static':'file',checks,views,vectors,loaded,errors:errors.flat(),forbidden,issues},null,2)+'\n')
}
