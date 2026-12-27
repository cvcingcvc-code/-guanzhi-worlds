import {hints,study,studyOrder} from './archive/close-reading'
import {lines,type Key,type FanSource} from './archive/fan'
import {icon} from './icons'

const order=studyOrder()
const url=new URL(location.href)
let english=url.searchParams.get('lang')==='en'
const pick=(zh:string,en:string)=>english?en:zh
const book=document.querySelector<HTMLElement>('#book')!
const dir=document.querySelector<HTMLTemplateElement>('#directory')!.content
const mobile=matchMedia('(max-width: 899px)')
const drawer=document.querySelector<HTMLDialogElement>('#index')!
const side=document.querySelector('aside')!
side.append(dir)
const search=document.querySelector('input')!
const topics=document.querySelector<HTMLElement>('#topics')!
const lang=document.querySelector<HTMLButtonElement>('#lang')!
const tapped=new Map<string,number>()
const marked=new Set<string>()
const label=(i:number)=>String(i+1).padStart(2,'0')
const arrow=(go:boolean)=>`<span class="arrow ${go?'next':'prev'}">${icon('down')}</span>`
const section=(item:FanSource)=>lines[item.topic][english?1:0]
const title=(item:FanSource)=>pick(item.title,item.enTitle)
const indexOf=(id:string|null)=>order.findIndex(item=>item.id===id)
let position=indexOf(url.searchParams.get('leaf')||'fan.gossip')
let absent=position===-1
if(absent)position=indexOf('fan.gossip')
let expanded=order[position].topic

