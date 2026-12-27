// Near misses. A family member mentioned as a visitor does not request an inheritance route.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {writeFile,mkdir}from 'node:fs/promises'
import assert from 'node:assert/strict'
const bundle=await build({entryPoints:[fileURLToPath(new URL('../src/guide/intent.ts',import.meta.url))],write:false,bundle:true,format:'esm'})
const {interpret}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const cases=[
  "公司不愿意报销差旅费",
  "会议记录要交给领导",
  "公司没人打扫卫生",
  "家里没人想看书",
  "怎么把公司考勤表交给孩子班主任？",
  "孩子今天把书交给谁了",
  "请把两张票交给父亲",
  "孩子不明白这道数学题",
  "我想给孩子买生日礼物",
  "我希望理解孩子的压力",
  "我女儿画画很努力，想看看古建筑",
  "家里的小孩记得车票放哪里吗",
  "我想让孩子理解张继的诗",
  "我家小孩看见了一艘船，想自己掌橹",
  "孩子辛苦了，带他去听钟",
  "给孩子留下十分钟听钟",
  "我和家人想了解工匠如何建一座桥",
  "孩子们很努力地练习写诗",
  "我想看江南留给后人的建筑",
  "哪个学生来接班长的工作",
  "接班的司机迟到了",
  "孩子今晚来接班，我下夜班",
  "Can you take over the controls?",
  "My son worked hard. Let's walk to the bridge.",
  "An inheritance example in JavaScript",
  "I need help with my family business website",
  "交给孩子一颗糖",
  "我不想谈接班，给我讲讲咏雪。",
  "我孩子不爱看书。",
  "我想去天一阁拍照。",
  "我想了解宁波有什么好吃的。",
  "我不想谈传承，只想看看古建筑。"
]
const results=cases.map((text,id)=>{
 const intent=interpret([text])
 const {topic,lens,goals}=intent
 return {id,text,topic,lens,pass:topic!=='legacy'&&!lens&&!goals.some(g=>g.subject==='legacy')}
})
const failures=results.filter(r=>!r.pass)
if(process.env.OUT){
 await mkdir(process.env.OUT,{recursive:true})
 await writeFile(process.env.OUT+'/contrasts.json',JSON.stringify({count:results.length,correct:results.length-failures.length,results},null,2)+'\n')
}
console.log('Family contrasts',results.length-failures.length,'/',results.length,'failures',failures.map(f=>f.id).join(','))
assert.deepEqual(failures,[])
