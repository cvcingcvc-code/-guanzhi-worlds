/** Host enters marks on a separate device. No game hooks, identifiers or storage. */
export type Mode='practice'|'study'
export const questions={
  start:['初见时知道怎么操作吗','能独立起步','需要指引'],
  discover:['能独立发现故事吗','自主发现','未独立发现'],
  willing:['愿意试一条完整旅程吗','愿意','不愿意'],
  recall:['能复述一条文化内容吗','能复述','还说不清'],
  source:['能分清书中记载和创作吗','举例分清','有混淆'],
  keep:['愿意保存自己的行记吗','愿意','不愿意'],
  again:['愿意再探索吗','愿意','不愿意']
} as const
export const endings=['走完全程','停在入口','停在移动','停在找故事','停在文化互动','停在对读','停在转场','停在制笺','自主结束','设备或网络中断']
export const obstacles=['移动','镜头','找路','标记','阅读','操作','转场','制笺','性能','其他']
export type Field=keyof typeof questions
export const fields=Object.keys(questions) as Field[]
export type Mark='yes'|'no'|'skip'
export interface Observation {
  elapsed:number
  first:number|null
  help:number
  prompted:boolean
  breaks:number
  end:number
  blocks:number[]
  answers:Record<Field,Mark>
}

export class Clock {
  private since:number|null=null
  private accrued=0
  private edits:('first'|'assist')[]=[]
  get previous(){return this.edits.at(-1)}
  first:number|null=null
  help=0
  prompted=false
  breaks=0
  get running(){return this.since!==null}
  elapsed(now:number){return this.accrued+(this.since===null?0:Math.max(0,now-this.since))}
  resume(now:number){if(!this.running)this.since=now}
  pause(now:number){
    if(this.running){
      this.accrued=this.elapsed(now);this.since=null;this.breaks++
    }
  }
  mark(now:number){
    if(!this.running||this.first!==null)return
    this.edits.push('first');this.first=this.elapsed(now)
  }
  assist(){
    if(!this.running)return
    this.edits.push('assist');this.help++
    if(this.first===null)this.prompted=true
  }
  undo(){
    const last=this.edits.pop()
    if(last==='first')this.first=null
    if(last==='assist'&&--this.help===0)this.prompted=false
  }
}
export function summary(rows:Observation[],mode:Mode){
  const count=(test:(r:Observation)=>boolean)=>rows.filter(test).length
  const independent=count(r=>r.first!==null&&r.first<=30000&&!r.prompted)
  const median=(samples:number[])=>{
    if(!samples.length)return null
    const t=samples.slice().sort((a,b)=>a-b),mid=Math.floor(t.length/2)
    return Math.round((t.length%2?t[mid]:(t[mid]+t[mid-1])/2)/100)/10
  }
  return {
    format:'wenjing-observation/1',
    source:mode==='practice'?'演练 · 不计入研究':'主持人手填 · 已逐场确认同意，未独立核验',
    scope:'自由探索后邀请自选旅程。仅汇总本组，不代表总体。时间为有效观察秒数，阈值按未取整数值判断。',
    n:rows.length,within30s:count(r=>r.first!==null&&r.first<=30000),
    independentWithin30s:independent,noFirst:count(r=>r.first===null),
    demonstratedBeforeFirst:count(r=>r.prompted),repeatHelp:count(r=>r.help>=2),
    firstMedian:median(rows.flatMap(r=>r.first===null?[]:[r.first])),
    elapsedMedian:median(rows.map(r=>r.elapsed)),interrupted:count(r=>r.breaks>0),
    complete:count(r=>r.end===0),
    answers:fields.map(k=>({item:questions[k][0],yes:count(r=>r.answers[k]==='yes'),no:count(r=>r.answers[k]==='no'),unobserved:count(r=>r.answers[k]==='skip')})),
    endpoints:endings.map((label,i)=>({label,count:count(r=>r.end===i)})),
    friction:obstacles.map((label,i)=>({label,count:count(r=>r.blocks.includes(i))})),
  }
}
