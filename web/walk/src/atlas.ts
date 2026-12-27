import {bridges,type Land,type Landmark,type Point,landmarks,props,lands,TAU} from './places'
import type {Progress} from './progress'
import type {Walker} from './navigation'
import {threshold} from './night'
import {docks,type Skiff} from './boat'

const px=(x:number)=>+(x*10+250).toFixed(2)
const pz=(z:number)=>+(z*10+250).toFixed(2)
function woodcut(land:Land){
  const river=land==='river'
  const rect=(x:number,z:number,w:number,h:number,fill:string,edge='none',r=0)=>
    `<rect x="${px(x-w/2)}" y="${pz(z-h/2)}" width="${w*10}" height="${h*10}" fill="${fill}" stroke="${edge}" rx="${r}"/>`
  const row=(n:number,fn:(i:number)=>string)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  function house(x:number,z:number,w:number,h:number,angle=0){
    const a=w*5,b=h*5
    // Each roof hatch is a disjoint subpath with the same paint. Keep
    // intersections (ridgelines, tree canopies, trails) in separate layers.
    const tiles=row(Math.floor(w*1.65),i=>`M${10-a+i*5} ${-b+2}v${2*b-4}`)
    return `<g transform="translate(${px(x)} ${pz(z)}) rotate(${angle})">
    <rect x="${-a}" y="${-b}" width="${2*a}" height="${2*b}" fill="#5e695e" stroke="#384743"/>
    <path d="M${-a} ${-b}l9 ${b} -9 ${b} M${a} ${-b}l-9 ${b} 9 ${b} M${9-a} 0H${a-9}" stroke="#e4cea0" stroke-width="2" fill="none"/>
    <path d="${tiles}" stroke="#e6d7b6" opacity=".36" fill="none"/>
    </g>`
  }
  let body=rect(0,0,50,50,river?'#c7c69f':'#b2bba7')
  if(river){
    body+=rect(0,0,10.6,50,'#6b9995')
    const waves=row(36,i=>`M${211+(i%3)*14} ${i*14}q8 3 16 0t16 0t16 0`)
    body+=`<path d="${waves}" fill="none" stroke="#c1d9c1" opacity=".54"/>`
    for(const a of [-1,1]){
      body+=rect(a*7.58,0,4.91,44.4,'#e8d8b9','#877859')
      body+=row(8,i=>house(a*13.55,3.41+(i-4)*5.96,5.78,6.64,90))
      body+=row(6,i=>house(a*(20.2+Math.sin(i)*1.4),-18+i*7.3,5.55,4.72,90))
    }
    body+=rect(-12.27,3.4,5.7,5.5,'#ceaf83','#83583d')
    for(const z of bridges){
      body+=rect(0,z,10.8,3.12,'#dfcb9f','#77583e')
      body+=row(16,i=>rect(-4.9+i*.65,z,.041,2.78,'#ad9975'))
    }
    body+=`<g class="map-boat" transform="translate(215 361)"><path d="M0 -40Q-18 -10 -5 42H5Q17 -9 0 -40Z" fill="#a76a36" stroke="#69472a"/><rect x="-6" y="-23" width="12" height="41" rx="3" fill="#364744"/></g>`
  }else{
    body+=rect(0,.4,33.8,37.65,'#dedeca','#4d5549')
    body+=rect(0,5.26,4.2,26.1,'#eae7d3','#c1aa7f')
    body+=rect(0,-12.97,34.2,10.12,'#b7b399','#766f5c')
    body+=rect(0,-15.72,33.64,5.71,'#ddd5bf')
    for(const x of [-11.4,0,11.4]){
      body+=row(12,i=>rect(x,-8.17-i*.409,x?3.6:8.15,.342,'#ded9c4'))
    }
    for(const a of [-1,1]){
      body+=house(a*19.19,0,39.2,5.6,90)
      body+=house(0,a*20.44,33.65,4.87)
      body+=rect(a*7.7,5.4,.148,26.2,'#d0c29b')
    }
    body+=house(0,-20.29,18.1,6.13)
  }
  for(const o of props[land]){
    if(o.kind==='tree'||o.kind==='plum'){
      body+=`<g transform="translate(${px(o.x)} ${pz(o.z)})">${row(6,i=>`<circle cx="${7*Math.cos(i*TAU/6)}" cy="${7*Math.sin(i*TAU/6)}" r="8" fill="${river?'#54724e':'#a7554a'}" opacity=".73"/>`)}</g>`
    }else body+=rect(o.x,o.z,o.r*1.8,o.r*1.8,'#886143','#694632',2)
  }
  return body
}
// Keep touch targets at fixed positions outside the roads, including
// under a moving traveller. Leaders end at real walking destinations.
// The chart is 500 units square. Its narrowest supported size is 176px.
const labels:Record<string,[number,number]>={
  boat:[43,405],tea:[43,275],bell:[43,143],canal:[457,102],rice:[457,341],
  law:[464,402],drum:[464,270],terrace:[464,86],letter:[36,185],catkin:[36,365]
}
const cuts={river:woodcut('river'),snow:woodcut('snow')}
// A static, north-up locator for handouts. Draw exactly the same terrain
// as the walk, but no controls, saved progress, or live positions.
export function locator(land:Land,stand:Point){
  const x=px(stand.x),y=pz(stand.z)
  return `<svg viewBox="0 0 500 500" role="img" aria-label="借景示意，北朝上，朱点为站位">
    ${cuts[land]}
    <path d="M32 60L43 18L54 60L43 51Z" fill="#5a291b"/>
    <circle cx="${x}" cy="${y}" r="40" fill="#7d2219" fill-opacity=".25" stroke="#fff9ec" stroke-width="4"/>
    <circle cx="${x}" cy="${y}" r="21" fill="#a13223" stroke="#fff9ec" stroke-width="7"/>
  </svg>`
}
export function atlas(land:Land,progress:Progress,play=false,trip?:Skiff,only?:Landmark|null){
  const dock=trip||docks[progress.data.pier]
  const points=(only===null?[]:only?[only]:landmarks[land]).map((p,i)=>{
    const [x,y]=labels[p.id]
    const tx=px(p.pos.x),ty=pz(p.pos.z)
    const via=tx+Math.sign(x-tx)*Math.min(Math.abs(tx-x)*.4,Math.abs(ty-y))
    const path=`M${x} ${y}H${via}L${tx} ${ty}`
    const label=play?p.token:i+1
    const collected=!only&&progress.has(p.id)
    const style=`left:${x/5}%;top:${y/5}%;--dx:${(tx-x)/5}cqw;--dy:${(ty-y)/5}cqw`
    return {
      line:`<path d="${path}" class="guide-base"/><path d="${path}" class="guide-ink"/>`,
      button:`<button class="atlas-pin ${collected?'collected':''}" type="button" aria-label="${label}，前往${p.name}，${only?'本机试走':collected?'已集印':'未阅'}" title="${p.name}" data-go="${p.id}" style="${style}">${label}<span class="map-spot" aria-hidden="true"></span></button>`
    }
  })
  return `<div class="atlas ${play?'play-atlas':''}" data-atlas="${land}" role="group" aria-label="${lands[land].label}游览图，点选地标前往">
    <svg viewBox="0 0 500 500" aria-hidden="true">
      ${cuts[land].replace('translate(215 361)','translate('+px(dock.x)+' '+pz(dock.z)+')')}
      <rect x="6" y="6" width="488" height="488" stroke="#f8e4af" fill="none" stroke-width="2"/>
      <path d="M36 24L46 66L36 58L26 66Z" fill="#6d2b1f"/><text x="29" y="85" font-size="16" fill="#432a19">北</text>
      <g class="chart-lines">${points.map(p=>p.line).join('')}</g>
      ${land==='river'?`<g class="lamp-mark" transform="translate(${px(threshold.marker.x)} ${pz(threshold.marker.z)})">
        <path d="M0 0L28 -30" stroke="#85421a" stroke-width="4" fill="none"/>
        <circle cx="0" cy="0" r="5" fill="#ffb637" stroke="#733716" stroke-width="3"/>
        <circle cx="28" cy="-30" r="22" fill="#ffce72" stroke="#6c3615" stroke-width="3"/>
        <text x="28" y="-21" text-anchor="middle" font-weight="bold" font-size="27" fill="#632614">灯</text>
      </g>`:''}
      <polyline class="trail" stroke-width="3.7" stroke="#af3826" stroke-dasharray="7 5" fill="none"/>
    </svg>
    ${points.map(p=>p.button).join('')}
    <span class="walker" aria-label="你的位置"></span>
  </div>`
}
export function mapPosition(el:HTMLElement,w:Walker,trip?:Skiff){
  const pos=trip||w
  if(trip)el.querySelector('.map-boat')?.setAttribute('transform',`translate(${px(pos.x)} ${pz(pos.z)}) rotate(${trip.course*180/Math.PI})`)
  const mark=el.querySelector<HTMLElement>('.walker')!
  mark.style.left=px(pos.x)/5+'%';mark.style.top=pz(pos.z)/5+'%'
  mark.style.transform=`translate(-50%,-50%) rotate(${pos.yaw}rad)`
  el.querySelector('.trail')!.setAttribute('points',[pos,...w.route].map(p=>px(p.x)+','+pz(p.z)).join(' '))
}
export function mapPoint(el:HTMLElement,x:number,y:number):Point{
  const r=el.getBoundingClientRect()
  return {x:50*(x-r.left)/r.width-25,z:50*(y-r.top)/r.height-25}
}
