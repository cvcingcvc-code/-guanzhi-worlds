import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {writeFile,mkdir} from 'node:fs/promises'
const dir=fileURLToPath(new URL('../src/',import.meta.url))
const bundle=await build({stdin:{contents:'export * from "./guide/intent"; export * from "./guide/retrieve"',resolveDir:dir},write:false,bundle:true,format:'esm'})
const {interpret,recommend,advance,adjust}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const rows=[]
const fixture={
  library:['范钦的藏书楼','Tianyi Ge'],architecture:['承霁殿','the timber building'],
  history:['东廊','Mianchi'],craft:['茶寮','the tea house'],language:['照雪梅','the snow garden'],
  longing:['寒山寺钟声','the bell tower'],journey:['乌篷渡','the boat']
}
const zh=['寄存背包','怎么坐车','买门票','能约摄影师吗','附近停车费贵吗','今天几点关门']
const en=['Where are the lockers near','What are the opening hours of','How much is a ticket for','Where can we eat near']
for(const [subject,[name,place]] of Object.entries(fixture)){
  const state=interpret([name])
  assert.equal(state.topic,subject)
  for(const s of [...zh.flatMap(q=>[name+q,name+'，'+q]),...en.map(q=>q+' '+place+'?')]){
    const limit=interpret([s])
    const follow=advance(state,s)
    const next=advance(follow,'继续')
    rows.push({name:s,ok:limit.topic==='outside'&&!recommend(limit).length&&!!limit.boundary&&follow.topic==='outside'&&!recommend(follow).length&&next.topic===subject})
  }
  for(const q of zh){
    const dual=interpret(['我想了解'+name+'的故事，也想问'+q])
    const denial=interpret(['不用'+q+'，我只想了解'+name])
    rows.push({name:subject+q,ok:dual.topic===subject&&dual.boundary==='partial'&&denial.topic===subject&&!denial.boundary})
  }
  for(const [chosen,first,second] of [['zh','用中文','make it shorter please'],['en','in English','简单一点']]){
    const reply=advance(advance(state,first),second)
    rows.push({name:subject+first+second,ok:reply.topic===subject&&reply.lang===chosen&&reply.time==='short'})
  }
  for(const format of ['简单些，英文就好','短一点，改用英文','英文，讲两分钟','make it shorter please','briefly in english']){
    const change=advance(state,format)
    rows.push({name:subject+format,ok:change.topic===subject&&change.time==='short'&&change.lang==='en'})
  }
}
for(const [topic,...turns] of [
  ['legacy','这间老铺的招牌还能交给谁'],
  ['legacy','孙子说他没打算回乡接管'],
  ['legacy','我不准备回来接班了'],
  ['craft','不计划看藏书，改读茶经'],
  ['architecture','今天没打算逛天一阁，想看大殿的柱础'],
  ['language','我们不准备去饮茶了，改去咏漫天大雪'],
  ['journey','雪后访友，先听说书人的那一段'],
  ['legacy','我父亲的事业谁来接班','他离开了家乡'],
  ['longing','父亲没找到接班人','现在只想说离开家乡的思念'],
  ['longing','女儿不想接班','她在外地想念母亲'],
  ['architecture','我叔叔买了一栋店铺','我对古建筑感兴趣'],
  ['language','我想和孩子试试打比方','换个地点，去咏雪'],
  ['history','问问渑池的事','想在屋里休息一下','请换英文'],
  ['craft','When does the water boil for tea?'],
  ['gratitude','想用一件礼物报答当年救我命的陌生人'],
  ['labor','Could we discuss the people who built a waterway?'],
  ['journey','走了很远才到朋友家，立马原路返回，值得么'],
  ['justice','法律遇上人情还能坚守底线吗'],
  ['restart','工作室经营不下去，想试试别的出路'],
  ['library','没有时间听茶经，只想了解一本藏书的来历'],
  ['outside','帮我找个律师起草协议'],
  ['outside','请给我一份公司营业时间安排表'],
  ['outside','Where can I park near Tianyi Ge?']
]){
  const s=interpret(turns)
  rows.push({name:turns.join(' / '),ok:s.topic===topic,expect:topic,actual:s.topic})
}
for(const s of ['孩子不想回来接手这项作业','母亲把家里的钥匙落在门口','老师想让女儿回家接手拍摄任务','寒山寺寄存行李','我忘带公司钥匙了']){
  rows.push({name:s,ok:interpret([s]).topic!=='legacy'})
}
for(const word of ['一点','些','短','briefly ','一点点','请给我','给我','一','改用']){
  const full=('短'+word.repeat(240)).slice(0,238)+'茶'
  assert.equal(adjust(full),false)
  rows.push({name:'mixed content '+word,ok:interpret([full]).topic==='craft'})
}
const miss=rows.filter(r=>!r.ok)
console.log('Transfer contrasts',rows.length-miss.length,'/',rows.length)
if(process.env.OUT){
  await mkdir(process.env.OUT,{recursive:true})
  await writeFile(process.env.OUT+'/transfer-contrasts.json',JSON.stringify({total:rows.length,miss}))
}
assert.deepEqual(miss,[])
