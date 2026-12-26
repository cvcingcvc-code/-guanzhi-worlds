import {byCode} from '../archive/knowledge'
import {findPin} from '../places'
import {mechanics,type Stop,type Language,type Copy} from './schema'
import {field,button,pick,note,el,line} from './ui'

export function paragraphs(stop:Stop,lang:Language,part:string,update:()=>void){
  const fields=el('div','','copy'),copy=stop[lang]
  const add=(key:keyof Copy,name:string,n:number,tip='')=>{
    const box=field(copy,key,name,n,update,tip)
    box.firstElementChild!.setAttribute('lang',lang)
    fields.append(box)
  }
  if(part==='story'){
    add('title','故事名',1)
    add('voice','讲给来访者',5,'讲述与原文分开。留出停顿，请听者看一眼周围。')
    add('look','到场先观察',2)
    add('reflect','离开前想一想',2)
  }else{
    fields.append(pick('task','玩法 · 中英文共用',mechanics,stop.task,k=>{stop.task=k;update()}),
      note('立场不分对错。辨据要能从引文验证。排次按先点哪一项给反馈。'))
    add('question','给来访者的问题',2)
    add('a','甲项',1);add('replyA','选择甲或先点甲的反馈',2)
    add('b','乙项',1);add('replyB','选择乙或先点乙的反馈',2)
  }
  return fields
}
export function sources(stop:Stop,update:()=>void,replace:()=>void){
  const d=el('div','','copy'),s=stop.source,k=byCode(s.code)
  if(k){
    const block=el('div','','cite')
    block.append(el('small',s.kind+' · '+k.source.format+' · 机核待审'),el('blockquote',s.quote),
      el('strong',s.title),el('p',s.edition),note(s.limit),note(s.rights))
    const links=s.links.map((url,i)=>{
      const a=el('a','核对原文'+(s.links.length>1?' '+(i+1):'')+' ↗')
      a.href=url;a.target='_blank';a.rel='noopener noreferrer'
      return a
    })
    const graph=el('a','查看图谱 ↗')
    graph.href='./graph.html?entry='+k.id;graph.target='_blank';graph.rel='noopener noreferrer'
    block.append(line(...links,graph))
    d.append(block)
  }else{
    d.append(note('自录资料 · 待核。地址只作文字保存，系统不联网查证。请勿输入未获许可的长文、内部地址或个人信息。'),
      field(s,'title','作者、书名与篇卷',1,update),field(s,'edition','版本与页码或行次',1,update),
      field(s,'kind','内容类别',1,update),field(s,'quote','逐字摘引',3,update))
    s.links.forEach((_,i)=>d.append(field(s.links,i,'HTTPS 出处地址 '+(i+1),2,update)))
    d.append(field(s,'limit','解读边界',2,update),field(s,'rights','权属和许可范围',2,update))
  }
  const index=stop.index
  d.append(button('更换资料',replace,'subtle'),el('h3','本篇的关联索引'),note('仅在本方案内使用。按顿号分隔，未知信息请标明待核。'),
    line(field(index,'people','相关人物',1,update),field(index,'period','时期',1,update)),
    field(index,'relation','关系与依据',2,update),field(index,'event','事件',1,update),field(index,'place','文中地点',1,update),
    field(index,'objects','关联物件',1,update),field(index,'theme','文化主题',1,update))
  return d
}
export function proof(stop:Stop,lang:Language,i:number){
  const e=el('article','','reading'),p=findPin(stop.spot.pin)!,c=stop[lang],s=stop.source
  const pic=el('div','第 '+(i+1)+' 站　·　'+p.name,'pic '+p.land+' '+p.id)
  const part=el('div','','read-copy')
  part.lang=lang
  part.append(el('h2',c.title),el('p',c.look),el('h3',lang==='en'?'Listen':'听讲'),el('p',c.voice),
    el('blockquote',s.quote),note(s.title+'　'+s.edition),
    el('h3',c.question),el('p','A　'+c.a),note(c.replyA),el('p','B　'+c.b),note(c.replyB),el('h3',lang==='en'?'Take away':'带走一问'),el('p',c.reflect))
  e.append(pic,part)
  return e
}
