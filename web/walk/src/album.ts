import {type Land,lands,landmarks,findPin} from './places'
import {isLine,line,creditFor} from './verse'
import {icon} from './icons'
import {routeId} from './route'
import {stories} from './stories'
import type {Exposure} from './postcard'

// Separate thumbnails from originals. Opening the album never loads every full-size JPEG.
const database='guanzhi.walk.photos.v1',limit=12
type Entry={id:number;land:Land;place:string;caption:string;thumb:string;kind?:typeof routeId|'plum-pair';paper?:boolean}
const jpeg=(value:unknown):value is string=>typeof value==='string'&&value.startsWith('data:image/jpeg;base64,')
function valid(e:Entry){
  if(!e||!Number.isSafeInteger(e.id)||e.id<=0||!jpeg(e.thumb)||!(e.land==='snow'||e.land==='river'))return false
  if(e.kind==='plum-pair')return e.land==='snow'&&e.place==='照雪梅'&&e.caption===''&&e.paper===undefined
  if(e.kind===routeId)return e.place===''&&isLine(e.caption)&&typeof e.paper==='boolean'
  return e.kind===undefined&&(e.place===''||e.place==='雪夜行舟'||landmarks[e.land].some(p=>p.name===e.place))&&
    (e.caption===''||e.caption==='plain'||e.land==='snow'&&isLine(e.caption)||findPin(e.caption)?.land===e.land)
}
function open(){
  return new Promise<IDBDatabase>((resolve,reject)=>{
    const request=indexedDB.open(database,1)
    let stopped=false
    const unavailable=()=>{stopped=true;clearTimeout(timer);reject(Error('No local album'))}
    const timer=window.setTimeout(unavailable,4000)
    request.onblocked=request.onerror=unavailable
    request.onupgradeneeded=()=>{
      request.result.createObjectStore('index',{keyPath:'id',autoIncrement:true})
      request.result.createObjectStore('images')
    }
    request.onsuccess=()=>{
      clearTimeout(timer)
      const db=request.result
      if(stopped){db.close();return}
      db.onversionchange=()=>db.close()
      resolve(db)
    }
  })
}
async function transaction<T>(write:boolean,fn:(list:IDBObjectStore,images:IDBObjectStore,finish:(result:T)=>void)=>void){
  const db=await open()
  try{
    return await new Promise<T>((resolve,reject)=>{
      const tx=db.transaction(['index','images'],write?'readwrite':'readonly')
      let result:T
      tx.oncomplete=()=>resolve(result)
      tx.onabort=()=>reject(tx.error||Error('Album unavailable'))
      fn(tx.objectStore('index'),tx.objectStore('images'),value=>{result=value})
    })
  }finally{db.close()}
}
export async function storePrint(picture:HTMLImageElement,exposure:Exposure,caption:string){
  if(!jpeg(picture.src)||caption!==''&&caption!=='plain'&&!exposure.quotes.includes(caption))throw Error('Invalid print')
  return saveImage(picture,{land:exposure.land,place:exposure.place,caption})
}
export async function storeRoute(picture:HTMLImageElement,land:Land,verse:string,paper:boolean){
  if(!jpeg(picture.src)||!isLine(verse))throw Error('Invalid journey')
  return saveImage(picture,{land,place:'',kind:routeId,caption:verse,paper})
}
export async function storePair(picture:HTMLImageElement){
  if(!jpeg(picture.src))throw Error('Invalid diptych')
  return saveImage(picture,{land:'snow',place:'照雪梅',kind:'plum-pair',caption:''})
}
async function saveImage(picture:HTMLImageElement,info:Omit<Entry,'id'|'thumb'>){
  const data=picture.src
  await picture.decode()
  if(picture.src!==data)throw Error('Image changed')
  const small=document.createElement('canvas')
  small.width=264;small.height=Math.round(264*picture.naturalHeight/picture.naturalWidth)
  small.getContext('2d',{alpha:false})!.drawImage(picture,0,0,small.width,small.height)
  const thumb=small.toDataURL('image/jpeg',.86)
  return transaction<boolean>(true,(list,images,finish)=>{
    // Counting and inserting in one transaction prevents races between tabs.
    const count=list.count()
    count.onsuccess=()=>{
      if(count.result>=limit){finish(false);return}
      const add=list.add({...info,thumb})
      add.onsuccess=()=>{images.add(data,add.result);finish(true)}
    }
  })
}
function listEntries(){
  return transaction<Entry[]>(false,(list,_,finish)=>{
    const rows=list.getAll(undefined,limit)
    rows.onsuccess=()=>finish(rows.result.filter(valid).reverse())
  })
}
export function deletePhoto(id:number){
  return transaction<boolean>(true,(list,images,finish)=>{
    list.delete(id);images.delete(id);finish(true)
  })
}
function readPhoto(id:number){
  return transaction<{entry:Entry;src:string}|undefined>(false,(list,images,finish)=>{
    const entry=list.get(id),image=images.get(id)
    image.onsuccess=()=>finish(valid(entry.result)&&jpeg(image.result)?{entry:entry.result,src:image.result}:undefined)
  })
}
const title=(row:Entry)=>row.kind==='plum-pair'?'一窗两景':row.kind===routeId?'三站纪念笺':row.place||lands[row.land].label
function guidance(root:HTMLElement,text:string){
  const message=document.createElement('p')
  message.className='album-empty';message.textContent=text;root.replaceChildren(message)
}
export const album=`<div class="pad">
  <p class="eyebrow"><span></span>山河行记 · 本机相册</p><h2 id="heading">我的留影</h2>
  <div id="prints" aria-live="polite">正在翻看留影…</div>
  <p class="caption">最多保存 ${limit} 张，仅留在当前浏览器。清理网站数据会丢失留影。</p>
  <div class="foot-actions"><button data-do="journal" class="secondary">${icon('journal')}我的行记</button><button data-do="close" class="primary">回到游境</button></div></div>`
