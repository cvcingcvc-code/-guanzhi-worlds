import {members,outlook} from './structure'
import {icon} from './icons'
import {stories} from './stories'
import type {View} from './renderer'

const signs=['一','二','三']
const paperDots=[{x:.356,y:.77},{x:.426,y:.431},{x:.771,y:.247}]
// An independent, labelled sketch for the map. Never substitute a
// screenshot of the 3D scene when WebGL is unavailable.
function drawing(active:number){
  const shade=(i:number)=>active<0||i===active?1:.35
  return `<svg viewBox="0 0 400 300" role="img" aria-label="朱柱、柱头承托和檐椽的关系示意">
    <path d="M23 287V23H378V287Z" fill="none" stroke="#bc9862" stroke-width=".8"/>
    <g stroke-width="1.6" stroke-linejoin="round" stroke="#55382b">
      <g opacity="${shade(0)}">
        <path fill="#a3442d" d="M118 159H167L168 285H116Z"/>
        <path fill="#e4b768" d="M117 184H168V190H117ZM117 197H168V200H117Z"/>
        <path fill="none" stroke="#e98154" d="M125 205L124 279"/>
      </g>
      <g opacity="${shade(1)}">
        <path fill="#3a685c" d="M94 147H193V160H94Z M105 139H182V148H105Z"/>
        <path fill="#91432c" d="M85 137L73 118H209L198 137Z M59 94H275V107H59Z"/>
        <path fill="#20534d" d="M49 108H263V120H49Z M70 81H304V96H70Z"/>
        <path fill="#ad7132" d="M81 121H96V138H81Z M190 121H205V138H190Z M243 96H256V108H243Z"/>
      </g>
      <g opacity="${shade(2)}">
        ${Array.from({length:8},(_,i)=>`<path fill="#36796a" d="M${48+37*i} 81l39 -27h20l-39 27z"/><path fill="#a04932" d="M${48+37*i} 81h20v9H${48+37*i}z"/>`).join('')}
        <path fill="#b97439" d="M45 46L357 36L353 55H45Z"/>
        <path stroke="#ffffec" fill="none" stroke-width="5" d="M44 43L357 33"/>
      </g>
    </g>
  </svg>`
}

