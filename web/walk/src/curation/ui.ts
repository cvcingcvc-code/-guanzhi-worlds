export function el<T extends keyof HTMLElementTagNameMap>(tag:T,text='',className=''){
  const e=document.createElement(tag)
  if(text)e.textContent=text
  if(className)e.className=className
  return e
}
export function button(text:string,act:()=>void,style=''){
  const b=el('button',text,style)
  b.type='button'
  b.onclick=act
  return b
}
export function line(...nodes:HTMLElement[]){
  const group=el('div','','cluster')
  group.append(...nodes)
  return group
}
export function field<T extends object,K extends keyof T>(d:T,key:K,title:string,size:number,update:()=>void,hint=''){
  const label=el('label',title)
  const input=size>1?el('textarea'):el('input')
  if(input instanceof HTMLTextAreaElement)input.rows=size
  input.name=String(key)
  input.autocomplete='off'
  input.value=String(d[key])
  input.oninput=()=>{d[key]=input.value as T[K];update()}
  label.append(input)
  if(hint)label.append(el('small',hint))
  return label
}
export function pick<T extends string>(name:string,title:string,options:Record<T,string>,value:T,update:(t:T)=>void){
  const label=el('label',title)
  const s=el('select')
  s.name=name
  for(const k of Object.keys(options) as T[])s.add(new Option(options[k],k))
  s.value=value
  s.onchange=()=>update(s.value as T)
  label.append(s)
  return label
}
export function note(text:string){return el('p',text,'tips')}
