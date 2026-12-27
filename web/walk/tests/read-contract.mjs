// Check the optional reading profile separately from the public 1.1 handshake.
// OLD_BUILD may point at an earlier, unmodified output without the profile.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,readFile,readdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/read-contract')
await mkdir(out,{recursive:true})
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const profile='guanzhi.reading/1',ns='guanzhi.walk.v1'
const files=new Map([['/reading-parent.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="icon" href="./seal.svg"><title>Visitor test</title><style>main{height:95dvh}</style></head>
<body><main></main><script type="module">
import {mountWalk} from './embed.js'
const query=new URLSearchParams(location.search)
window.events=[]
addEventListener('message',e=>{if(e.data?.ns==='${ns}')events.push(e.data)})
window.api=mountWalk(document.querySelector('main'),{
  url:(query.has('old')?'./old':'')+'/index.html?mode=map',
  discoverReadings:query.has('reading')
})
window.discovery=api.discover()
</script></body></html>`]])
const old=process.env.OLD_BUILD
if(old){
  for(const name of await readdir(old,{recursive:true,withFileTypes:true})){
    if(!name.isFile())continue
    const absolute=resolve(name.parentPath,name.name)
    assert(absolute.startsWith(resolve(old)+'/'))
    files.set('/old/'+absolute.slice(resolve(old).length+1),await readFile(absolute))
  }
}
const server=await local({directory,files}),browser=await launch()
const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'})
const errors=diagnostics(page),rows=[]
page.setDefaultTimeout(21000)
const frame=page.frameLocator('iframe')
async function run(query,enabled){
  await page.goto(server.origin+'/reading-parent.html?'+query)
  await frame.locator('#game[data-view=map]').waitFor()
  const d=await page.evaluate(()=>discovery)
  assert(d.ok)
  assert.deepEqual(d.features.gameLanguages,['zh'])
  assert.equal(d.features.reportByDefault,false)
  if(enabled){
    assert.deepEqual(d.reading,{profile,languages:['zh','en'],stories:d.features.stories,practices:['tea','drum']})
  }else assert(!('reading' in d))
  const initial=await page.evaluate(()=>events.filter(e=>e.type==='capabilities'))
  assert.deepEqual(initial,[{ns,type:'capabilities',contract:'guanzhi.walk/1.1',...(enabled?{reading:profile}:{})}])
  const response=await page.evaluate(ns=>{
    api.frame.contentWindow.postMessage({ns,type:'describe',reading:'unrecognised',text:'ignored'},location.origin)
    return api.present({story:'tea',lang:'en'})
  },ns)
  assert.deepEqual(response,{ok:true})
  await frame.locator('.host-brief[lang=en]').waitFor()
  await frame.locator('[data-enter]').click()
  await frame.locator('.tale .tale-language:enabled').waitFor()
  const title=await frame.locator('#heading').innerText()
  const prior=query.includes('old')
  assert.equal(title,prior?'一盏茶的三沸':'The three boils of tea')
  const all=await page.evaluate(()=>events)
  assert(all.every(m=>['capabilities','available'].includes(m.type)))
  assert.deepEqual(all.filter(e=>e.type==='capabilities').slice(1),[{ns,type:'capabilities',contract:'guanzhi.walk/1.1'}])
  assert.deepEqual(errors,[])
  await page.screenshot({path:out+'/'+(query||'default')+'.jpg',quality:92})
  rows.push({query,enabled,title,replies:all.length})
  console.log('OK',query||'default',enabled,title)
}
try{
  await run('',false)
  await run('reading',true)
  if(old)await run('reading&old',false)
}finally{
  await writeFile(out+'/read-contract.json',JSON.stringify({rows})+'\n')
  await browser.close();server.close()
}