export async function listPrints(root:HTMLElement,flat:boolean){
  try{
    const items=await listEntries()
    if(!root.isConnected)return
    if(!items.length){
      guidance(root,flat?'还没有留影。进入三维游境后点相机即可取景。':'还没有留影。回到游境点相机，拍下你喜欢的一角。')
      return
    }
    const grid=document.createElement('div');grid.className='prints'
    for(const item of items){
      const button=document.createElement('button'),thumb=new Image(),label=document.createElement('span')
      button.dataset.photo=String(item.id)
      thumb.alt='';thumb.src=item.thumb
      label.textContent=title(item)
      button.append(thumb,label);grid.append(button)
    }
    root.replaceChildren(grid)
  }catch{guidance(root,'浏览器暂时无法打开本机相册。取景后仍可直接保存图片。')}
}
export const albumEntry=`<div id="album-entry" aria-live="polite"><div class="pad"><h2 id="heading">我的留影</h2>正在展卷…</div></div>`
export async function showPrint(root:HTMLElement,id:number){
  try{
    const data=await readPhoto(id)
    if(!root.isConnected)return
    if(!data)throw Error('Missing photo')
    const {entry,src}=data,s=isLine(entry.caption)?{quote:line(entry.caption),book:creditFor(entry.caption)}:findPin(entry.caption)?stories[entry.caption]:undefined
    root.innerHTML=`<div class="proof${entry.kind===routeId?' bound-proof':''}">
      <div class="photo-paper"><img alt=""></div>
      <div class="proof-tools">
        <h2 id="heading">${title(entry)}</h2>
        <p id="verse">${entry.kind===routeId?(entry.paper?'纸本配图':'三维留影')+' · '+lands[entry.land].label+'<br>':''}${entry.kind==='plum-pair'?'照雪梅 · 两次三维取景<br>借《林泉高致集》的看山方法观察梅枝。':s?s.quote+'　'+s.book:lands[entry.land].label+' · 游境留影'}</p>
        <div class="proof-actions"><button class="secondary" data-do="album">全部留影</button>
          <a class="primary" id="keep">${icon('picture')}另存图片</a></div>
        <button class="plain remove" data-remove="${id}">移除这张</button>
      </div></div>`
    const picture=root.querySelector('img')!,link=root.querySelector<HTMLAnchorElement>('#keep')!
    picture.alt='山河行记 · '+title(entry);picture.src=link.href=src
    link.download='山河行记-'+title(entry)+'.jpg'
  }catch{
    root.innerHTML='<div class="pad"><h2 id="heading">无法读取这张留影</h2><button class="secondary" data-do="album">全部留影</button></div>'
  }
}
export function removePrompt(id:number){
  return `<div class="pad"><h2 id="heading">移除这张留影？</h2>
    <p class="confirm">将从当前浏览器的相册移除，无法撤销。行记印章仍会保留。</p>
    <div class="story-bottom"><button class="secondary" data-photo="${id}">保留</button>
    <button class="primary warn" data-erase="${id}">确认移除</button></div></div>`
}

// Five-stamp proofs are derived from an existing, local journal. Keep just
// one PNG per land, outside the numbered photographs and their index.
// Opening a new print must never evict or replace a personal photograph.
const proofKey=(land:Land)=>'five/v1/'+land
export function cardArchive(land:Land,token:string,stillCurrent:()=>boolean,png?:string,damaged?:string){
  return transaction<string|undefined>(png!==undefined,(_,images,finish)=>{
    const request=images.get(proofKey(land))
    request.onsuccess=()=>{
      if(!stillCurrent()){finish(undefined);return}
      const prior=request.result
      const src=prior?.src
      const safe=prior?.token===token&&typeof src==='string'&&src.length<7500000&&
        src.startsWith('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAA+gAAAU')&&
        /^[A-Za-z0-9+/]+=*$/.test(src.slice(22))
      // Use the winner if two tabs paint at once.
      if(!png||(safe&&damaged!==src)){
        finish(safe?src:undefined)
      }else{
        if(png.length>=7500000){finish(undefined);return}
        images.put({token,src:png},proofKey(land));finish(png)
      }
    }
  })
}
export function clearCardArchive(){
  return transaction(true,(_,images,finish)=>{
    images.delete(proofKey('snow'));images.delete(proofKey('river'));finish(true)
  })
}
