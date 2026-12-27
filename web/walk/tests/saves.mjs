import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import assert from 'node:assert/strict'

// Work in a fresh browser profile on an ephemeral origin. Use two tabs to race the last album slot.
const source=`import {Progress} from './progress'
import {line,isLine} from './verse'
import {storePrint,deletePhoto,listPrints,showPrint} from './album'
import {expose} from './postcard'
const canvas=document.createElement('canvas')
canvas.width=64;canvas.height=96
const root=document.querySelector('main')
window.saves={Progress,line,isLine,deletePhoto,
  expose:(p,l)=>expose(canvas,l,'',undefined,p).quotes,
  async add(caption='line10'){
    const image=new Image()
    image.src=canvas.toDataURL('image/jpeg',.9)
    return storePrint(image,{image:canvas,place:'照雪梅',land:'snow',quotes:['line10']},caption)
  },
  async list(){
    await listPrints(root,false)
    return [...root.querySelectorAll('[data-photo]')].map(b=>Number(b.dataset.photo))
  },
  async read(id){
    await showPrint(root,id)
    return root.querySelector('#verse')?.textContent||root.querySelector('#heading')?.textContent
  }
}`
const resolveDir=fileURLToPath(new URL('../src/',import.meta.url))
const bundled=await build({stdin:{contents:source,resolveDir},write:false,bundle:true,format:'esm'})
const files=new Map([
  ['/probe.html','<!doctype html><html lang="zh"><link rel="icon" href="data:,"><main></main><script type="module" src="./test.js"></script>'],
  ['/test.js',bundled.outputFiles[0].contents]
])
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files})
const browser=await launch()
try{
  const context=await browser.newContext()
  const pages=await Promise.all([context.newPage(),context.newPage()])
  const errors=pages.map(diagnostics)
  await Promise.all(pages.map(page=>page.goto(server.origin+'/probe.html')))
  const [a,b]=pages
  const stats=await a.evaluate(()=>{
    const {Progress,line,isLine,expose}=window.saves
    const check=(q,label)=>{if(!q)throw Error(label)}
    const saved=new Set(),p=new Progress()
    check(!p.completeStudy('catkin','line22'),'unearned')
    p.award('boat');p.award('catkin')
    for(const i of [0,1,2])for(const j of [0,1,2]){
      const key='line'+i+j
      check(isLine(key)&&[...line(key)].length===7,'line length')
      saved.add(line(key))
      const first=p.completeStudy('catkin',key)
      const copy=new Progress()
      check(first===(saved.size===1)&&copy.data.verse===key&&copy.data.studied.length===1,'replay')
      check(expose(copy,'snow').join(',')===key+',catkin'&&expose(copy,'river').join(',')==='boat','different scenes')
    }
    const invalid=['','line0','line11x','line2-1','line04','line12\n','任意句子',1,null,[],{},'<a>']
    for(const key of invalid){
      check(!isLine(key)&&line(key)==='','malformed line')
      localStorage.setItem('guanzhi.walk.v1',JSON.stringify({...p.data,verse:key}))
      const copy=new Progress()
      check(copy.has('catkin')&&!copy.data.verse&&copy.data.studied.length===0,'invalid replay')
    }
    p.save()
    return {distinct:saved.size,rejected:invalid.length}
  })
  assert.deepEqual(stats,{distinct:9,rejected:12})
  await assert.rejects(a.evaluate(()=>window.saves.add('line22')),/Invalid print/)
  const fill=async(page,n)=>page.evaluate(n=>Promise.all(Array.from({length:n},()=>window.saves.add())),n)
  assert((await fill(a,11)).every(Boolean))
  const before=await b.evaluate(()=>window.saves.list())
  assert.equal(before.length,11)
  const race=await Promise.all([fill(a,1),fill(b,1)])
  assert.deepEqual(race.flat().sort(),[false,true])
  await a.evaluate(()=>new window.saves.Progress().clear())
  const ids=await b.evaluate(()=>window.saves.list())
  assert.equal(new Set(ids).size,12)
  assert.deepEqual(ids.slice(1),before)
  assert.match(await b.evaluate(id=>window.saves.read(id),ids[0]),/一群白蝶绕灯飞.*玩家选配.*当代拟句/)
  await a.evaluate(id=>window.saves.deletePhoto(id),ids[0])
  assert.equal(await b.evaluate(id=>window.saves.read(id),ids[0]),'无法读取这张留影')
  assert.deepEqual(await b.evaluate(()=>window.saves.list()),before)
  assert.deepEqual(await fill(b,1),[true])
  const final=await a.evaluate(()=>window.saves.list())
  assert(final[0]>ids[0])
  assert.deepEqual(final.slice(1),before)
  assert.deepEqual(errors.flat(),[])
  console.log('OK',stats,'two tabs, 12 prints, no overwrite, reset, deletion, replacement')
}finally{await browser.close();server.close()}
