import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const resolveDir=fileURLToPath(new URL('../src/',import.meta.url))
const pkg=await build({stdin:{contents:['contract','brief','bridge','archive/knowledge'].map(f=>'export * from "./'+f+'"').join(';'),resolveDir},write:false,bundle:true,format:'esm'})
const {checkOffer,featureList,briefData,briefPage,destination,publicEvent,byCode}=await import('data:text/javascript;base64,'+Buffer.from(pkg.outputFiles[0].contents).toString('base64'))
const f=featureList()
assert.equal(f.reportByDefault,false)
assert.equal(f.places.length,10);assert.deepEqual(f.places,f.stories)
assert.equal(f.routes.length,3)
assert.equal(f.themes.length,5)
const targets=[...f.scenes.map(scene=>({scene})),...f.places.map(stop=>({stop})),...f.stories.map(story=>({story})),
  ...f.themes.map(theme=>({theme})),...f.routes.map(route=>({route})),...f.lenses.map(lens=>({route:'family',lens}))]
let checks=0
const tasks=new Set()
for(const target of targets)for(const lang of f.briefLanguages)for(const audience of f.audiences)for(const flat of [true,false]){
  const offer={...target,lang,audience},checked=checkOffer(offer)
  assert.equal(checked.ok,true)
  assert.deepEqual(checked.offer,offer)
  assert.deepEqual(destination({type:'present',offer,unrelated:'removed'}),{type:'present',offer})
  const d=briefData(checked.brief,flat),html=briefPage(checked.brief,flat)
  for(const field of ['title','note','button','role','task','kind'])assert(d[field]?.length)
  assert(!/undefined|<script|何必见戴|兴尽|turns back/.test(html))
  for(const {code,text} of d.items){
    const source=byCode(code)
    assert(source&&text&&source.source.links[0].startsWith('https://'))
    assert(html.includes(source.source.links[0]))
  }
  if(target.story){
    assert.equal(d.items.length,1)
    const entry=byCode(target.story)
    assert.notEqual(d.items[0].text,lang==='en'?entry.en.watch:entry.action)
    assert(!/string of pearls|柳絮|ten households|Huai River|nothing in return|record the strike|第二沸|the edge|hold a fine/i.test(d.items[0].text))
    assert(html.includes(lang==='en'?'Outside guided routes':'切换中英文'))
  }
  if(target.lens)assert(d.items.every(i=>i.code.startsWith('fan.')))
  if(target.route)assert.equal(d.items.length,3)
  tasks.add(d.task);checks++
}
assert.equal(tasks.size,10)
const invalid=[
  null,false,[],{},42,'tea',{route:null},{route:'unknown'},Object.create({story:'boat'}),
  {route:'family',story:'letter'},{scene:'river',route:'history'},{story:'__proto__'},
  {story:'<i>'},{theme:'toString'},{route:'family',lens:'constructor'},
  {route:'family',lens:'<script>'},{story:'tea',lens:'gift'},{route:'history',lens:'freedom'},
  {scene:'snow',prompt:'do not relay'},{story:'boat',audience:['guest']},{stop:'any'},
  {theme:'choice',lang:'fr'},{route:'family',lang:null},{scene:'river',audience:null},
  {scene:'river',events:true},{story:'boat',url:'javascript:void(0)'},JSON.parse('{"route":"history","__proto__":"x"}')
]
for(const offer of invalid){
  assert.equal(checkOffer(offer).ok,false)
  assert.equal(destination({type:'present',offer}),undefined)
}
for(const id of f.routes){
  const event={type:'route-complete',id,scene:'river',mode:'map',count:0}
  assert.deepEqual(destination({type:'route',id}),{type:'route',id})
  assert.deepEqual(publicEvent({...event,line:'do not relay',coordinates:[],lens:'gift'}),event)
}
assert.equal(publicEvent({type:'route-complete',id:'bad',scene:'snow',mode:'3d',count:4}),undefined)
assert.equal(publicEvent({type:'finished',id:'family',scene:'river',mode:'3d',count:5}),undefined)
f.routes.pop();assert.equal(featureList().routes.length,3)
console.log('OK',targets.length,'destinations and lenses,',checks,'catalogue/guide combinations,',invalid.length,'rejections, filtered route events')
