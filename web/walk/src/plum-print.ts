import {mountainReading} from './stories'
import {icon} from './icons'
import {storePair} from './album'

const serif='"Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC",serif'
const ink='#233d36',red='#9c3828',light='#6d6657',paper='#faf2df'

// Both pictures are actual close-ups at the moments the visitor chose.
// Plate names and the layout are contemporary, separate from the quotation.
function diptych(first:HTMLCanvasElement,second:HTMLCanvasElement){
  const leaf=document.createElement('canvas')
  leaf.width=1080;leaf.height=1640
  const c=leaf.getContext('2d',{alpha:false})
  if(!c)throw Error('No print canvas')
  c.fillStyle=paper;c.fillRect(0,0,leaf.width,leaf.height)
  c.strokeStyle='#aa926775';c.lineWidth=2;c.strokeRect(25,25,1030,1590)
  const write=(text:string,x:number,y:number,size:number,colour=ink,weight=500,space=0)=>{
    c.font=weight+' '+size+'px '+serif;c.fillStyle=colour
    let px=x
    for(const ch of text){c.fillText(ch,px,y);px+=c.measureText(ch).width+space}
  }
  write('一窗两景',63,109,58,ink,600,9)
  write('照雪梅　·　游境留影',690,102,30,light,500,2)
  for(let i=0;i<2;i++){
    const y=156+i*690
    c.drawImage(i?second:first,66,y,880,660)
    c.strokeStyle='#423e3266';c.strokeRect(66,y,880,660)
    c.fillStyle=red;c.fillRect(968,y,45,45)
    write(i?'二':'一',976,y+33,29,paper)
    Array.from(i?'窗心留白':'花枝入窗').forEach((ch,j)=>write(ch,973,y+113+j*47,36,ink))
  }
  write('“所谓山形步步移也。”',62,1574,32,ink)
  write(mountainReading.book,426,1574,24,light)
  write('观止 · 山河行记',808,1574,26,red,600,2)
  const jpeg=leaf.toDataURL('image/jpeg',.945)
  if(!jpeg.startsWith('data:image/jpeg;base64,'))throw Error('Print export failed')
  return jpeg
}

export function pairProof(host:HTMLElement,first:HTMLCanvasElement,second:HTMLCanvasElement,again:()=>void,signal:AbortSignal){
  const src=diptych(first,second)
  host.innerHTML=`<div class="plum-page"><img alt="一窗两景。第一幅花枝入窗，第二幅窗心留白。"></div>
    <section class="plum-copy">
      <small>照雪梅 · 三维取景</small>
      <h3>一窗两景</h3>
      <p>近处的梅枝横过了远处的月窗。把两幅画并在一起，哪一幅让你更能感到枝头的雪？</p>
      <div class="plum-actions">
        <button class="primary" data-save-pair>${icon('journal')}存入行记</button>
        <a class="secondary" download="观止-一窗两景.jpg" data-keep-pair>另存图片</a>
      </div>
      <p role="status">仅在本机保存，可长按图片另存。</p>
      <button data-new-pair class="plain">${icon('replay')} 重新取景</button>
    </section>`
  const save=host.querySelector<HTMLButtonElement>('[data-save-pair]')!
  const picture=host.querySelector('img')!,note=host.querySelector<HTMLElement>('[role=status]')!
  picture.src=host.querySelector('a')!.href=src
  host.querySelector('[data-new-pair]')!.addEventListener('click',again,{signal})
  save.addEventListener('click',async()=>{
    if(save.disabled||signal.aborted)return
    save.disabled=true;note.textContent='正在存入本机相册…'
    try{
      const ok=await storePair(picture)
      if(signal.aborted||!save.isConnected)return
      if(ok){
        save.textContent='已存入行记'
        note.textContent='从行记里的“我的留影”可以再看这两幅。'
      }else{
        note.textContent='相册已满，旧作已保留。可另存图片。'
        save.disabled=false
      }
    }catch{
      if(signal.aborted||!save.isConnected)return
      note.textContent='未能存入本机相册。请另存图片或稍后重试。'
      save.disabled=false
    }
  },{signal})
  save.focus({preventScroll:true})
}
