/** A local, isolated browser fixture for visual comparisons. Do not use its routing timings as load benchmarks. */
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve,join,basename } from 'node:path'
import { fileURLToPath } from 'node:url'
const [asset,out,mode='palette',width='1024',photo,back,actors]=process.argv.slice(2)
const here=fileURLToPath(new URL('.',import.meta.url))
const code=(await build({entryPoints:[join(here,'study-entry.ts')],bundle:true,format:'esm',write:false,
                          minify:true,platform:'browser'})).outputFiles[0].contents
const files=new Map([
  ['/', ['text/html','<!doctype html><html><body style="margin:0"><script type="module" src="/bundle.js"></script></body></html>']],
  ['/bundle.js',['application/javascript',code]],
  ['/world.glb',['model/gltf-binary',await readFile(asset)]]
])
if(photo)files.set('/art.webp',['image/'+(photo.endsWith('.png')?'png':'webp'),await readFile(photo)])
if(back) {
  files.set('/fill.webp',['image/'+(back.endsWith('.png')?'png':'webp'),await readFile(back)])
  files.set('/fill.json',['application/json',await readFile(join(back,'..','run.json'))])
}
if(actors)files.set('/flock.bin',['application/octet-stream',await readFile(actors)])
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??'/usr/bin/chromium',
          args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try {
  const page=await browser.newPage({viewport:{width:Number(width),height:Number(width)*9/16}})
  const errors=[]
  page.on('console',msg=>{ if(msg.type()==='error')errors.push(msg.text()); else if(msg.type()==='warning')console.log(msg.text().slice(0,250))})
  page.on('pageerror',err=>errors.push(err.message))
  await page.route('**/*',route=>{
    const url=new URL(route.request().url())
    const entry=files.get(url.pathname)
    return (url.origin==='http://study.test'&&entry)
      ? route.fulfill({contentType:entry[0],body:Buffer.from(entry[1])}) : route.abort()
  })
  await page.goto('http://study.test/?'+new URLSearchParams({mode,width}))
  const proof=await page.evaluate(()=>window.study)
  if(errors.length||!proof?.shots?.length)throw new Error('WebGL '+errors.join('\n'))
  await mkdir(out,{recursive:true})
  proof.browser=browser.version()
  proof.asset=basename(asset)
  proof.argv=process.argv.slice(2)
  for(const [i,shot] of proof.shots.entries()){
    const png=Buffer.from(shot.image.split(',')[1],'base64')
    shot.image=['mid','left','right'][i]+'.png'
    await writeFile(join(out,shot.image),png)
  }
  await writeFile(join(out,'browser.json'),JSON.stringify(proof,null,2)+'\n')
  console.log(proof.browser,proof.gpu,proof.shots[0])
} finally {await browser.close()}
