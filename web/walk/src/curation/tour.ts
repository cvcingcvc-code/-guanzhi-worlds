import {states,Invalid,sheet,type Stop,type Language} from './schema'
import {parseRef,read,reference,type Edition} from './archive'
import {Itinerary,type Side,ordered} from './session'
import {el,button} from './ui'
import {findPin,lands,type Landmark} from '../places'
import type {Walker} from '../navigation'
import {byCode} from '../archive/knowledge'
import {icon} from '../icons'

type Host={
  show:(content:HTMLElement)=>void
  close:()=>void
  walker:()=>Walker
  flat:()=>boolean
  walk:(pin:Landmark)=>void
  rewind:()=>void
  cancel:()=>void
}
const get=(id:string)=>document.getElementById(id)!
const foot=(...elements:HTMLElement[])=>{
  const row=el('div','','foot-actions');row.append(...elements);return row
}
const tap=(key:string,text:string,fn:()=>void,style='primary')=>{
  const b=button(text,fn,style);b.dataset.tour=key;return b
}
const action=(key:string,text:string)=>{
  const b=el('button',text,'secondary')
  b.dataset.do=key
  return b
}
function external(url:string,text:string){
  const a=el('a',text)
  a.href=url;a.target='_blank';a.rel='noopener noreferrer'
  return a
}
function picked(s:Stop,side:Side,lang:Language){
  const c=s[lang]
  return c[side]+(ordered(s)?' → '+c[side==='a'?'b':'a']:'')
}
function styling(){
  return new Promise<void>((resolve,reject)=>{
    const css=el('link')
    css.rel='stylesheet';css.href='./exhibit.css'
    css.onload=()=>resolve()
    css.onerror=()=>reject(new Error('style unavailable'))
    document.head.append(css)
  })
}
export async function prepare(key:string,host:Host){
  try{
    if(window.self!==window.top)throw new Invalid('本机稿只允许在独立页面试走。')
    if(key==='water'){
      const [{water}]=await Promise.all([import('./sample'),styling()])
      return new Tour({id:'',rev:0,data:sheet(water()),date:0},host)
    }
    const {id,rev}=parseRef(key)
    const [edition]=await Promise.all([read(id,rev),styling()])
    return new Tour(edition,host)
  }catch(e){
    const msg=e instanceof Invalid?e.message:'工作台或资料未能载入。请检查网络与本机版本库。'
    const fallback=get('entry-retry')
    get('game').hidden=true
    const back=el('a','回到策展工作台')
    back.href='./curate.html'
    fallback.dataset.local='true'
    fallback.replaceChildren(el('h2','暂时无法试走'),el('p',msg),back)
    fallback.hidden=false
  }
}

