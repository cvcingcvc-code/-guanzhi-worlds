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
    const running=started===undefined?0:performance.now()-started
    const tick=Math.floor((stored+running)/1000),total=route().at(-1)[0]
    const position=Math.floor(((slices[step]||0)+running)/1000)
    const allowance=route()[step][0]-(route()[step-1]?.[0]||0)
    el('clock').textContent=display(tick)
    el('pace').textContent=tick>total?'全程超时 '+display(tick-total):'全程剩余 '+display(total-tick)
    el('part').textContent='本段 '+display(position)+(position>allowance?'　超 '+display(position-allowance):' / '+display(allowance))
    el('part').toggleAttribute('data-late',position>allowance)
    watch.style.width=Math.min(100,tick/total*100)+'%'
    timing.toggleAttribute('data-late',tick>total)
    el('tick').textContent=started!==undefined?'暂停计时':stored?'继续计时':'开始计时'
  }
  // Attribute only running intervals to the page that was actually on
  // screen. Pausing, revisiting and closing the report never reset a visit.
  const slices=[]
  function account(){
    if(started===undefined)return
    const now=performance.now(),spent=now-started
    stored+=spent
    slices[step]=(slices[step]||0)+spent
    started=now
  }
  function recap(){
    const body=el('splits').tBodies[0]
    body.replaceChildren()
    el('splits').hidden=!stored
    el('review').hidden=true
    el('pinpoint').hidden=!stored
    el('question').hidden=!!stored
    if(!stored)return
    let slowest=-1,over=0,late=0
    for(const [i,[end,title]] of route().entries()){
      const plan=end-(route()[i-1]?.[0]||0)
      const actual=Math.floor((slices[i]||0)/1000)
      const row=body.insertRow(),topic=document.createElement('th')
      topic.scope='row';topic.textContent=title
      row.append(topic)
      row.insertCell().textContent=slices[i]?display(actual):'未计'
      row.insertCell().textContent=display(plan)
      if(actual>plan){
        late++
        const extra=actual-plan
        const hint=document.createElement('small')
        hint.textContent='多 '+extra+' 秒'
        topic.append(hint)
        row.dataset.late=''
        if(extra>over){over=extra;slowest=i}
      }
    }
    el('pinpoint').textContent=over?late+' 段超时，最长超出 '+over+' 秒。已暂停，继续时会累加。':
      slices.filter(Boolean).length<route().length?'有些段落未计时。可以从头再练一次。':stored/1000>route().at(-1)[0]?'全程超过建议时长。各段显示整秒，零头也计入全程。':'每段都在建议时长内。哪一步值得多给来宾留一点时间？'
    if(over){
      el('review').hidden=false
      el('review').textContent='回看「'+route()[slowest][1]+'」'
      el('review').onclick=()=>{
        el('finished').close()
        step=slowest;render()
        el('title').focus()
      }
    }
  }
  function pause(){
    clearInterval(task)
    account();started=undefined
    time()
  }
  function toggle(){
    if(started!==undefined){pause();return}
    started=performance.now()
    task=setInterval(time,220)
    time()
  }
  function reset(){pause();stored=0;slices.length=0;time()}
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
      recap()
      el('finished').showModal()
      el('finished').scrollTop=0
      return
    }
    account()
    step=Math.max(0,step+dir)
    render()
  }
  function again(){step=0;reset();render()}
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