export function studyTimber(host:HTMLElement,view:View|undefined,back:()=>void,parent:AbortSignal){
  const life=new AbortController(),{signal}=life,article=document.createElement('article')
  article.className='timber-study'
  const source=stories.terrace
  article.innerHTML=`<header>
      <button data-fold-timber>${icon('down')} 观物</button>
      <h2 id="timber-title">檐下寻木</h2>
    </header>
    <div class="timber-main">
      <section aria-label="檐下观察">
        <div class="timber-lens">
          <div class="timber-scene"></div>
          <div class="timber-pins"></div>
        </div>
        <div class="timber-status" role="status"></div>
      </section>
      <section class="timber-copy">
        <div aria-live="polite" aria-atomic="true" class="timber-text"></div>
        <div class="timber-actions"></div>
        <p class="timber-boundary">承霁殿为虚构建筑。汉文帝拟建的露台并未建成。</p>
      </section>
      <details class="timber-note"><summary>百金能建什么？　读《史记》</summary>
        <blockquote>${source.quote}<cite>${source.book}</cite></blockquote>
        <p>工匠估价百金，文帝用十户中等人家的家产来衡量，放下了建造露台的念头。用眼前的木件想一想，如果要另建一座殿，除了木料，哪些人的时间也要算进去？</p>
        <p>构件名称只描述游戏模型，未复原汉代工法。“百金”沿用原文，不折算成今天的价格。讲解待专家审阅。</p>
        <a href="${source.links[0]}" target="_blank" rel="noopener noreferrer">查古籍原文</a>
      </details>
    </div>`
  const q=<T extends HTMLElement=HTMLElement>(sel:string)=>article.querySelector<T>(sel)!
  const lens=q('.timber-lens'),image=q('.timber-scene'),spots=q('.timber-pins')
  const status=q('.timber-status'),text=q('.timber-text'),actions=q('.timber-actions')
  const note=q<HTMLDetailsElement>('details')
  const used=new Set<number>(),frames=new Map<number,HTMLCanvasElement>()
  let current=-1,pending=false,failed=false,request=0
  host.append(article)
  function release(){
    life.abort()
    for(const frame of frames.values())frame.width=0
    frames.clear()
    article.remove()
  }
  const exit=()=>{release();back()}
  parent.addEventListener('abort',release,{signal,once:true})
  function fold(){
    if(current<0)exit()
    else choose(-1,true)
  }
  function controls(){
    const full=current===-1,a=members[current],complete=used.size===members.length
    const part=a?.name||(complete?'再看一次这座殿':'从柱身到檐下')
    const line=full?(complete?'沿着朱柱、柱头承托和檐椽再看一遍。假如再建一座，除了木材，还要花费什么？':'点画面上的小印，找出朱柱、承托和一排细长的椽子。'):a.learn
    text.innerHTML=`<small>${full?'承霁殿旁 · 东侧':signs[current]+'　'+a.close.name}</small><h3>${part}</h3><p>${line}</p>`
    const next=members.findIndex((_,i)=>!used.has(i))
    actions.innerHTML=`${full?'':'<button class="secondary" data-wide>看全貌</button>'}
      ${complete?'<button class="primary" data-estimate>读百金之问</button>':`<button class="primary" data-detail="${next}">看${members[next].name} ${icon('down')}</button>`}`
    article.dataset.member=String(current)
    article.dataset.seen=String(used.size)
  }
  function pins(paper:boolean){
    const pos=(i:number)=>paper?paperDots[i]:view!.studyPoint(outlook,members[i].at)
    spots.replaceChildren()
    if(current>=0)return
    members.forEach((member,i)=>{
      const {x,y}=pos(i),b=document.createElement('button')
      b.dataset.detail=String(i)
      b.setAttribute('aria-label',member.name+(used.has(i)?'，已看':'，近看'))
      b.dataset.seen=String(used.has(i))
      b.style.left=x*100+'%';b.style.top=y*100+'%'
      b.innerHTML=`<span>${signs[i]}</span>`
      spots.append(b)
    })
  }
  function show(id:number,canvas?:HTMLCanvasElement){
    if(signal.aborted||current!==id)return
    if(id>=0)used.add(id)
    if(canvas)image.replaceChildren(canvas)
    else image.innerHTML=drawing(id)
    status.textContent=canvas?'三维取景 · 游戏模型':failed?'取景暂不可用 · 构件示意图':'纸上观物 · 构件示意图'
    article.dataset.medium=canvas?'3d':'paper'
    lens.removeAttribute('aria-busy')
    controls()
    pins(!canvas)
  }
  async function update(){
    if(signal.aborted)return
    const id=current
    if(!view||failed){show(id);return}
    const cached=frames.get(id)
    if(cached){show(id,cached);return}
    spots.replaceChildren()
    lens.setAttribute('aria-busy','true')
    image.textContent='正在取景…'
    status.textContent=id<0?'正望向檐下…':members[id].cue
    actions.innerHTML=id<0?'':'<button class="secondary" data-wide>看全貌</button>'
    if(pending)return
    pending=true
    const before=request
    const shot=id<0?outlook:members[id].close
    try{
      const canvas=await view.detailView(shot,'study')
      if(signal.aborted)return
      canvas.setAttribute('role','img')
      canvas.setAttribute('aria-label',shot.name+' · '+shot.cue)
      frames.set(id,canvas)
      if(before===request)show(id,canvas)
    }catch{
      if(!signal.aborted){
        failed=true
        if(before===request)show(id)
      }
    }finally{
      pending=false
      if(!signal.aborted&&before!==request)void update()
    }
  }
  function choose(id:number,restore=false){
    const previous=current
    current=id;request++
    note.open=false
    host.scrollTop=0
    controls()
    void update()
    // Use the persistent header when the new lens is still loading.
    const focus=restore?spots.querySelector<HTMLButtonElement>(`[data-detail="${previous}"]`):undefined
    const destination=focus||q('header button')
    destination.focus({preventScroll:true})
  }
  article.addEventListener('click',e=>{
    const b=e.target instanceof Element?e.target.closest('button'):null
    if(!b||b.disabled)return
    if(b.hasAttribute('data-fold-timber'))exit()
    else if(b.hasAttribute('data-wide'))choose(-1,true)
    else if(b.hasAttribute('data-estimate')){
      note.open=true
      q('summary').focus({preventScroll:true})
      note.scrollIntoView({block:'nearest'})
    }else if(b.dataset.detail!==undefined){
      const id=Number(b.dataset.detail)
      if(members[id])choose(id)
    }
  },{signal})
  choose(-1)
  return {article,fold}
}
