import {button,el,line} from './curation/ui'
import {Clock,endings,fields,obstacles,questions,summary,type Mark,type Mode,type Observation} from './observation'

const root=document.getElementById('app')!,paper=document.getElementById('paper-items')!
for(const key of fields){
  const [title,yes,no]=questions[key]
  paper.append(el('p',title+'　□ '+yes+'　□ '+no+'　□ 未观察'))
}
const entries=new Map<number,Observation>()
let sequence=0,clock:Clock|null=null,timer:number|undefined
let mode:Mode='practice',refresh:(()=>void)|undefined
const practice=()=>mode==='practice'
const prompt='请随意逛逛，找一件让你好奇的事。没有标准答案。觉得可以了就告诉我。'
const advice='不采集身份或游戏输入，不录音录像。每场都能随时跳过、停止或撤回。'
const seconds=(ms:number)=>(Math.round(ms/100)/10).toFixed(1)+' 秒'
function block(title:string,sub:string){
  const pane=el('section')
  pane.append(el('h2',title),el('p',sub))
  return pane
}
function checkbox(label:string){
  const tag=el('label'),input=el('input')
  input.type='checkbox'
  input.autocomplete='off'
  tag.append(input,el('span',label))
  return {tag,input}
}
function base(title:string,step:string){
  clearInterval(timer);refresh=undefined
  const h=el('h1',title)
  h.tabIndex=-1
  root.replaceChildren(el('small',(practice()?'演练 · 不计入研究':'正式观察 · 主持人手填')+'　/　'+step,'tab'),h)
  h.focus({preventScroll:true})
  window.scrollTo(0,0)
}
const action=(id:string,label:string,fn:()=>void,kind='')=>{
  const b=button(label,fn,kind);b.id=id;return b
}
function home(){
  clock=null
  base('初游观察簿','本组 '+entries.size+' 场')
  const intro=el('p','请在另一台设备上手动记录。这里与游戏互不相连，刷新或关闭后本组记录消失。','lede')
  const start=block('01　先让对方自由试走','游戏首次可操作时开始计时。只在对方求助时提示。')
  const call=el('blockquote',prompt)
  const auth=checkbox('我已获得项目方授权，说明了用途、范围、保管期限和撤回方式。')
  const consent=checkbox('本场成年参与者已知情并自愿同意。')
  const begin=action('begin',practice()?'开始演练':'开始本场观察',()=>{
    if(!practice()&&(!auth.input.checked||!consent.input.checked))return
    const c=new Clock()
    clock=c;c.resume(performance.now());watch(c)
  },'major')
  if(!practice()){
    const update=()=>{begin.disabled=!auth.input.checked||!consent.input.checked}
    auth.input.onchange=consent.input.onchange=update
    update()
    start.append(el('p',advice,'warn'),auth.tag,consent.tag)
  }
  start.append(call,begin)
  const tools=line(action('sheet','打印空白单',()=>window.print()))
  if(entries.size===0){
    tools.prepend(action('mode',practice()?'切到正式观察':'切回演练',()=>{
      mode=practice()?'study':'practice'
      home()
    }))
  }else tools.prepend(action('results','看本组汇总',results))
  const note=el('details'),copy=document.querySelector('#print-sheet h2 + p')!.textContent!
  note.append(el('summary','主持方法与知情说明'),el('p',copy),
    el('p','首次互动指主动移动、主动转镜、点地引路或打开故事。关闭提示、误触和加载不计。最好使用全新测试会话。'),
    el('p','发现故事后，或满两分钟后，再问是否愿意走完一条主题旅程。不要指定哪条路线。最多观察 12 分钟。'),
    el('p','不记姓名、不抄原话。开放问题只作脱敏纸笔意译。不分享个人试玩账号，不删除原有游玩记录。'))
  root.append(intro,start,tools,note,el('p','仅本页内存 · 不上传记录 · 切换模式需先清空本组','muted'))
}
function discard(){
  if(confirm('撤回本场观察？本场内容将丢弃。'))home()
}
function watch(c:Clock){
  base('自由试走','观察中')
  const card=el('section'),t=el('output'),desc=el('p','','muted')
  t.setAttribute('aria-live','off')
  const first=action('first','首次有效互动',()=>{
    c.mark(performance.now());show()
  },'major')
  const pause=action('pause','暂离停表',()=>{
    const now=performance.now()
    if(c.running)c.pause(now)
    else c.resume(now)
    show()
  })
  const help=action('assist','提示一次',()=>{c.assist();show()})
  const undo=action('undo','暂无可撤销标记',()=>{c.undo();show()},'undo')
  const finish=action('stop','结束并复盘',()=>{
    const elapsed=c.elapsed(performance.now())
    report(c,elapsed)
  },'next')
  const note=el('p','主动移动、转镜、点地引路或打开故事时点首个按钮。求助才提示，每次点一次。')
  const step=el('blockquote',prompt)
  card.append(t,desc,first,line(pause,help),undo,note,step,finish)
  root.append(card,el('p','观察页退到后台将停表，回来需手动继续。有效时间不含暂停。','muted'),action('discard','撤回本场',discard,'danger'))
  function show(){
    if(c!==clock)return
    const ms=c.elapsed(performance.now())
    t.textContent=seconds(ms)
    undo.disabled=!c.previous
    undo.textContent=c.previous==='first'?'撤销首动标记':c.previous==='assist'?'撤销一次提示':'暂无可撤销标记'
    desc.textContent=(c.running?(ms>30000?'已过 30 秒':'前 30 秒'):'已暂停')+'　·　提示 '+c.help+' 次'
    first.disabled=c.first!==null||!c.running
    first.textContent=c.first===null?'首次有效互动':'首动 '+seconds(c.first)+(c.prompted?' · 提示后':' · 自主')
    pause.textContent=c.running?'暂离停表':'继续计时'
    help.disabled=!c.running
    step.textContent=ms>=720000?'已到建议时限，请结束并复盘。':ms>=120000?'如尚未邀请，请问是否愿意完成一条自选旅程。':'发现故事后，再问是否愿意试完一条自选旅程。'
  }
  show();refresh=show;timer=window.setInterval(show,100)
}
function report(c:Clock,elapsed:number){
  base('这一程如何','口头回访')
  const head=el('p','有效 '+seconds(elapsed)+'　·　'+(c.first===null?'未见首动':'首动 '+seconds(c.first))+'　·　提示 '+c.help+' 次','lede')
  const end=el('select')
  end.id='endpoint'
  end.add(new Option('请选择完成或停止处',''))
  endings.forEach((v,i)=>end.add(new Option(v,String(i))))
  const label=el('label','终点'),stage=block('02　停在哪里','从自选旅程进入第三站回顾，才记作走完全程。')
  label.className='stack'
  label.append(end)
  stage.append(label)
  const group=el('fieldset'),blocks=new Set<number>()
  group.className='obstacles'
  group.append(el('legend','遇到的困难 · 可多选'))
  obstacles.forEach((name,i)=>{
    const {tag,input}=checkbox(name)
    input.onchange=()=>{if(input.checked)blocks.add(i);else blocks.delete(i)}
    group.append(tag)
  })
  stage.append(group)
  const recall=block('03　请对方讲一讲','记得哪段故事？哪一处来自书里，哪一处由你决定？不想回答可跳过。')
  const answers={} as Record<typeof fields[number],Mark>
  fields.forEach(key=>{
    const [q,y,n]=questions[key],set=el('fieldset')
    set.append(el('legend',q))
    answers[key]='skip'
    for(const item of ['yes','no','skip'] as const){
      const {tag,input}=checkbox({yes:y,no:n,skip:'未观察'}[item])
      input.type='radio';input.name=key;input.value=item;input.checked=item==='skip'
      input.onchange=()=>answers[key]=item
      set.append(tag)
    }
    recall.append(set)
  })
  const save=action('record','记入本组',()=>{
    if(!end.value||clock!==c)return
    const {first,help,prompted,breaks}=c
    entries.set(++sequence,{first,help,prompted,breaks,elapsed,end:Number(end.value),blocks:[...blocks],answers})
    clock=null;results()
  },'major')
  save.disabled=true
  end.onchange=()=>save.disabled=!end.value
  root.append(head,stage,recall,el('blockquote','哪一步最意外？想改变什么？只在纸单上匿名意译。'),save,action('discard','撤回本场',discard,'danger'))
}
function results(){
  if(!entries.size)return home()
  const r=summary([...entries.values()],mode)
  base('本组汇总',r.n+' 场')
  const duration=(seconds:number|null)=>seconds===null?'未观察':seconds.toFixed(1)+' 秒'
  const panel=block('观察 '+r.n+' 场　/　完成 '+r.complete+' 场',r.scope)
  const dl=el('dl')
  for(const [name,val] of [
    ['30 秒内首动',r.within30s],['其中未提示',r.independentWithin30s],['未见首动',r.noFirst],['首动前提示过',r.demonstratedBeforeFirst],
    ['提示至少两次',r.repeatHelp],['有暂停',r.interrupted],['首动中位数',duration(r.firstMedian)],['有效时长中位数',duration(r.elapsedMedian)]
  ] as const)dl.append(el('dt',name),el('dd',String(val)))
  panel.append(dl)
  for(const [title,list] of [['终点',r.endpoints],['困难 · 多选',r.friction]] as const){
    panel.append(el('h3',title),el('p',list.filter(l=>l.count).map(l=>l.label+' '+l.count).join('　')||'无标记'))
  }
  const table=el('table')
  const columns=el('tr')
  for(const s of ['观察','是','否','缺'])columns.append(el('th',s))
  table.append(columns)
  for(const row of r.answers){
    const tr=el('tr')
    for(const val of [row.item,row.yes,row.no,row.unobserved])tr.append(el('td',String(val)))
    table.append(tr)
  }
  panel.append(table,el('small','缺为未观察。首动中位数仅计发生过首动的场次。'))
  const save=action('export','导出汇总',()=>{
    const blob=new Blob([JSON.stringify(r,null,2)],{type:'application/json'})
    const a=el('a')
    a.href=URL.createObjectURL(blob)
    a.download='wenjing-'+mode+'-summary.json';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),60000)
    status.textContent='已请求本机保存。若有撤回，请同步删除已导出的旧副本。'
  })
  const status=el('p','仅限内部复盘。小样本可能指向个人，请勿外传。','muted')
  status.role='status'
  const drop=el('details')
  drop.append(el('summary','撤回场次与清空'),el('p','删除后需另行销毁相关纸单和已下载的旧汇总。'))
  for(const id of entries.keys())drop.append(action('remove-'+id,'撤回第 '+id+' 场',()=>{
    if(confirm('确认撤回第 '+id+' 场？')){entries.delete(id);results()}
  }))
  drop.append(action('clear','清空本组',()=>{
    if(confirm('确认永久清空本页全部观察？')){entries.clear();sequence=0;home()}
  },'danger'))
  root.append(el('p',r.source,'lede'),panel,line(action('next','下一场',home,'next'),save),status,drop)
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&refresh&&clock){clock.pause(performance.now());refresh()}
})
window.addEventListener('pagehide',()=>{
  clearInterval(timer);refresh=undefined;clock=null;entries.clear();sequence=0
})
window.addEventListener('pageshow',event=>{
  if(event.persisted&&window.top===window.self){mode='practice';home()}
})
window.addEventListener('beforeunload',event=>{
  if(clock||entries.size){event.preventDefault();event.returnValue=true}
})
if(window.top===window.self)home()
else root.textContent='请在独立的主持人页面打开观察簿。'
