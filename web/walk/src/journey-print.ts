import {responses,taps,type Memory} from './night'
import {icon} from './icons'
import {findPin,lands,type Land} from './places'
import {stories} from './stories'
import {type Reach,reachText} from './echo-bank'
import {line,creditFor} from './verse'
import {stops,routeTitle} from './route'
import {storeRoute} from './album'

const font='"Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC",serif'
// A visitor who hid their thoughts must not reveal them by retaking the photograph.
// The preference lives only for this page.
let hideThought=false
const vermilion='#a13724',pine='#1e3834',tea='#876238',paper='#f7edd8'
type Options={memory?:Memory;reach?:Reach;land:Land;verse:string;frame?:()=>HTMLCanvasElement|Promise<HTMLCanvasElement>|undefined;paper:boolean}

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

function reflection(c:CanvasRenderingContext2D,credit:string,memory:Memory,hide:boolean){
  const ruled=(y:number,left=68,right=1012)=>{c.beginPath();c.moveTo(left,y);c.lineTo(right,y);c.stroke()}
  c.fillStyle=tea;c.font='500 28px '+font
  c.fillText(credit,540,995,545)
  ruled(985,68,242);ruled(985,838,1012)
  for(const [i,id] of stops.entries()){
    const place=findPin(id)!,s=stories[id],x=124+i*322
    c.save();c.translate(x,1081);c.rotate([-.039,.033,-.057][i])
    c.fillStyle=vermilion;c.beginPath();c.roundRect(-45,-45,90,90,9);c.fill()
    c.strokeStyle=paper;c.lineWidth=2.4;c.strokeRect(-37,-37,74,74)
    c.fillStyle=paper;c.font='bold 53px '+font;c.fillText(place.token,0,18)
    c.restore()
    c.textAlign='left';c.fillStyle=pine;c.font='600 36px '+font;c.fillText(place.name,x+65,1070)
    c.fillStyle=tea;c.font='500 25px '+font;c.fillText(s.period+' · '+s.title,x+65,1114,195)
    c.textAlign='center'
  }
  ruled(1156)
  const turn=responses[memory.turn]
  c.textAlign='left';c.font='600 30px '+font;c.fillStyle=vermilion
  c.fillText('我选了'+turn.name,78,1213)
  c.fillStyle=tea;c.font='500 26px '+font
  c.fillText(memory.paper?'游览图推演 · 当代选择':'游戏借景 · '+(memory.tap?taps[memory.tap].label:'当代选择'),78,1261,286)
  c.fillStyle=pine;c.font='600 34px '+font
  const words=Array.from(hide?turn.detail:memory.thought)
  const mid=words.length>18?Math.ceil(words.length/2):words.length
  c.fillText(words.slice(0,mid).join(''),378,words.length>18?1210:1233,625)
  if(words.length>18)c.fillText(words.slice(mid).join(''),378,1265,625)
  ruled(1297)
  c.textAlign='center';c.font='600 41px '+font;c.fillStyle=pine
  c.fillText(stories.boat.quote,540,1371,905)
  c.font='500 28px '+font;c.fillStyle=tea
  c.fillText(stories.boat.book+'　·　王子猷至门而返　·　东晋人物轶事',540,1446,909)
}

