'use strict'
// Browse the package with no server or JavaScript. Only offer the running
// game on the package's own loopback origin, never from a file: document.
if(location.protocol==='http:'&&location.hostname==='127.0.0.1'&&!new URLSearchParams(location.search).has('still')){
  for(const link of document.querySelectorAll('.app'))link.hidden=false
  document.querySelector('#how').textContent='逐步读图，或从图下的入口另开实操。浏览器打印可得到四张横版图。'
}else{
  for(const link of document.querySelectorAll('[href="./index.html"]'))link.hash='still'
}
for(const button of document.querySelectorAll('[aria-controls]')){
  const node=document.getElementById(button.getAttribute('aria-controls'))
  const media=matchMedia('(max-width: 875px)')
  let manual=false
  function show(open){
    button.setAttribute('aria-expanded',String(open))
    button.textContent=open?'收起步骤':'逐步读'
    node.hidden=!open
  }
  show(media.matches)
  button.hidden=false
  media.addEventListener('change',()=>{if(!manual)show(media.matches)})
  button.addEventListener('click',()=>{
    manual=node.hidden!==media.matches
    show(node.hidden)
  })
}
