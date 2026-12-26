import {icon} from './icons'
import {stories} from './stories'

/** 《史记·孝文本纪》KR2a0001_100, lines 18207–18219. The three
 * pauses, labels and modern-language prompts belong to this reading. */
export const passages=[
  {
    label:'父亲',caption:'谁在说这句话？',
    text:'妾父为吏，齐中皆称其廉平，今坐法当刑。',
    gloss:'坐法指触犯法律。缇萦先以女儿的身份，写父亲在家乡的声誉和眼下的处境。',
    prompt:'读到“皆称”，想一想。这里是谁在转述人们对父亲的评价？'
  },
  {
    label:'改过',caption:'失去的能回来吗？',
    text:'妾伤夫死者不可复生，刑者不可复属，虽复欲改过自新，其道无由也。',
    gloss:'属（zhǔ）有接续之意。“不可复属”说肢体受损后，难以恢复原状。笔锋从一个人转到所有面临这种刑罚的人。',
    prompt:'对照“自新”和“无由”。如果受罚以后再无出路，改过还有怎样的可能？'
  },
  {
    label:'所请',caption:'她提出怎样的请求？',
    text:'妾愿没入为官婢，赎父刑罪，使得自新。',
    gloss:'她请求自己入官府为婢，为父亲赎罪。这里写的是她的请求。《史记》接着记文帝下诏除肉刑，刑制仍有后续变化。',
    prompt:'这份请求代价很大。站在今天，你会怎样为家人争取重新开始的机会？'
  }
] as const
export const scrollText=passages.map(p=>p.text.replace(/[，。]/g,'')).join('')

export function readPetition(host:HTMLElement,back:()=>void,signal:AbortSignal){
  const article=document.createElement('article')
  article.className='petition'
  article.innerHTML=`<header>
    <button data-fold>${icon('down')}书案</button>
    <span>西汉 · 《史记》载文</span></header>
    <div class="leaf">
      <h2 id="letter-title">缇萦上书</h2>
      <p>《史记·孝文本纪》节选 <span>· 自右向左读</span></p>
      <div class="roll" aria-live="polite"><div class="leaf-words"></div></div>
      <nav aria-label="分三段展读">${passages.map(({label},i)=>`<button data-strip="${i}"><small>${'一二三'[i]}</small> ${label}</button>`).join('')}</nav>
    </div>
    <div class="gloss">
      <div aria-live="polite"></div>
      <button class="primary" data-advance></button>
      <p class="letter-meta">史书所记上书，转为简体并加标点。分段、释读和卷轴布景为当代创作。汉代书写载体与原件形制未作复原。待文化专家审阅。</p>
      <a target="_blank" rel="noopener noreferrer" href="${stories.letter.links[0]}">核对《史记》原文</a>
    </div>`
  host.append(article)
  const words=article.querySelector<HTMLElement>('.leaf-words')!
  const gloss=article.querySelector<HTMLElement>('.gloss>div')!
  const next=article.querySelector<HTMLButtonElement>('[data-advance]')!
  const tabs=Array.from(article.querySelectorAll<HTMLButtonElement>('[data-strip]'))
  let at=0
  function show(idx:number){
    const p=passages[idx]
    at=idx
    words.textContent=p.text
    words.classList.toggle('long',p.text.length>24)
    gloss.innerHTML=`<h3>${p.caption}</h3><p>${p.gloss}</p><p class="ask">${p.prompt}</p>`
    next.innerHTML=idx===2?'合卷 · 回到书案':'下一段　'+passages[idx+1].label+' '+icon('down')
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===idx)))
    host.scrollTop=0
  }
  function fold(){article.remove();back()}
  article.querySelector('[data-fold]')!.addEventListener('click',fold,{signal})
  tabs.forEach((b,i)=>b.addEventListener('click',()=>show(i),{signal}))
  next.addEventListener('click',()=>{
    if(at===2){fold();return}
    show(at+1)
    tabs[at].focus({preventScroll:true})
  },{signal})
  show(0)
  article.querySelector<HTMLElement>('[data-fold]')!.focus({preventScroll:true})
  return {fold,article}
}
