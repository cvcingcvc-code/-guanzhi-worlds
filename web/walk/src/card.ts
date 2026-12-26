import {type Land,lands,landmarks} from './places'
import {stories} from './stories'
import {type Progress,matchesPrint} from './progress'
import {cardArchive} from './album'
import {icon} from './icons'
export function souvenir(land:Land){
  const other=land==='river'?'snow':'river'
  return `<div class="pad"><h2 id="heading">${lands[land].label} · 纪念笺</h2>
    <div id="print"><p class="caption">正在落印…</p></div>
    <div class="story-bottom">
      <button class="secondary" data-journal="${land}">${icon('journal')} 我的行记</button>
      <button class="primary" data-land="${other}">去${lands[other].label}</button>
    </div></div>`
}
// A blocked database must not strand the player in a loading state.
async function within<T>(request:Promise<T>){
  let timer:number|undefined
  const timeout=new Promise<undefined>(done=>{timer=window.setTimeout(done,440)})
  try{return await Promise.race([request,timeout])}
  catch{return undefined}
  finally{clearTimeout(timer)}
}
function show(box:HTMLElement,land:Land,pic:HTMLImageElement,saved:boolean){
  if(!box.isConnected)return
  pic.alt=lands[land].label+'五印纪念笺，按你的游历顺序排列'
  box.replaceChildren(pic)
  const hint=document.createElement('p');hint.className='caption'
  hint.textContent=saved?'依发现顺序落印。原图已存本机行记，可长按另存。':'本次按印章重绘。暂未确认原图已存本机，请长按另存。'
  box.append(hint)
}
/** Render a keepsake locally, in the order this player found the objects. */
export async function paintCard(land:Land,p:Progress,box:HTMLElement){
  const pins=p.data.found.flatMap(id=>landmarks[land].filter(pin=>pin.id===id))
  if(pins.length!==5)return
  const ids=pins.map(pin=>pin.id).join('/'),epoch=p.data.epoch
  const current=()=>p.local&&p.data.epoch===epoch&&matchesPrint(land,epoch,ids)
  const token=JSON.stringify([epoch,land,ids,'five-1',stories[pins[0].id].quote,stories[pins[0].id].book])
  let damaged:string|undefined
  if(current()){
    const old=await within(cardArchive(land,token,current))
    if(!box.isConnected)return
    if(old){
      const pic=new Image()
      pic.src=old
      try{
        await pic.decode()
        if(pic.naturalWidth===1000&&pic.naturalHeight===1280&&current()){
          show(box,land,pic,true)
          return
        }
      }catch{ /* Rebuild a damaged PNG from the local stamp order. */ }
      damaged=old
    }
  }
  const winter=land==='snow'
  const img=new Image()
  img.src=winter?'./art/axis.webp':'./art/arch.webp'
  try{
    await img.decode()
    if(!box.isConnected)return
    const c=document.createElement('canvas');c.width=1000;c.height=1280
    const ctx=c.getContext('2d',{willReadFrequently:true})!
    ctx.fillStyle='#f6eedc';ctx.fillRect(0,0,1000,1280)
    const dark='#21342e',gold='#ebd398',red='#a13a28',light='#fff3d4'
    const serif='"Noto Serif CJK SC","Songti SC","STSong",serif'
    const h=738,scale=Math.max(1000/img.width,h/img.height)
    ctx.save();ctx.beginPath();ctx.rect(0,0,1000,h);ctx.clip()
    ctx.drawImage(img,(1000-scale*img.width)/2,(h-scale*img.height)/2,img.width*scale,img.height*scale)
    const shade=ctx.createLinearGradient(0,0,0,h)
    shade.addColorStop(0,'#102529aa');shade.addColorStop(.48,'#13261b05');shade.addColorStop(1,'#0f211ded')
    ctx.fillStyle=shade;ctx.fillRect(0,0,1000,h);ctx.restore()
    ctx.strokeStyle='#c3a061';ctx.lineWidth=2;ctx.strokeRect(26,26,948,1228);ctx.lineWidth=1;ctx.strokeRect(34,34,932,1212)
    ctx.fillStyle=light;ctx.font='600 31px '+serif;ctx.fillText('观止  ·  山河行记',78,103)
    ctx.font='600 84px '+serif;ctx.fillText(lands[land].label,75,594)
    ctx.fillStyle=gold;ctx.font='500 32px '+serif
    ctx.fillText(winter?'雪里行过长阶，听见一声缶。':'沿水走了半程，忽然记起一个人。',80,668)
    ctx.textAlign='center'
    ctx.font='600 32px '+serif;ctx.fillStyle=dark
    ctx.fillText('沿 途 所 得  ·  五 印',500,828)
    ctx.font='500 28px '+serif;ctx.fillStyle='#765f40'
    ctx.fillText(pins.map(s=>s.name).join('  ·  '),500,894,822)
    pins.forEach((pin,i)=>{
      const x=160+170*i
      ctx.save();ctx.translate(x,1016);ctx.rotate(.056*Math.sin(i*2.7+.7))
      ctx.fillStyle=red;ctx.beginPath();ctx.roundRect(-54,-54,108,108,12);ctx.fill()
      ctx.strokeStyle=light;ctx.lineWidth=2;ctx.strokeRect(-44,-44,88,88)
      ctx.fillStyle=light;ctx.font='bold 63px '+serif;ctx.fillText(pin.token,0,23);ctx.restore()
    })
    ctx.font='600 31px '+serif;ctx.fillStyle=dark
    ctx.fillText(stories[pins[0].id].quote,500,1158,823)
    ctx.font='500 22px '+serif;ctx.fillStyle='#775635'
    ctx.fillText(stories[pins[0].id].book,500,1206)
    const pic=new Image()
    pic.src=c.toDataURL('image/png')
    const saved=current()&&await within(cardArchive(land,token,current,pic.src,damaged))
    if(saved&&saved!==pic.src)pic.src=saved
    show(box,land,pic,!!saved)
  }catch{
    box.innerHTML='<p class="caption">纪念笺暂时无法绘制。印章已保留，可从行记中重试。</p>'
  }
}
