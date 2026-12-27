import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {join} from 'node:path'
const result=await build({
  stdin:{contents:"export * from './places';export * from './stories';export * from './practice';export * from './petition';export * from './culture';export {account} from './bridge-note';export {excerpts} from './canal-note'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},
  format:'esm',bundle:true,write:false
})
const src='data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64')
const {allPins,stories,walkable,landmarks,studyQuotes,notes,passages,scrollText,mountainReading,account,excerpts}=await import(src)
assert.equal(passages.length,3)
assert.equal(scrollText,passages.map(p=>p.text).join('').replace(/[，。]/g,''))
assert.deepEqual(Object.keys(notes).sort(),allPins.map(p=>p.id).sort())
assert.equal(allPins.length,10)
assert.equal(landmarks.river.length,5);assert.equal(landmarks.snow.length,5)
assert.equal(new Set(allPins.map(s=>s.token)).size,10)
assert.deepEqual(new Set(allPins.map(s=>s.id)),new Set(Object.keys(stories)))
const path=process.env.KANRIPO
const normalized=t=>t.replace(/<pb:[^>]+>/g,'').normalize('NFKC').replace(/[^\p{Script=Han}]/gu,'')
  .replace(/[乗]/g,'乘').replace(/興/g,'兴').replace(/盡/g,'尽').replace(/見/g,'见')
  .replace(/魚/g,'鱼').replace(/聲/g,'声').replace(/為/g,'为').replace(/緣/g,'缘').replace(/邉/g,'边').replace(/湧/g,'涌')
  .replace(/連/g,'连').replace(/蘇/g,'苏').replace(/鐘/g,'钟').replace(/開/g,'开').replace(/濟/g,'济').replace(/於/g,'于')
  .replace(/孫/g,'孙').replace(/進/g,'进').replace(/豈/g,'岂').replace(/報/g,'报').replace(/與/g,'与')
  .replace(/顧/g,'顾').replace(/趙/g,'赵').replace(/書/g,'书').replace(/擊/g,'击').replace(/缻/g,'缶')
  .replace(/產/g,'产').replace(/宮/g,'宫').replace(/恥/g,'耻').replace(/臺/g,'台').replace(/雖/g,'虽')
  .replace(/復/g,'复').replace(/過/g,'过').replace(/無/g,'无').replace(/鹽/g,'盐').replace(/擬/g,'拟').replace(/栁/g,'柳').replace(/風/g,'风').replace(/騰/g,'腾').replace(/華/g,'华')
  .replace(/齊/g,'齐').replace(/稱/g,'称').replace(/當/g,'当').replace(/傷/g,'伤').replace(/屬/g,'属')
  .replace(/諸/g,'诸').replace(/盌/g,'碗').replace(/餑/g,'饽').replace(/湯/g,'汤')
  .replace(/願/g,'愿').replace(/馬/g,'马').replace(/敗/g,'败').replace(/沒/g,'没').replace(/贖/g,'赎')
let lines=0
assert(!stories.catkin.links.includes(mountainReading.passage))
assert(stories.boat.turn.includes('造门不前而返'))
assert(!stories.boat.turn.includes('没敲'))
for(const [key,link] of [['passage',mountainReading.passage],['authors',mountainReading.authors]]){
  const match=link.match(/^https:\/\/github\.com\/kanripo\/KR3h0018\/blob\/([a-f0-9]{40})\/KR3h0018_000\.txt#L(\d+)-L(\d+)$/)
  assert(match)
  if(!path)continue
  const {execFileSync}=await import('node:child_process')
  const text=execFileSync('git',['-C',join(path,'KR3h0018'),'show',match[1]+':KR3h0018_000.txt'],{encoding:'utf8'})
  const part=text.split('\n').slice(+match[2]-1,+match[3])
  assert.equal(part.length,+match[3]-+match[2]+1)
  const raw=normalized(part.join(''))
  if(key==='passage')assert(raw.replace(/[逺遠]/g,'远').replace(/數/g,'数').replace(/異/g,'异').replace(/謂/g,'谓')
    .includes(normalized(mountainReading.quote)),'quoted words in Shan Shui Xun')
  else assert(raw.includes('郭思')&&raw.includes('思父熙')&&raw.includes('皆熙之詞而思为之注'))
  console.log('OK supplementary reading',key,part.length,'lines')
}
for(const s of allPins){
  const tale=stories[s.id],note=notes[s.id]
  for(const key of ['object','people','where','event','theme','reading','question'])assert(note[key]?.trim())
  assert.equal(note.frames.length,2)
  for(const f of note.frames){
    assert(f.name&&f.cue)
    assert([...f.from,...f.aim,f.fov].every(Number.isFinite))
  }
  assert(walkable(s.land,s.pos.x,s.pos.z))
  assert(tale.book&&tale.genre&&tale.note&&tale.observe&&tale.turn&&tale.lead&&tale.period)
  assert(tale.links.length>=1)
  assert([0,1].includes(tale.key))
  assert.equal(new Set(tale.answers).size,2)
  assert(tale.answers[tale.key])
  assert((await readFile(new URL('../../walk-dist/art/'+tale.art+'.webp',import.meta.url))).length>0)
  let primary=''
  for(const link of tale.links){
    const ref=link.match(/^https:\/\/github\.com\/kanripo\/(KR\w{6})\/blob\/([0-9a-f]{40})\/(\1_\d+\.txt)#L(\d+)-L(\d+)$/)
    assert(ref,link)
    const [,id,commit,book,a,b]=ref
    assert(Number(a)>0&&Number(b)>=Number(a))
    if(path){
      const {execFileSync}=await import('node:child_process')
      const text=execFileSync('git',['-C',join(path,id),'show',commit+':'+book],{maxBuffer:20e6,encoding:'utf8'})
      const block=text.split('\n').slice(+a-1,+b)
      assert.equal(block.length,+b-+a+1)
      primary+=block.join('');lines+=block.length
    }
  }
  if(path&&s.id==='boat')assert(normalized(primary).includes('造門不前而返'))
  if(path&&s.id==='canal'){
    const lines=Object.values(excerpts).map(normalized)
    assert.equal(new Set(lines).size,2)
    for(const phrase of lines)assert(phrase.length>=8&&normalized(primary).includes(phrase),'continuous text from the Book of Sui')
    console.log('OK canal bench',lines.length,'excerpts',lines.join(' / '))
  }
  if(path&&s.id==='law'){
    const lines=Object.values(account).map(x=>normalized(x[2]))
    assert.equal(new Set(lines).size,2)
    for(const phrase of lines)assert(phrase.length>=8&&normalized(primary).includes(phrase),'unbroken testimony in Zhang Shizhi')
    console.log('OK bridge study',lines.length,'excerpts',lines.join(' / '))
  }
  if(path&&s.id==='letter'){
    assert(normalized(primary).includes(normalized(scrollText)),'in-world text must be continuous in the pinned Shiji')
    console.log('OK petition',passages.length,'passages',scrollText.length,'characters')
  }
  if(path)for(const phrase of [...tale.quote.split('……'),...studyQuotes[s.id]||[]])assert(normalized(primary).includes(normalized(phrase)),s.id+' '+phrase)
}
assert.deepEqual(Object.keys(studyQuotes).sort(),['catkin','drum','tea'])
assert.equal(studyQuotes.catkin.length,2)
console.log('OK study excerpts',Object.values(studyQuotes).flat().length,'stories',allPins.length,'references',Object.values(stories).reduce((n,t)=>n+t.links.length,0),
  path?'verified excerpts against '+lines+' lines of the pinned sources':'metadata only (set KANRIPO to check excerpts)')
