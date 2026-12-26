import type {Lens} from './guide/signals'
import type {PathMemory} from './path-memory'
import type {Observation} from './culture'

export type PathActivity={dispose:()=>void;pause:(value:boolean)=>void}
export type PathPage='home'|'activity'|'compare'|'finish'|'work'
export type PathControls={
  display:(text:string)=>void;routes:()=>void;begin:(lens?:Lens,restart?:boolean)=>void;leave:()=>void
  show:(page:PathPage,index?:number)=>void;choose:(option:number,paper:boolean)=>void
  rewrite:()=>void;accept:()=>void;finish:(line:string)=>void
  preview:(frame:Observation)=>Promise<HTMLCanvasElement>;sound:(delay:number)=>Promise<void>
}
export type Presenter=(sheet:HTMLDialogElement,book:PathMemory,page:PathPage,at:number,flat:boolean,controls:PathControls,lens?:Lens)=>PathActivity
export const warning=(book:PathMemory)=>book.local?'':`<p class="h-alert" role="status">${book.damaged?'本机旧手记损坏，已保留原件。':'本次无法存入浏览器。'}离开页面会丢失新进度，请在完成后导出。</p>`

// Wait for the image dimensions before scrolling. A premature jump can leave
// the old export control directly underneath the sticky sheet close button.
export async function showPrint(holder:HTMLElement,image:HTMLImageElement,button:HTMLButtonElement,signal:AbortSignal,letter=false){
  await image.decode()
  if(signal.aborted||!holder.isConnected)return
  const head=document.createElement('div'),hide=document.createElement('button')
  head.className='h-print-head'
  hide.type='button';hide.className='secondary';hide.textContent='收起'
  hide.addEventListener('click',()=>{
    holder.replaceChildren()
    button.focus({preventScroll:true})
    button.scrollIntoView({block:'center'})
  },{once:true,signal})
  const caption=document.createElement('p')
  caption.textContent=letter?'家书含个人心愿':'手记含个人题跋'
  head.append(hide,caption)
  const save=document.createElement('a')
  save.download=letter?'观止山河-家书.png':'观止山河-三站历史手记.png'
  save.href=image.src;save.textContent=letter?'另存家书':'另存图片';save.className='primary'
  const note=document.createElement('p')
  note.textContent='可长按图片保存，原典链接见下方。'
  holder.replaceChildren(head,image,note,save)
  hide.focus({preventScroll:true})
  holder.scrollIntoView({block:'start'})
}