function print(scene:HTMLCanvasElement|HTMLImageElement,verse:string,credit:string,authorship:string,memory?:Memory,hide=false,reach?:Reach){
  const canvas=document.createElement('canvas')
  canvas.width=1080;canvas.height=1536
  const c=canvas.getContext('2d',{alpha:false})!
  const wash=c.createLinearGradient(160,0,810,1536)
  wash.addColorStop(0,'#fbf5e8');wash.addColorStop(.57,paper);wash.addColorStop(1,'#f0e1c7')
  c.fillStyle=wash;c.fillRect(0,0,1080,1536)
  // Printed in two proportions so the traveller and the scene have room
  // in both a phone's tall crop and a landscape viewfinder exposure.
  const tall=scene.height>scene.width
  const x=68,y=185,w=tall?634:944,h=tall?memory?750:823:memory?558:614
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
    const words=Array.from(verse),step=words.length===5?124:memory?94:104
    words.forEach((v,i)=>c.fillText(v,904,(memory?557:622)+step*(i-(words.length-1)/2)))
    c.font='400 30px '+font;c.fillStyle=tea
    Array.from(authorship.replace(' · ','')).forEach((v,i)=>c.fillText(v,793,(memory?492:577)+48*i))
    c.fillStyle=vermilion;c.fillRect(788,memory?437:510,10,10)
  }else{
    c.fillStyle=pine;c.font='600 68px '+font
    c.fillText(Array.from(verse).join(' '),540,memory?836:907,896)
    c.fillStyle=tea;c.font='500 30px '+font
    c.fillText(authorship,540,memory?905:976)
  }
  if(reach){
    c.save()
    const tag='听位 · '+reachText[reach].tag
    c.font='500 27px '+font
    c.fillStyle='#142d2bec';c.beginPath();c.roundRect(88,y+h-80,203,58,29);c.fill()
    c.fillStyle=paper;c.fillText(tag,189.5,y+h-41,182)
    c.restore()
  }
  if(memory){
    reflection(c,credit,memory,hide)
    return canvas.toDataURL('image/jpeg',.94)
  }
  c.fillStyle=tea;c.font='500 28px '+font
  c.fillText(credit,540,1067,516)
  c.beginPath()
  for(const [a,b,baseline] of [[68,278,1058],[802,1012,1058],[308,457,1186],[623,772,1186],[68,1012,1389]]){
    c.moveTo(a,baseline);c.lineTo(b,baseline)
  }
  c.stroke()
  stops.forEach((id,i)=>imprint(c,218+322*i,1186,id,i))
  c.font='600 36px '+font;c.fillStyle=pine
  c.fillText(stories.bell.quote,540,1441,925)
  c.font='500 25px '+font;c.fillStyle=tea
  c.fillText(stories.bell.book+'　·　借虚构两境读诗',540,1483,925)
  return canvas.toDataURL('image/jpeg',.94)
}

/** Each print is generated on this device. A map illustration is always
 * explicitly credited, including on an exported JPEG outside the game. */
export async function press(root:HTMLElement,opts:Options){
  const {land,verse,paper,memory,reach}=opts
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
  const frame=scene
  const render=(hide:boolean)=>print(frame,line(verse),credit,authorship,memory,hide,reach)
  const src=render(hideThought)
  if(!src.startsWith('data:image/jpeg;base64,'))throw Error('No print')
  const picture=new Image()
  const base=routeTitle+'。乌篷渡、听雨桥、照雪梅。'+credit+'。'+authorship+'，'+line(verse)+(reach?'。听位 · '+reachText[reach].tag:'')
  const caption=(hide:boolean)=>base+(memory?'。我选了'+responses[memory.turn].name+(memory.tap?'，'+taps[memory.tap].label:'')+(hide?'':'。'+memory.thought)+'。王子猷至门而返。'+stories.boat.book+stories.boat.quote:'。'+stories.bell.book+'。'+stories.bell.quote)
  picture.alt=caption(hideThought)
  picture.src=src
  await picture.decode()
  if(!root.isConnected)return
  root.innerHTML=`<div class="proof travel-proof${memory?' reflection':''}">
    <div class="photo-paper"></div>
    <div class="proof-tools">
      <p class="edition">${credit}</p>
      <h2 id="heading">三站纪念笺</h2>
      <p id="verse">${line(verse)}<small>${authorship}</small></p>
      ${memory?`<label class="share-thought"><input type="checkbox"${hideThought?'':' checked'}>图片中保留我的随想</label>`:''}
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
  const include=root.querySelector<HTMLInputElement>('.share-thought input')
  if(include&&memory)include.addEventListener('change',async()=>{
    const saveLink=root.querySelector<HTMLAnchorElement>('#keep')!
    button.disabled=include.disabled=true
    saveLink.removeAttribute('href')
    picture.hidden=true
    try{
      const hide=hideThought=!include.checked
      picture.src=render(hide)
      picture.alt=caption(hide)
      await picture.decode()
      saveLink.href=picture.src
      picture.hidden=false
      button.disabled=false
      status.textContent=hide?'已隐去随想。图片仍有你的题句与决定。':'仅存当前浏览器，也可长按图片保存。'
    }catch{status.textContent='未能重新制笺，请返回三站行记重试。'}
    finally{include.disabled=false}
  })
  async function bind(e:MouseEvent){
    e.stopPropagation()
    if(button.disabled)return
    button.disabled=true;if(include)include.disabled=true
    status.textContent='正在存入…'
    try{
      const saved=await storeRoute(picture,land,verse,paper)
      if(!root.isConnected)return
      status.textContent=saved?'已存入行记的本机相册。':'相册已满，旧作已保留。仍可另存图片。'
      button.textContent='查看相册'
      button.dataset.do='album'
      button.removeEventListener('click',bind)
    }catch{status.textContent='暂时无法存入相册，可长按或另存图片。'}
    finally{button.disabled=false;if(include&&button.dataset.do!=='album')include.disabled=false}
  }
  button.addEventListener('click',bind)
}
