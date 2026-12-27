'use strict'
// This script also works over file://. All text, images and timekeeping
// are local. Pages opened by the speaker do not report back to this tab.
;(()=>{
  const {tracks,gateways}=__POINTS__
  const el=id=>document.getElementById(id)
  const live=location.protocol==='http:'&&location.hostname==='127.0.0.1'&&location.hash!=='#still'
  const timing=document.querySelector('.timing'),watch=el('watch').firstElementChild
  const two=n=>String(n).padStart(2,'0')
  const display=t=>two(Math.floor(t/60))+':'+two(t%60)
  const route=()=>tracks[el('programme').value]
  const path=id=>'./app/'+gateways[id][1]
  function mapped(url){
    const [main,fragment]=url.split('#')
    return main+(main.includes('?')?'&':'?')+'mode=map'+(fragment?'#'+fragment:'')
  }
  let step=0,started,stored=0,task,previous=0
  const elapsed=()=>stored+(started===undefined?0:performance.now()-started)
  function time(){
    const tick=Math.floor(elapsed()/1000),total=route().at(-1)[0],to=route()[step][0]
    const remaining=total-tick
    el('clock').textContent=display(tick)
    el('pace').textContent=remaining<0?'超时 '+display(-remaining):tick>to?'本段超时 '+display(tick-to):'全程剩余 '+display(remaining)
    watch.style.width=Math.min(100,tick/total*100)+'%'
    timing.toggleAttribute('data-late',tick>to)
    el('tick').textContent=started!==undefined?'暂停计时':stored?'继续计时':'开始计时'
  }
  function pause(){
    clearInterval(task)
    stored=elapsed();started=undefined
    time()
  }
  function toggle(){
    if(started!==undefined){pause();return}
    started=performance.now()
    task=setInterval(time,220)
    time()
  }
  function reset(){pause();stored=0;time()}
  function render(){
    const script=route(),[to,title,words,action,shot,caption,way]=script[step]
    const from=script[step-1]?.[0]||0
    el('still').src='./frames/'+shot+'.jpg'
    el('still').alt=caption
    el('title').textContent=title
    el('line').textContent=words
    el('action').textContent=action
    el('caption').textContent='实机截图 · '+caption
    el('interval').textContent=display(from)+' – '+display(to)
    el('knot').textContent='第 '+two(step+1)+' 段 / '+two(script.length)
    el('prev').disabled=step===0
    el('next').textContent=step===script.length-1?'讲完了':'下一段'
    if(live){
      const [name,,kind]=gateways[way]
      el('go-name').textContent=name
      el('note').textContent=script[step-1]?.[6]===way?'同一路线请在原游戏页继续。重新打开会另开一页。':'另开真实页面。讲稿与计时留在此处。'
      el('open').href=path(way)
      el('map').hidden=!kind
      if(kind)el('map').href=mapped(path(way))
    }
    time()
  }
  function change(dir){
    if(dir>0&&step===route().length-1){
      pause()
      el('result').textContent=stored?'实际计时 '+display(Math.floor(stored/1000))+'，建议 '+display(route().at(-1)[0])+'。':'本次未计时。'
      el('finished').showModal()
      return
    }
    step=Math.max(0,step+dir)
    render()
  }
  function again(){step=0;render();reset()}
  el('programme').selectedIndex=0
  el('programme').onchange=()=>{
    const next=el('programme').selectedIndex
    if(elapsed()&&!confirm('换一份讲稿会从第一段重新计时。继续吗？')){
      el('programme').selectedIndex=previous
      return
    }
    previous=next;again()
  }
  el('again').onclick=()=>{el('finished').close();again()}
  el('tick').onclick=toggle
  el('zero').onclick=reset
  el('prev').onclick=()=>change(-1)
  el('next').onclick=()=>change(1)
  el('zoom').onclick=()=>{
    el('full').src=el('still').src
    el('full').alt=el('still').alt
    el('big').showModal()
  }
  el('help').onclick=()=>el('manual').showModal()
  document.querySelectorAll('[data-dismiss]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
  if(!live)el('figures').href='./explain.html?still'
  if(live){
    el('flag').textContent='本机实操'
    el('ways').hidden=false
    el('in-file').hidden=true
    el('catalog').onclick=()=>el('index').showModal()
    el('light').checked=false
    for(const key of Object.keys(gateways)){
      const link=document.createElement('a')
      link.textContent=gateways[key][0]
      link.href=path(key);link.target='_blank';link.rel='noopener noreferrer'
      if(gateways[key][2]||['sample','query'].includes(key)){
        el('light').addEventListener('change',()=>{link.href=el('light').checked?mapped(path(key)):path(key)})
      }
      el('links').append(link)
    }
  }
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey||e.repeat||e.target.closest('select')||document.querySelector('dialog[open]'))return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      change(e.key==='ArrowRight'?1:-1)
    }
    if(e.code==='Space'&&!e.target.closest('a,button')){e.preventDefault();toggle()}
  })
  render()
})()
