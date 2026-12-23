import {icon} from './icons'
import {findPin,lands,type Land} from './places'
import {stories} from './stories'
import {line,creditFor} from './verse'
import {stops,routeTitle} from './route'
import {storeRoute} from './album'

const font='"Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC",serif'
const vermilion='#a13724',pine='#1e3834',tea='#876238',paper='#f7edd8'
type Options={land:Land;verse:string;frame?:()=>HTMLCanvasElement|Promise<HTMLCanvasElement>|undefined;paper:boolean}

function imprint(c:CanvasRenderingContext2D,x:number,y:number,id:string,i:number){
  const place=findPin(id)!,s=stories[id]
  c.save()
  c.translate(x,y)
  c.rotate([-.039,.033,-.057][i])
  c.beginPath()
  c.roundRect(-57,-57,114,114,12)
  c.fillStyle=vermilion
  c.fill()
  c.lineWidth=3
  c.strokeStyle=paper
  c.strokeRect(-47,-47,94,94)
  c.fillStyle=paper;c.font='bold 68px '+font
  c.fillText(place.token,0,25)
  c.restore()
  c.font='600 40px '+font;c.fillStyle=pine
  c.fillText(place.name,x,y+119)
  c.fillStyle=tea;c.font='500 29px '+font
  c.fillText(s.period+' · '+s.title,x,y+172,277)
}

function print(scene:HTMLCanvasElement|HTMLImageElement,verse:string,credit:string,authorship:string){
  const canvas=document.createElement('canvas')
  canvas.width=1080;canvas.height=1536
  const c=canvas.getContext('2d',{alpha:false})!
  const wash=c.createLinearGradient(160,0,810,1536)
  wash.addColorStop(0,'#fbf5e8');wash.addColorStop(.57,paper);wash.addColorStop(1,'#f0e1c7')
  c.fillStyle=wash;c.fillRect(0,0,1080,1536)
  // Printed in two proportions so the traveller and the scene have room
  // in both a phone's tall crop and a landscape viewfinder exposure.
  const tall=scene.height>scene.width
  const x=68,y=185,w=tall?634:944,h=tall?823:614
  const scale=Math.max(w/scene.width,h/scene.height)
  const rw=scene.width*scale,rh=scene.height*scale
  c.save()
  c.beginPath();c.rect(x,y,w,h);c.clip()
  c.drawImage(scene,x+(w-rw)*.5,y+(h-rh)*.54,rw,rh)
  c.restore()
  c.strokeStyle='#baa175';c.lineWidth=1.6;c.strokeRect(30,30,1020,1476)
  c.lineWidth=1;c.strokeRect(38,38,1004,1460)
  c.font='600 47px '+font;c.fillStyle=pine
  c.fillText(routeTitle,68,126,811)
  c.fillStyle=vermilion;c.beginPath();c.roundRect(933,73,79,74,8);c.fill()
  c.fillStyle=paper;c.font='bold 31px '+font;c.textAlign='center'
  c.fillText('观止',973,120)
  if(tall){
    c.font='600 72px '+font;c.fillStyle=pine
    const words=Array.from(verse),step=words.length===5?124:104
    words.forEach((v,i)=>c.fillText(v,904,622+step*(i-(words.length-1)/2)))
    c.font='400 30px '+font;c.fillStyle=tea
    Array.from(authorship.replace(' · ','')).forEach((v,i)=>c.fillText(v,793,577+48*i))
    c.fillStyle=vermilion;c.fillRect(788,510,10,10)
  }else{
    c.fillStyle=pine;c.font='600 68px '+font
    c.fillText(Array.from(verse).join(' '),540,907,896)
    c.fillStyle=tea;c.font='500 30px '+font
    c.fillText(authorship,540,976)
  }
  c.fillStyle=tea;c.font='500 28px '+font
  c.fillText(credit,540,1067,516)
  c.beginPath()
  for(const [a,b,baseline] of [[68,278,1058],[802,1012,1058],[308,457,1186],[623,772,1186],[68,1012,1418]]){
    c.moveTo(a,baseline);c.lineTo(b,baseline)
  }
  c.stroke()
  stops.forEach((id,i)=>imprint(c,218+322*i,1186,id,i))
  c.font='500 29px '+font;c.fillStyle=pine
  c.fillText('山河行记　·　借虚构两境，读不同时地的轶事与诗',540,1470,925)
  return canvas.toDataURL('image/jpeg',.94)
}

/** Each print is generated on this device. A map illustration is always
 * explicitly credited, including on an exported JPEG outside the game. */
export async function press(root:HTMLElement,opts:Options){
  const {land,verse,paper}=opts
  let scene:HTMLCanvasElement|HTMLImageElement|undefined
  if(paper){
    const img=new Image()
    img.src=land==='snow'?'./art/axis.webp':'./art/arch.webp'
    await img.decode()
    scene=img
  }else scene=await opts.frame?.()
  if(!root.isConnected)return
  if(!scene?.width||!scene.height)throw Error('No picture')
  const credit=lands[land].label+(paper?'　·　纸本配图':'　·　三维取景')
  const authorship=creditFor(verse)
  const src=print(scene,line(verse),credit,authorship)
  if(!src.startsWith('data:image/jpeg;base64,'))throw Error('No print')
  const picture=new Image()
  picture.alt=routeTitle+'。乌篷渡、听雨桥、照雪梅。'+credit+'。'+authorship+'，'+line(verse)
  picture.src=src
  await picture.decode()
  if(!root.isConnected)return
  root.innerHTML=`<div class="proof travel-proof">
    <div class="photo-paper"></div>
    <div class="proof-tools">
      <p class="edition">${credit}</p>
      <h2 id="heading">三站纪念笺</h2>
      <p id="verse">${line(verse)}<small>${authorship}</small></p>
      <div class="proof-actions">
        <button class="secondary" data-do="journey">三站行记</button>
        ${paper?'':`<button class="secondary" data-do="reframe">${icon('camera')}重取景</button>`}
      </div>
      <div class="proof-actions">
        <button class="primary" id="bind">${icon('journal')}存入相册</button>
        <a class="secondary" id="keep" download="山河行记-三站纪念笺.jpg">另存图片</a>
      </div>
      <p class="photo-note" role="status">仅存当前浏览器，也可长按图片保存。</p>
    </div></div>`
  root.querySelector('.photo-paper')!.append(picture)
  root.querySelector<HTMLAnchorElement>('#keep')!.href=src
  const button=root.querySelector<HTMLButtonElement>('#bind')!
  const status=root.querySelector<HTMLElement>('.photo-note')!
  async function bind(e:MouseEvent){
    e.stopPropagation()
    if(button.disabled)return
    button.disabled=true;status.textContent='正在存入…'
    try{
      const saved=await storeRoute(picture,land,verse,paper)
      if(!root.isConnected)return
      status.textContent=saved?'已存入行记的本机相册。':'相册已满，旧作已保留。仍可另存图片。'
      button.textContent='查看相册'
      button.dataset.do='album'
      button.removeEventListener('click',bind)
    }catch{status.textContent='暂时无法存入相册，可长按或另存图片。'}
    finally{button.disabled=false}
  }
  button.addEventListener('click',bind)
}
