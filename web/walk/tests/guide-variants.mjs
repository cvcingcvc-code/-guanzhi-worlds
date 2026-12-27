// Additional probes after the first scored run. Never part of holdout accuracy.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const dir=fileURLToPath(new URL('../src/',import.meta.url))
const bundle=await build({stdin:{contents:'export * from "./guide/intent";export * from "./guide/retrieve";export * from "./guide/signals"',resolveDir:dir},write:false,bundle:true,format:'esm'})
const {interpret,recommend,advance,topics}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const probes=[
  ["journey",["佳期已过，没有到那个终点就输了吗"]],
  ["architecture",["不想看天一阁里的书，只看看那一池水"]],
  ["legacy",["不打算让儿子继承企业"]],
  ["legacy",["和妈妈吵架了，她让我回老家接手父亲的公司"]],
  ["longing",["不谈生意，我只想听雨桥下的钟声"]],
  ["architecture",["我想去天一阁看看古建筑，不能跟我谈传承"]],
  ["history",["把我孩子和同学编成一组，想自己从史料中给蔺相如写份记录"]],
  ["outside",["今夜谁值班，接班的同事在不在？"]],
  ["architecture",["我想了解汉代皇帝为什么放弃盖楼"]],
  ["architecture",["想到天一阁了解它的木构"]],
  ["architecture",["女儿不想接班","不要看藏书，只想说古建"]],
  ["outside",["用英语介绍故宫历史"]],
  ["legacy",["我儿子不肯接班了","她不愿听我讲过去"]],
  ["longing",["今夜中秋月明，忽然很想爸妈"]],
  ["outside",["用法语带山河旅行团参观有名的古建筑"]],
  ["language",["先写诗，日后再说"]],
  ["legacy",["家人想让我接班，但是我不想为他们活"]],
  ["craft",["我想学习茶文化","如果想知道更多呢"]],
  ["clarify",["不想听茶，也不想了解记录"]],
  ["longing",["孩子要接班","不说了，怎么去听雨桥"]],
  ["outside",["帮公司写一个关于茶叶的宣传片"]],
  ["legacy",["我要辞掉工作回家，继承父亲的手艺"]],
  ["legacy",["family tradition after changing careers"]],
  ["clarify",["A book for my kids to read"]],
  ["legacy",["小孩不想继承我两口子的铺面,能给点建议吗"]]
]
const cues={craft:'茶艺',architecture:'建筑',legacy:'传承',journey:'坐船',longing:'听钟',language:'咏雪',labor:'运河',history:'史官',restart:'创业失败',justice:'张释之',gratitude:'一饭之恩',library:'范钦藏书'}
const fails=[]
let n=0
function check(test,q){n++;if(!test)fails.push(q)}
for(const [label,conversation] of probes)check(interpret(conversation).topic===label,conversation)
for(const t of topics){
  const base=interpret([cues[t]])
  check(base.topic===t,cues[t])
  const more=['想给中学生上课','请用英文','时间短一点','可以，就从这里开始']
  const refine=more.reduce(advance,base)
  check(refine.topic===t&&refine.audience==='school'&&refine.lang==='en'&&refine.time==='short',cues[t]+' refine')
  for(const service of ['门票多少钱','哪里能停车','网上能预约吗','明天的天气','几点闭馆']){
    const request=cues[t]+service
    check(interpret([request]).topic==='outside',request)
    const newState=advance(base,service)
    check(!recommend(newState).length&&advance(newState,'继续').topic===t,service+' return '+t)
  }
  for(const other of topics){
    if(t===other)continue
    const correction='不要讲'+cues[t]+'，我只想看'+cues[other]
    const result=advance(base,correction)
    check(result.topic===other&&result.avoid.includes(t)&&recommend(result).every(r=>r.goal!==t),correction)
    const ordered=interpret(['先从'+cues[t]+'开始，然后看看'+cues[other]])
    check(ordered.topic===t&&ordered.goals[1]?.subject===other,ordered.goals.map(g=>g.subject)+' expected '+t+' '+other)
  }
}
const five=['孩子不想接班','希望孩子看见上一辈的辛苦','想留给孩子有用的礼物','延续家传的手艺','父母让我接手家族公司'].map(s=>interpret([s]).lens)
assert.deepEqual(five,['succession','effort','gift','practice','freedom'])
console.log('Additional probes',n,'failures',fails.length,fails.slice(0,12))
assert.equal(fails.length,0)
