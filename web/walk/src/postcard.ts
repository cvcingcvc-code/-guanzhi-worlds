import {lands,findPin,type Land} from './places'
import type {Progress} from './progress'
import {stories} from './stories'
import {isLine,line,creditFor,isInk} from './verse'
import {icon} from './icons'

export type Exposure={image:HTMLCanvasElement;land:Land;place:string;quotes:string[]}
const inscription=(id:string)=>isLine(id)?{title:'我的咏雪',quote:line(id),book:creditFor(id)}:stories[id]
export function expose(image:HTMLCanvasElement,land:Land,place:string,pin:string|undefined,p:Progress):Exposure{
  const quotes=p.data.found.filter(id=>findPin(id)?.land===land).reverse()
  if(pin&&quotes.includes(pin)){
    quotes.splice(quotes.indexOf(pin),1)
    quotes.unshift(pin)
  }
  if(land==='snow'&&p.data.verse&&p.has('catkin'))quotes.unshift(p.data.verse)
  return {image,land,place,quotes}
}
export function proof({quotes}:Exposure){
  return `<div class="proof">
    <div class="photo-paper"><img id="picture" alt="游境留影"></div>
    <div class="proof-tools"><h2 id="heading">一帧山河</h2>
      <label for="caption">题签</label>
      <select id="caption">${quotes.map(id=>`<option value="${id}">${inscription(id).title} · ${isLine(id)?isInk(id)?'自题':'自选':findPin(id)!.token+'印'}</option>`).join('')}
        <option value="">只题游境</option><option value="plain">保留原图</option>
      </select>
      <p id="verse" aria-live="polite"></p>
      <div class="proof-actions"><button data-do="retake" class="secondary">${icon('camera')}再取景</button>
        <button class="primary" id="collect" data-do="collect">${icon('journal')}存入行记</button></div>
      <div class="photo-note"><span role="status">仅存本机，长按也可保存</span><a id="keep">另存图片</a></div>
    </div></div>`
}
const serif='"Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC",serif'
function lines(text:string){
  const a=Array.from(text)
  if(a.length<=18)return [text]
  // Keep paired marks on the same line. Prefer a pause near the middle.
  let split=Math.ceil(a.length/2)
  const breaks=a.map((ch,i)=>/[，。；]/.test(ch)?i+1:0)
    .filter(i=>i>=a.length-18&&i<=18).sort((x,y)=>Math.abs(x-split)-Math.abs(y-split))
  if(breaks.length)split=breaks[0]
  return [a.slice(0,split).join(''),a.slice(split).join('')]
}
function mat(exposure:Exposure,id:string){
  const {image,place,land}=exposure
  if(id==='plain')return image
  const story=id?inscription(id):undefined
  const verses=story?lines(story.quote):[]
  const paper=document.createElement('canvas')
  const wide=image.width>image.height
  const unit=wide?1440:1080,margin=32,w=unit-margin*2,h=Math.round(w*image.height/image.width)
  const depth=story?(verses.length===1?211:265):153
  paper.width=unit;paper.height=h+margin+depth
  const ctx=paper.getContext('2d',{alpha:false})!
  const wash=ctx.createLinearGradient(0,0,unit,h+depth)
  wash.addColorStop(0,'#fff9ec');wash.addColorStop(1,'#eee3ca')
  ctx.fillStyle=wash;ctx.fillRect(0,0,unit,paper.height)
  ctx.strokeStyle='#c1a97c';ctx.lineWidth=1.6;ctx.strokeRect(15,15,paper.width-30,paper.height-30)
  ctx.drawImage(image,margin,margin,w,h)
  const foot=margin+h
  ctx.fillStyle='#233a33'
  const label=lands[land].label+(place?'  ·  '+place:'')
  if(story){
    const grad=ctx.createLinearGradient(0,foot-165,0,foot)
    grad.addColorStop(0,'#071d2400');grad.addColorStop(1,'#081b21ab')
    ctx.fillStyle=grad;ctx.fillRect(margin,foot-165,w,165)
    ctx.fillStyle='#fff1d3';ctx.font='600 33px '+serif;ctx.fillText(label,margin+37,foot-37)
    ctx.textAlign='right';ctx.font='500 26px '+serif;ctx.fillText('虚构游境   /   山河行记',unit-margin-37,foot-37)
    ctx.textAlign='left';ctx.fillStyle='#223c34';ctx.font='600 45px '+serif
    verses.forEach((line,i)=>ctx.fillText(line,margin+34,foot+87+i*57,w-205))
    ctx.font='500 28px '+serif;ctx.fillStyle='#765e42'
    ctx.fillText(story.book,margin+36,foot+depth-54,w-208)
  }else{
    ctx.font='600 43px '+serif;ctx.fillText(label,margin+24,foot+88,w*.57)
    ctx.textAlign='right';ctx.font='500 26px '+serif;ctx.fillStyle='#7a6849'
    ctx.fillText('虚构游境  /  山河行记',unit-margin-138,foot+86)
  }
  ctx.translate(unit-margin-72,foot+depth/2-7);ctx.rotate(-.065)
  ctx.fillStyle='#a23727';ctx.beginPath();ctx.roundRect(-41,-43,82,86,9);ctx.fill()
  ctx.lineWidth=2.5;ctx.strokeStyle='#fae7c9';ctx.strokeRect(-33,-35,66,70)
  ctx.fillStyle='#fff0d6';ctx.textAlign='center';ctx.font='bold 49px '+serif
  ctx.fillText(isLine(id)?'雪':findPin(id)?.token||'观',0,17)
  return paper
}
export function develop(root:HTMLElement,exposure:Exposure){
  const img=root.querySelector<HTMLImageElement>('#picture')!,select=root.querySelector<HTMLSelectElement>('#caption')!
  const id=select.value
  if(id&&id!=='plain'&&!exposure.quotes.includes(id))throw Error('Unknown caption')
  const keep=root.querySelector<HTMLAnchorElement>('#keep')!
  const story=exposure.quotes.includes(id)?inscription(id):undefined
  const canvas=mat(exposure,id)
  const title=lands[exposure.land].label+' · '+(exposure.place||'游境留影')
  const words=story?story.quote+'　'+story.book:''
  img.alt=title+(words?'　'+words:'')
  keep.href=img.src=canvas.toDataURL('image/jpeg',.94)
  keep.download='山河行记-'+title+(story?'-'+story.title:'')+'.jpg'
  root.querySelector<HTMLElement>('#verse')!.textContent=words||(id==='plain'?'仅保留取景框内的画面。':exposure.quotes.length?title:'读故事集印后，可在留影上题一句书中的话。')
}
