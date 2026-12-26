import {booklet} from './curation/booklet'
import {parseRef,read,reference} from './curation/archive'
import {Invalid,sheet} from './curation/schema'
import {water} from './curation/sample'
import {el} from './curation/ui'

const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const root=get('packet'),status=get('feedback')
const download=get<HTMLButtonElement>('save'),printButton=get<HTMLButtonElement>('print')
const startHash=location.hash
function tell(msg:string){
  status.textContent=msg
  status.hidden=false
}
function inlineImage(img:HTMLImageElement){
  return fetch(img.src,{credentials:'same-origin',redirect:'error'}).then(async res=>{
    const file=await res.blob()
    if(!res.ok||file.type!=='image/webp'||file.size>850000)throw new Error('cover')
    return await new Promise<string>((resolve,reject)=>{
      const reader=new FileReader()
      reader.onerror=reject
      reader.onload=()=>resolve(String(reader.result))
      reader.readAsDataURL(file)
    })
  })
}
async function save(){
  download.disabled=true
  try{
    const clone=root.cloneNode(true) as HTMLElement
    const art=clone.querySelector('img')!
    try{art.src=await inlineImage(art)}
    catch{art.remove()}
    // Copy only the rendered document and trusted, first-party print styles.
    // The file contains no viewer code, editor ID, private hash or remote image.
    const css=[...document.styleSheets].find(s=>s.href===new URL('./packet.css',location.href).href)
    if(!css)throw new Error('styles')
    const doc=document.implementation.createHTMLDocument(document.title)
    doc.documentElement.lang='zh-Hans'
    const meta=(name:string,value:string)=>{const tag=el('meta');tag.name=name;tag.content=value;return tag}
    const charset=el('meta'),policy=el('meta')
    charset.setAttribute('charset','utf-8')
    policy.httpEquiv='Content-Security-Policy'
    policy.content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"
    doc.head.prepend(charset,policy,meta('viewport','width=device-width,initial-scale=1'),meta('referrer','no-referrer'))
    doc.head.append(el('style',[...css.cssRules].map(r=>r.cssText).join('\n')))
    doc.body.append(clone)
    const file=new Blob(['<!doctype html>\n',doc.documentElement.outerHTML],{type:'text/html;charset=utf-8'})
    const a=el('a')
    a.href=URL.createObjectURL(file)
    a.download='wenjing-field-guide.html';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),60000)
    tell(art.isConnected?'已生成无脚本离线册，请确认浏览器下载。':'已生成无图离线册，封面图片暂不可用。')
  }catch{tell('离线册暂未生成。请试用打印，或检查静态资源后重试。')}
  finally{download.disabled=false}
}
async function load(){
  if(window.self!==window.top)throw new Invalid('请在独立页面打开交付册。')
  let data=sheet(water()),revision=0,key='water'
  if(startHash){
    if(!startHash.startsWith('#draft='))throw new Invalid('版本地址无效。')
    const {id,rev}=parseRef(startHash.slice(7))
    data=(await read(id,rev)).data;revision=rev
    key=reference(id,rev)
    get<HTMLAnchorElement>('back').href='./curate.html#edit='+key
  }
  booklet(root,data,revision)
  status.hidden=true
  const attempt=get<HTMLAnchorElement>('try')
  attempt.href='./?preview=local#draft='+key
  attempt.hidden=false
  document.title='试点交付册 · '+data.title
  root.addEventListener('click',e=>{
    const link=e.target instanceof Element?e.target.closest('a'):null
    if(link?.hash.startsWith('#stop-')){
      e.preventDefault()
      const leaf=document.getElementById(link.hash.slice(1))
      if(leaf){leaf.tabIndex=-1;leaf.focus({preventScroll:true});leaf.scrollIntoView()}
    }
  })
  download.disabled=printButton.disabled=false
  download.onclick=save
  printButton.onclick=()=>window.print()
  const cover=root.querySelector('img')!
  try{await cover.decode()}catch{cover.remove();tell('封面图片未加载。正文、原文与任务可正常使用。')}
}
window.addEventListener('hashchange',()=>{if(startHash!==location.hash)location.reload()})
void load().catch(e=>{tell(e instanceof Invalid?e.message:'本机未找到可靠稿件。请返回工作台检查版本。')})