// The preview has no publication API. It consumes one immutable local edition,
// never sends a participant's choice to the host, and owns no player saves.
export class Tour{
  readonly route:Itinerary
  private lang:Language='zh'
  private step:'look'|'task'='look'
  private status=''
  private get label(){return this.v.rev?'本机试走 · 第 '+this.v.rev+' 版':'样稿试走 · 待核'}
  private get en(){return this.lang==='en'}
  get pin(){return this.route.pin}
  get done(){return this.route.done}
  ready(){return this.route.reached(this.host.walker())}
  constructor(private v:Edition,private host:Host){
    this.route=new Itinerary(v.data)
    const game=get('game')
    game.dataset.preview=String(v.rev)
    const select=game.querySelector<HTMLElement>('.world-select')!
    select.title='本机试走 · 查看路线与返回工作台'
    select.setAttribute('aria-label',select.title)
    select.querySelector('small')!.textContent=this.label
    const book=get('book')
    book.title='本次试走记录'
    book.setAttribute('aria-label',book.title)
    const nav=game.querySelector('#head nav')!
    const mode=nav.querySelector<HTMLElement>('[data-do=atlas]')!
    mode.title='试走路线与模式';mode.setAttribute('aria-label',mode.title)
    const edit=nav.querySelector<HTMLElement>('[data-do=options]')!
    edit.title=v.rev?'返回工作台':'返回交付册';edit.setAttribute('aria-label',edit.title)
    edit.textContent='返回'
    get('lead').dataset.do='tour-route'
    get('compass').hidden=true
    document.title='本机试走 · 观止山河'
  }
  hud(){
    const {route:r}=this
    const key=String(r.answers.length)
    const lead=get('lead')
    lead.hidden=false
    if(key===this.status)return
    this.status=key
    get('game').dataset.station=key
    get('counter').textContent=key+'/'+r.total
    lead.innerHTML=icon(r.done?'journal':'route')
    lead.append(document.createTextNode(r.done?'试走完成 · 回看':(r.index+1)+' / '+r.total+' · '+r.pin.name))
    lead.setAttribute('aria-label',r.done?'回看试走记录':'本机试走路线，当前第 '+(r.index+1)+' 站，'+r.pin.name)
  }
  private edit(){
    const a=el('a',this.v.rev?'回工作台':'回交付册','secondary')
    a.href=this.v.rev?'./curate.html#edit='+reference(this.v.id,this.v.rev):'./packet.html'
    return a
  }
  private frame(stage:string,title:string,refresh:()=>void){
    const wrap=el('section','','tour')
    wrap.dataset.stage=stage
    const h=el('h2',title)
    h.id='heading';h.lang=this.lang
    const en=tap('lang',this.en?'中文':'EN',()=>{this.lang=this.en?'zh':'en';refresh()},'switch-language')
    en.setAttribute('aria-label',this.en?'切回中文':'Read in English')
    const meta=el('div','','tour-meta')
    meta.append(el('span',this.label),en)
    wrap.append(meta,h)
    return wrap
  }
  private returnToDesk(){
    const x=this.frame('exit',this.v.rev?'回到编辑稿？':'回到试点交付册？',()=>this.returnToDesk())
    x.append(el('p',this.v.rev?'本次选择只留在这次试走中。返回工作台可继续改第 '+this.v.rev+' 版，已保存的稿件不会丢失。':'本次选择只留在这次试走中，返回后可查看带队页、观察单和出处。'),
      foot(tap('stay','继续试走',this.host.close),this.edit()))
    this.host.show(x)
  }
  intro(){
    const {route:r,v:{data:d}}=this
    const x=this.frame('route',this.en?d.english:d.title,()=>this.intro())
    const stops=el('ol','','tour-order')
    d.stops.forEach((s,i)=>{
      const li=el('li')
      li.dataset.here=String(i===r.index&&!r.done)
      li.append(el('small',i<r.answers.length?'✓':String(i+1).padStart(2,'0')),el('strong',s[this.lang].title),el('span',r.pins[i].name))
      stops.append(li)
    })
    const paper=this.host.flat()
    x.append(el('p',this.en?d.objective:d.goal),stops,
      el('p',(paper?'轻量游览图':'三维漫游')+'　·　'+states[d.state]+'　·　虚构借景','caption'),
      el('p',this.en?'Walk or follow the marker. Open the story on arrival. This private rehearsal is not part of your journal.':'可自由走，也可自动引路。到场点旗标读故事，摇杆或方向键可接管。试走不写入个人行记。','guide-tip'),
      foot(this.edit(),tap('begin',r.done?'回看试走':this.ready()?'读这一站':'前往'+r.pin.name,()=>this.next())),
      foot(action(paper?'three':'flat',paper?'试用三维漫游':'切换轻量图'),tap('record','看试走记录',()=>this.ledger(),'secondary')))
    this.host.show(x)
  }
  private next(){
    if(this.done){this.ledger();return}
    if(this.ready()){this.scene();return}
    this.host.walk(this.pin)
  }
  activate(){
    if(this.host.walker().route.length){this.host.cancel();return}
    this.next()
  }
  handle(name:string){
    if(['close','cancel','sound','eyes','fullscreen','flat','three','zoom-reset'].includes(name))return false
    if(name==='tour-route'||name==='worlds'||name==='atlas')this.done?this.ledger():this.intro()
    if(name==='journal')this.ledger()
    if(name==='options')this.returnToDesk()
    if(name==='interact')this.activate()
    return true
  }
  private scene(){
    if(!this.ready())return
    const r=this.route,c=r.current[this.lang]
    const screen=r.trial?'compare':this.step
    const x=this.frame(screen,c.title,()=>this.scene())
    x.append(el('p',(r.index+1)+' / '+r.total+'　'+lands[r.pin.land].label+' · '+r.pin.name+'　/　'+(this.host.flat()?'轻量图':'三维'),'caption place'))
    if(screen==='look'){
      x.append(el('h3',this.en?'First, look around':'先看一眼'),el('p',c.look,'observe'),
        foot(tap('look-back','回现场观察',this.host.close,'secondary'),tap('observed',this.en?'I’m ready':'看好了，听故事',()=>{this.step='task';this.scene()})))
    }else if(screen==='task'){
      x.append(el('p',c.voice),el('h3',c.question))
      if(r.current.task!=='open')x.append(el('blockquote',r.current.source.quote),el('p',r.current.source.title,'caption'))
      x.append(el('p',r.order?(this.en?'Tap both phrases in order.':'依次轻点两项排出先后。'):r.current.task==='open'?(this.en?'Both viewpoints are welcome.':'两种立场都可以。'):(this.en?'Pick the answer supported by the text.':'选择引文能支持的一项。'),'caption'))
      const choices:Side[]=r.index%2===0?['b','a']:['a','b']
      for(const k of choices){
        const b=tap(k,c[k],()=>{
          r.select(k)
          if(r.trial)this.scene()
          else{
            b.disabled=true;b.setAttribute('aria-pressed','true')
            b.prepend(el('b','1'))
            x.querySelector<HTMLButtonElement>('[data-tour="'+(k==='a'?'b':'a')+'"]')?.focus({preventScroll:true})
          }
        },'choose-answer')
        if(r.picked===k){b.prepend(el('b','1'));b.disabled=true;b.setAttribute('aria-pressed','true')}
        x.append(b)
      }
      x.append(tap('back',this.en?'Revisit the prompt':'重看观察任务',()=>{r.retry();this.step='look';this.scene()},'secondary'))
    }else if(r.trial){
      const s=r.current.source,ok=r.valid
      x.dataset.allow=String(ok)
      x.append(el('p',picked(r.current,r.trial,this.lang),'observe'),el('p',r.trial==='a'?c.replyA:c.replyB),
        el('blockquote',s.quote),el('strong',s.title,'book-line'),el('p',s.edition+'　·　'+s.kind,'caption'))
      const detail=el('details')
      detail.append(el('summary','解读边界与出处'),el('p',s.limit),el('p',s.rights,'caption'))
      const k=byCode(s.code)
      if(k){
        k.source.links.forEach((url,i)=>detail.append(external(url,'核对原文 '+(i+1)+' ↗')))
        detail.append(external('./graph.html?entry='+k.id,'图谱 ↗'))
      }else detail.append(el('p','自录待核 · '+s.links.join(' '),'caption'))
      x.append(detail)
      if(ok)x.append(el('h3',this.en?'Take away':'带走一问'),el('p',c.reflect))
      const choices=foot(tap('retry',ok?'再选一次':'对照原文再试',()=>{r.retry();this.scene()},ok?'secondary':'primary'))
      if(ok)choices.append(tap('advance',r.index===r.total-1?'合上这卷':'记下，去下一站',()=>{
        if(!this.ready()||!r.record(this.host.flat()))return
        this.step='look';this.host.rewind()
        if(r.done)this.ledger()
        else this.next()
      }))
      x.append(choices)
    }
    this.host.show(x)
  }
  private ledger(){
    const r=this.route
    const x=this.frame('ledger',this.en?'My rehearsal':'试走小记',()=>this.ledger())
    x.append(el('p',this.en?r.sheet.english:r.sheet.title),el('p',r.answers.length+' / '+r.total+'　仅本次 · 不存入个人行记','caption'))
    for(let i=0;i<r.answers.length;i++){
      const s=r.sheet.stops[i],c=s[this.lang],a=r.answers[i]
      const row=el('article')
      row.append(el('small',String(i+1).padStart(2,'0')+' · '+findPin(s.spot.pin)!.name+' · '+(a.paper?'轻量图':'三维')),
        el('h3',c.title),el('p',picked(s,a.first,this.lang),'selection'),el('p',c.reflect,'caption'))
      x.append(row)
    }
    if(!r.answers.length)x.append(el('p','完成本站的观察和互动后，这里会记下你做的选择。'))
    x.append(foot(this.edit(),r.done?tap('again','再走一遍',()=>{
      r.reset();this.step='look';this.host.rewind();this.next()
    }):tap('resume','继续这一站',()=>this.next())))
    this.host.show(x)
  }
}