function moveIndex(){
  if(mobile.matches)drawer.append(...Array.from(side.children))
  else {drawer.close();side.append(...Array.from(drawer.children))}
}
function links(){
  const needle=search.value.toLowerCase().trim().normalize('NFKC')
  const hits=order.filter(item=>[item.title,item.enTitle,item.en,item.kind,item.enKind,item.quote,item.claim,item.citation,item.id,
    ...lines[item.topic],item.edition,item.key].some(s=>s.toLowerCase().normalize('NFKC').includes(needle)))
  const group=(Object.keys(lines) as Key[]).map(key=>{
    const found=hits.filter(item=>item.topic===key)
    if(!found.length)return ''
    const show=!!needle||expanded===key
    return `<div class="group"><button data-topic="${key}" aria-expanded="${show}"${needle?' disabled':''}>${section(found[0])}${needle?'':icon('down')}</button>
      <div${show?'':' hidden'}>${found.map(item=>{
        const i=order.indexOf(item)
        return `<button data-page="${i}"${position===i?' aria-current="page"':''}><small>${label(i)}</small>${title(item)}
            ${marked.has(item.id)?icon('check'):''}</button>`
      }).join('')}</div></div>`
  }).join('')
  topics.innerHTML=group||`<p class="notice">${pick('没找到这段文字。试试“范钦”或“宁波”。','No passage found. Try “Fan Qin” or “Ningbo”.')}</p>`
  document.querySelector('#count')!.textContent=needle?pick(`找到 ${hits.length} 段`,hits.length===1?'1 match':`${hits.length} matches`):
    pick(`共 15 段 · 本次圈读 ${marked.size} 段`,`${marked.size} of 15 clues found this visit`)
}
function reference(item:FanSource){
  const [start,end]=item.lines
  return `<div class="reference">
      <cite lang="zh-Hans">${item.citation}</cite>
      <div><span>${item.edition} · ${pick('叶','leaf')} ${item.leaf} · L${start}–${end}</span>
      <a href="${item.url}" target="_blank" rel="noopener noreferrer">${pick('查原文','Open source')} ↗</a></div></div>`
}
function notes(item:FanSource,peer:FanSource){
  return `<div class="annotation">
    <strong>${pick(item.kind,item.enKind)}</strong>
    <p>${pick(item.claim,item.en)}</p>
    ${english?'':`<p class="extent">${item.limit}</p>`}
    <div class="peer">
      <p class="rubric">${pick('放在一起读','Read alongside')}　/　${pick(peer.kind,peer.enKind)}</p>
      <blockquote lang="zh-Hant">${peer.quote}</blockquote>
      <p>${pick(peer.claim,peer.en)}</p>
      ${reference(peer)}
      <button class="open-peer" data-page="${indexOf(peer.id)}">${pick('去读','Read')} · ${title(peer)} ${arrow(true)}</button>
    </div>
    <details class="metadata"><summary>${pick('版本与校核说明','Edition and checks')}</summary>
      <p>${pick('所引为汉籍リポジトリ（Kanripo）电子录文。略去换行与版面符号，分词、解读与英文提示为今人所加。仅完成引文与固定版本的机器比对，待核影印本、异文与历史解释。','Transcribed in Kanripo. Line breaks and page markers omitted. Word divisions, glosses and notes are modern aids. We checked the strings against pinned texts. Facsimiles, readings and interpretation await expert review.')}</p>
      <p>${item.id} · ${item.key}<br>Git ${item.revision}<br>SHA-256 ${item.sha256}</p>
    </details>
  </div>`
}
function point(index:number,origin:boolean){
  const item=order[position]
  const {bits,target}=study(item.id)
  const bit=bits[index]
  if(!bit)return
  const right=bit.word===target
  tapped.set(item.id,index)
  if(right)marked.add(item.id)
  for(const [i,b] of book.querySelectorAll<HTMLButtonElement>('button[data-word]').entries()){
    b.setAttribute('aria-pressed',String(i===index))
    b.classList.toggle('clue',bits[i].word===target&&marked.has(item.id))
  }
  const response=book.querySelector<HTMLElement>('#response')!
  response.classList.toggle('found',right)
  response.textContent=right?pick(`「${target}」是这段的线索。请看下方笺注。`,`“${bit.gloss}” is the clue. Read the note below.`):
    pick(`再看看「${bit.word}」前后。${hints[item.id]}`,`“${bit.gloss}” gives context. Try another phrase or open the note.`)
  if(right){
    book.querySelector<HTMLDetailsElement>('#explain')!.open=true
    if(origin){
      links()
      const heading=book.querySelector('#explain>summary')!.getBoundingClientRect()
      if(heading.bottom>innerHeight-140)response.scrollIntoView({block:'center'})
    }
  }
}
function render(scroll=false){
  const item=order[position],prior=(position+order.length-1)%order.length,next=(position+1)%order.length
  const {bits,peer,prompt,question}=study(item.id)
  const t=pick('天一阁读本','Tianyi Pavilion')
  document.documentElement.lang=pick('zh-Hans','en')
  document.title=title(item)+' · '+t
  document.querySelector('#ititle')!.textContent=pick('卷目','Contents')
  const dismiss=document.querySelector('#dismiss')!
  dismiss.innerHTML=icon('close')
  dismiss.setAttribute('aria-label',pick('关闭卷目','Close contents'))
  lang.textContent=pick('English','中文')
  lang.lang=pick('en','zh-Hans')
  document.querySelector('#home')!.textContent=pick('回游境','Back to game')
  search.placeholder=pick('查人名、篇名、原文','Search these texts')
  search.setAttribute('aria-label',search.placeholder)
  links()
  // Only compiled, checked passages ever enter this template. No URL or
  // search field content is inserted.
  book.innerHTML=`${absent?`<p role="alert" class="notice">${pick('暂未收录这一段。先读一则与范家有关的记载。','Passage unavailable. Showing a passage on the Fan family instead.')}</p>`:''}
  <article>
    <header>
      <div class="chapter">${t}<span> / </span>${section(item)}</div>
      <h1 tabindex="-1">${title(item)}</h1>
      <div class="ordinal"><span>${label(position)}</span><i></i>15</div>
    </header>
    <div class="reading">
      <p id="question"><i aria-hidden="true"></i>${pick(prompt,question)}</p>
      <div class="source" role="group" aria-labelledby="question">
        ${bits.map(({word,gloss},i)=>`<button data-word="${i}" aria-pressed="false"><span lang="zh-Hant">${word}</span>${english?`<small>${gloss}</small>`:''}</button>`).join('')}
      </div>
      <p id="response" role="status">${pick('点一处原文圈读　·　今人分词，待专家审校','Select a phrase. Modern glosses. Expert review pending.')}</p>
      ${reference(item)}
      <details id="explain"><summary>${pick('笺注与对读','Reading notes and comparison')}${icon('down')}</summary>
        ${notes(item,peer)}</details>
    </div>
  </article>
  <footer>
    <button data-page="${prior}" aria-label="${pick('上一段','Previous passage')}">${arrow(false)}<span>${pick('上一段','Previous')}</span></button>
    <button id="all">${icon('letter')}${pick('卷目','Contents')}</button>
    <button data-page="${next}">${pick('下一段','Next')}<span>　·　${title(order[next])}</span>${arrow(true)}</button>
  </footer>`
  if(tapped.has(item.id))point(tapped.get(item.id)!,false)
  if(scroll){
    window.scrollTo(0,0)
    book.querySelector('h1')!.focus({preventScroll:true})
  }
}
function sync(){
  const param=new URLSearchParams({leaf:order[position].id})
  if(english)param.set('lang','en')
  history.replaceState(null,'','?'+param)
}
document.addEventListener('click',event=>{
  const b=(event.target as Element).closest('button')
  if(!b)return
  const {page,word,topic}=b.dataset
  if(b===lang){
    english=!english;sync();render()
  }else if(b.id==='all'){
    drawer.showModal()
    document.querySelector<HTMLElement>('#dismiss')?.focus()
  }else if(b.id==='dismiss')drawer.close()
  else if(topic){
    const wrap=b.closest('.group')!
    const opened=b.getAttribute('aria-expanded')==='true'
    if(!opened)expanded=topic as Key
    b.setAttribute('aria-expanded',String(!opened))
    wrap.querySelector('div')!.hidden=opened
  }else if(page!==undefined&&order[Number(page)]){
    position=Number(page);absent=false
    expanded=order[position].topic
    drawer.close()
    search.value=''
    sync();render(true)
  }else if(word!==undefined)point(Number(word),true)
})
search.addEventListener('input',links)
mobile.addEventListener('change',moveIndex)
moveIndex();render()
