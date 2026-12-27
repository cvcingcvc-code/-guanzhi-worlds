import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {resolve,join,dirname} from 'node:path'
import {mkdir,mkdtemp,readFile,writeFile,rm,cp,rename} from 'node:fs/promises'
import {local,launch,diagnostics} from '../../tests/serve.mjs'
import {worksheet} from '../field/ledger.mjs'
import {sha} from '../field/rights.mjs'

const web=fileURLToPath(new URL('../../',import.meta.url))
const out=resolve(process.env.OUT||join(web,'.artifacts/audit-test')),source=resolve(process.env.BUILD||join(web,'walk-dist'))
await mkdir(out,{recursive:true})
const tmp=await mkdtemp(join(out,'work-'))
const command=(input,output=out)=>JSON.parse(execFileSync(process.execPath,[join(web,'walk/tools/attest.mjs')],{
  cwd:web,env:{...process.env,OUT:output,BUILD:input},encoding:'utf8',stdio:['ignore','pipe','pipe']
}).trim().split('\n').at(-1))
const decoy=join(tmp,'dist')
const summary={negative:[],layout:[]}
try{
  const first=command(source)
  await cp(source,decoy,{recursive:true})
  assert.deepEqual(first,command(decoy))
  const name=join(out,first.name)
  const report=JSON.parse(await readFile(name+'.json','utf8'))
  const csv=await readFile(name+'.csv','utf8')
  assert(!JSON.stringify(report).includes(dirname(out)))
  assert.equal(sha(JSON.stringify(report.files)),first.identity)
  assert.equal(first.art,8)
  assert.equal(first.toolAndRuntime,8)
  assert.equal(report.licenseFiles.filter(r=>r.inNotice).length,3)
  assert(report.modules.every(x=>x.inputs.every(p=>report.inputs.find(f=>f.path===p))))
  assert(report.modules.some(x=>x.inputs.some(p=>p.startsWith('node_modules/fflate/'))))
  const style=report.modules.find(x=>x.path==='walk.css')
  assert.deepEqual(style.inputs,['walk/tools/assemble.mjs','walk/walk.css'])
  for(const item of style.inputs)assert.equal(report.inputs.find(x=>x.path===item).sha256,sha(await readFile(join(web,item))))
  const css=await readFile(join(source,'walk.css'))
  const raw=await readFile(join(web,'walk/walk.css'))
  assert(!raw.equals(css)&&raw.length>css.length)
  summary.style={raw:raw.length,compressed:css.length,inputs:style.inputs}
  assert.equal(report.modules.filter(x=>x.inputs.some(p=>p.includes('meshoptimizer'))).length,0)
  for(const row of report.entries){
    for(const key of ['type','scope','source','holder','license','credit','note','next'])assert(row[key].length,key)
    assert.equal(row.uses.length,4)
    for(const use of row.uses)assert(['未授权','待核','依许可'].includes(use))
  }
  const books=report.entries.filter(row=>row.type==='古籍')
  assert.equal(books.length,26)
  assert(books.every(x=>x.links.length&&x.uses.every(k=>k==='待核')))
  const fake=worksheet({...report,entries:[{...books[0],name:' =1,"formula"\nother'}]})
  assert.equal(fake.split('\r\n').length,3)
  assert(fake.includes(`"' =1,""formula"" other"`))
  Object.assign(summary,{identity:first.identity,files:first.files,bytes:first.bytes,records:first.records,art:first.art,sources:first.sourceFiles,
    reviews:books.length,links:books.flatMap(x=>x.links).length,notice:report.licenseFiles.filter(x=>x.inNotice).map(x=>x.path)})
  const denied=key=>{
    assert.throws(()=>command(decoy,tmp),err=>/Unexpected or missing game files|Game differs from proof build|Unexpected path/.test(err.stderr))
    summary.negative.push(key)
  }
  for(const p of ['NOTICE.md','art/boat.bin','main.js','walk.css','guide.css']){
    const path=join(decoy,p),content=await readFile(path)
    const altered=Buffer.from(content)
    altered[42]^=1
    await writeFile(path,altered)
    denied(p);await writeFile(path,content)
  }
  await rename(join(decoy,'art/tea.webp'),join(tmp,'tea.webp'))
  denied('missing')
  await rename(join(tmp,'tea.webp'),join(decoy,'art/tea.webp'))
  await writeFile(join(decoy,'outside.txt'),'Synthetic')
  denied('unexpected')

  const server=await local({directory:out})
  const game=await local({directory:source})
  const browser=await launch()
  const shots=[]
  try{
    const page=await browser.newPage()
    const errors=diagnostics(page)
    const remote=[]
    await page.route('**/*',route=>{
      if([server.origin,game.origin].includes(new URL(route.request().url()).origin))return route.continue()
      remote.push(route.request().url());return route.abort()
    })
    const go=server.origin+'/'+first.name+'.html'
    await page.goto(go)
    const shot=async id=>{
      const data=await page.evaluate(()=>({
        overflow:document.documentElement.scrollWidth-innerWidth,
        short:[...document.querySelectorAll('button,select,input,summary,a')].filter(e=>e.offsetWidth&&e.offsetHeight<42).map(e=>e.tagName)
      }))
      await page.screenshot({path:join(out,id+'.jpg'),quality:91})
      shots.push({id,...data})
      assert.equal(data.overflow,0,id);assert.deepEqual(data.short,[],id)
    }
    const count=()=>page.locator('article:visible').count()
    const download=async()=>{
      const [file]=await Promise.all([page.waitForEvent('download'),page.locator('#save').click()])
      return readFile(await file.path(),'utf8')
    }
    assert.equal(await count(),first.records)
    for(const [width,height] of [[1920,1080],[1440,900],[1280,800],[768,1024],[430,932],[393,852],[390,844],[375,812],[360,800],[320,568],[844,390],[568,320]]){
      await page.setViewportSize({width,height})
      await page.evaluate(()=>window.scrollTo(0,0))
      await shot('start-'+width)
      await page.fill('#term','乌篷船')
      assert.equal(await count(),1)
      const one=page.locator('article:visible')
      await one.locator('summary').click()
      await one.scrollIntoViewIfNeeded()
      assert((await one.textContent()).includes(report.art.find(x=>x.id==='boat').sha256))
      await shot('boat-'+width)
      await one.locator('summary').click()
      await page.locator('button[type=reset]').click()
      assert.equal(await count(),first.records)
    }
    assert.equal(await download(),csv)
    await page.setViewportSize({width:1280,height:800})
    await page.selectOption('#group','古籍')
    assert.equal(await count(),26)
    await page.selectOption('#permit','license')
    await page.waitForSelector('#empty')
    assert(await page.isDisabled('#save')&&await page.isDisabled('#print'))
    await page.selectOption('#permit','review')
    await page.fill('#term','全祖望')
    const subset=books.filter(r=>r.holder.includes('全祖望'))
    assert(subset.length>=6)
    assert.equal(await count(),subset.length)
    assert.equal(await download(),worksheet({...report,entries:subset}))
    await shot('source')
    await page.emulateMedia({media:'print'})
    assert.equal(await count(),subset.length)
    await page.pdf({path:join(out,'excerpt.pdf'),preferCSSPageSize:true})
    await page.emulateMedia({media:'screen'})
    await page.locator('button[type=reset]').click()
    await page.selectOption('#permit','hold')
    assert.equal(await count(),8)
    await page.locator('button[type=reset]').click()
    await page.selectOption('#group','第三方')
    assert.equal(await count(),8)
    await shot('third')
    await page.selectOption('#permit','license')
    await page.locator('button[type=reset]').click()
    await page.emulateMedia({media:'print'})
    assert.equal(await page.locator('button:visible').count(),0)
    await page.pdf({path:join(out,'all.pdf'),preferCSSPageSize:true})
    await page.emulateMedia({media:'screen'})
    await page.click('a.back')
    await page.waitForFunction(()=>scrollY<50)
    const plain=await browser.newPage({javaScriptEnabled:false})
    await plain.goto(go)
    assert.equal(await plain.locator('article:visible').count(),first.records)
    assert.equal(await plain.locator('button:visible').count(),0)
    await plain.close()
    assert.deepEqual(remote,[])
    assert.deepEqual(errors,[])
    await page.setViewportSize({width:390,height:844})
    await page.goto(game.origin+'/?scene=river')
    await page.waitForSelector('#game[data-near=boat]')
    await page.click('#head [data-do=options]')
    const a=page.locator('a[href="./NOTICE.md"]')
    await a.scrollIntoViewIfNeeded()
    await page.screenshot({path:join(out,'game.jpg'),quality:91})
    const [notice]=await Promise.all([page.context().waitForEvent('page'),a.click()])
    await notice.waitForLoadState()
    assert.equal(notice.url(),game.origin+'/NOTICE.md')
    const legal=await notice.locator('body').innerText()
    assert(legal.includes('three.js authors')&&legal.includes('Arjun Barrett')&&legal.includes('Arseny Kapoulkine'))
    await notice.screenshot({path:join(out,'notice.jpg'),quality:91})
    assert.deepEqual(remote,[]);assert.deepEqual(errors,[])
    summary.layout=shots
  }finally{await browser.close();server.close();game.close()}
  await writeFile(join(out,'audit.json'),JSON.stringify(summary)+'\n')
  console.log('OK',first.name,first.files,first.records,summary.negative.length,'blocked,',summary.layout.length,'layouts')
}finally{await rm(tmp,{recursive:true,force:true})}
