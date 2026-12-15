/** Compare thumbnail framing in a built gallery and a candidate stylesheet. */
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {local,diagnostics} from './serve.mjs'
import assert from 'node:assert/strict'
const [out,site,style,step="both",baseline]=process.argv.slice(2)
assert(['boat','both'].includes(step))
const digest=buf=>createHash('sha256').update(buf).digest('hex')
const directory=resolve(site)
const files=new Map()
const server=await local({directory,files})
// A/B compare static CSS, isolating Chromium's asynchronous GPU image raster.
const args=['--disable-gpu','--disable-gpu-rasterization','--disable-dev-shm-usage']
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??'/usr/bin/chromium',args})
const notes={browser:browser.version(),args,step,source:{},passes:{}}
try{
  for(const key of ['walking','landing']){
    const img=await readFile(join(directory,'plates',key+'.webp'))
    notes.source[key]=digest(img)
  }
  await mkdir(out,{recursive:false})
  for(const [id,file] of [['before',baseline??join(directory,'folio.css')],['after',style]]){
    const sheet=await readFile(file)
    files.set('/folio.css',sheet)
    const proof={css:digest(sheet),photos:[]}
    for(const [tag,width,height] of [['desk',1440,900],['narrow',390,844],['wide',844,390]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:tag!=='desk',reducedMotion:'reduce'})
      const errors=diagnostics(page)
      page.setDefaultTimeout(180000)
      const css=page.waitForResponse(r=>r.url().endsWith('/folio.css'))
      await page.goto(server.origin+'/')
      assert.equal(digest(await (await css).body()),proof.css)
      await page.evaluate(()=>document.fonts.ready)
      for(const [key,group] of [['walking','all'],['landing','river']]){
        if(group!=='all')await page.locator('[data-group="'+group+'"]').click()
        const image=page.locator('[data-print="'+key+'"]:last-child img')
        const metrics=await image.evaluate(async img=>{
          img.scrollIntoView({block:'center',behavior:'instant'})
          await img.decode()
          await document.fonts.ready
          img.scrollIntoView({block:'center',behavior:'instant'})
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
          const {naturalWidth:w,naturalHeight:h,clientWidth:x,clientHeight:y}=img
          const style=getComputedStyle(img)
          if(style.objectFit!=='cover')throw Error('Expected cover fit')
          const offset=Number.parseFloat(style.objectPosition.split(' ')[1])/100
          const scale=Math.max(x/w,y/h),span=y/scale
          const top=offset*(h-span)
          return {source:[w,h],rendered:[x,y],fit:style.objectFit,anchor:style.objectPosition,
            visibleY:[top,top+span].map(v=>+v.toFixed(2))}
        })
        assert.deepEqual(metrics.source,[1600,900])
        const name=[tag,key,id].join('-')+'.png'
        let png=await image.screenshot({animations:'disabled'})
        for(let frame=0;frame<4;++frame){
          const next=await image.screenshot({animations:'disabled'})
          if(png.equals(next))break
          if(frame===3)throw Error('Unstable print '+name)
          png=next
        }
        await writeFile(join(out,name),png,{flag:'wx'})
        proof.photos.push({key,tag,name,sha256:digest(png),...metrics})
      }
      assert.deepEqual(errors,[])
      await page.close()
    }
    notes.passes[id]=proof
  }
  assert.ok(server.requests.every(r=>r.status!==404))
  await writeFile(join(out,'check.json'),JSON.stringify(notes,null,2)+'\n',{flag:'wx'})
  for(const [i,img] of notes.passes.after.photos.entries()){
    const base=notes.passes.before.photos[i]
    if(img.tag==='narrow')assert.equal(img.sha256,base.sha256)
    if(img.key==='walking'){
      if(step==='boat')assert.equal(img.sha256,base.sha256)
      else assert(img.visibleY[0]<143&&img.visibleY[1]>830)
    }
    if(img.key==='landing')assert(img.visibleY[0]<198&&img.visibleY[1]>844)
    console.log(img.tag,img.key,base.visibleY,'->',img.visibleY)
  }
}finally{await browser.close();server.close()}
