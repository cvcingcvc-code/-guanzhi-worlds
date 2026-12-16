/** Exercise only the files extracted from the portable bundle below a non-root URL. */
import {readFile, writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {local,launch,diagnostics} from './serve.mjs'

const directory=resolve(process.argv[2])
const pkg=JSON.parse(await readFile(join(directory,'package.json')))
const files=Object.entries(pkg.entries)
assert.equal(files.length,pkg.files)
for(const [path,meta] of files){
  assert.match(path,/^guanzhi\/[a-z0-9_./-]+$/i)
  assert(!path.includes('..'))
  const buf=await readFile(join(directory,path))
  assert.equal(buf.length,meta.bytes,path)
  assert.equal(createHash('sha256').update(buf).digest('hex'),meta.sha256,path)
}
const server=await local({directory})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:710,height:780},reducedMotion:'reduce'})
  const errors=diagnostics(page)
  page.setDefaultTimeout(180000)
  const outside=[]
  await page.route('**/*',route=>{
    const url=new URL(route.request().url())
    if(url.protocol==='data:'||url.protocol==='blob:'||
       (url.origin===server.origin&&url.pathname.startsWith('/guanzhi/')))return route.continue()
    outside.push(url.pathname)
    return route.abort()
  })
  await page.goto(server.origin+'/guanzhi/')
  const js=page.locator('#component')
  const frame=page.frameLocator('iframe')
  const log=[]
  const read=async(target,id)=>{
    const root=target.locator('.gz-viewer[data-phase=ready]')
    await root.locator('[data-shot="'+id+'"][aria-pressed=true]').waitFor()
    return root.evaluate(e=>({shot:e.querySelector('[data-shot][aria-pressed=true]').dataset.shot,
      level:e.dataset.level,canvas:[e.querySelector('canvas').width,e.querySelector('canvas').height]}))
  }
  const check=async(a,b)=>log.push({component:await read(js,a),iframe:await read(frame,b)})
  await check('axis','stern')
  await page.locator('[data-command="setShot"]').click()
  await check('lantern','stern')
  await page.locator('[data-frame="setShot"]').click()
  await check('lantern','arch')
  await js.locator('[data-shot="gallery"]').click()
  await frame.locator('[data-shot="tea"]').click()
  await check('gallery','tea')
  assert.deepEqual(outside,[])
  assert.deepEqual(errors,[])
  const requests=[...new Set(server.requests.map(r=>r.path))].sort()
  assert(server.requests.every(r=>r.status!==404&&r.size>0))
  assert(requests.every(p=>Object.hasOwn(pkg.entries,p==='/guanzhi/'?'guanzhi/index.html':p.slice(1))))
  const models=requests.filter(p=>p.endsWith('.glb'))
  assert.equal(new Set(models.map(p=>p.replace('-light.glb','.glb'))).size,6)
  assert(log.flatMap(test=>Object.values(test)).every(row=>row.canvas.every(n=>n>0)))
  await writeFile(join(directory,'readback.json'),JSON.stringify({
    archive:pkg.archive,browser:browser.version(),prefix:'/guanzhi/',log,requests,outside,errors
  },null,2)+'\n',{flag:'wx'})
  console.log('Verified subdirectory, component and iframe, all six models, no outside requests')
}finally{await browser.close();server.close()}
