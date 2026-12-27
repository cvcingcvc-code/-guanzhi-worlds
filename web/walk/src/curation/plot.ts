import {allPins,findPin,lands,walkable,distance,type Point} from '../places'
import {anchor,placementIssue,type Stop} from './schema'
import {el,button,pick,note,line} from './ui'

const round=(n:number)=>Math.round(n*100)/100
const xy=(point:Point)=>[point.x,point.z].map(n=>n.toFixed(2)).join('，')
export function plot(host:HTMLElement,stop:Stop,update:()=>void){
  const names=Object.fromEntries(allPins.map(p=>[p.id,lands[p.land].label+' · '+p.name]))
  const change=(pin:string)=>{stop.spot=anchor(pin);update();plot(host,stop,update)}
  const spot=stop.spot,p=findPin(spot.pin)!
  const map=el('canvas'),center={x:(p.pos.x+p.marker.x)/2,z:(p.pos.z+p.marker.z)/2}
  map.width=map.height=640
  map.setAttribute('aria-label','局部示意，北朝上。可点图或使用下方微调。')
  const g=map.getContext('2d')
  const point=(u:number,v:number)=>({x:round((u-320)/80+center.x),z:round((v-320)/80+center.z)})
  const X=(a:Point)=>320+(a.x-center.x)*80,Y=(a:Point)=>320+(a.z-center.z)*80
  const layer=el('canvas')
  layer.width=layer.height=640
  const paper=layer.getContext('2d')
  if(paper){
    for(let v=0;v<640;v+=4)for(let u=0;u<640;u+=4){
      const q=point(u+2,v+2)
      paper.fillStyle=!walkable(p.land,q.x,q.z)?'#d3ccbb':placementIssue({...spot,pos:q})?'#f4efdf':'#b1cbbc'
      paper.fillRect(u,v,4,4)
    }
    paper.fillStyle='#294f4555'
    for(let x=0;x<640;x+=80)for(let y=0;y<640;y+=80)paper.fillRect(x-2,y-2,4,4)
    paper.fillStyle='#28453c';paper.font='24px serif';paper.fillText('↑ 北',20,44);paper.fillText('一格 1 米',508,612)
  }
  let mode:'pos'|'marker'='pos'
  const location=el('output'),msg=note('')
  msg.setAttribute('role','status')
  const a=button('人 · 触发点',()=>select('pos')),b=button('旗 · 标记',()=>select('marker'))
  function select(m:typeof mode){mode=m;msg.textContent='';draw()}
  function draw(){
    a.setAttribute('aria-pressed',String(mode==='pos'));b.setAttribute('aria-pressed',String(mode==='marker'))
    location.textContent=`人　${xy(spot.pos)}\n旗　${xy(spot.marker)}`
    if(!g)return
    g.drawImage(layer,0,0)
    function ring(q:Point,r:number,color:string,fill=false){
      if(!g)return
      g.beginPath();g.arc(X(q),Y(q),r,0,Math.PI*2)
      if(fill){g.fillStyle=color;g.fill()}
      else{g.lineWidth=4;g.strokeStyle=color;g.stroke()}
    }
    ring(spot.pos,spot.reach*80,'#153c34')
    if(mode==='marker'){
      g.setLineDash([8,9]);ring(p.marker,144,'#963d29');g.setLineDash([])
    }
    for(const name of (mode==='pos'?['marker','pos']:['pos','marker']) as ('pos'|'marker')[]){
      const q=spot[name]
      if(name===mode)ring(q,33,'#fff9eb',true)
      ring(q,26,name==='pos'?'#18443e':'#953e24',true)
      g.fillStyle='white';g.textAlign='center';g.font='bold 29px serif';g.fillText(name==='pos'?'人':'旗',X(q),Y(q)+10)
    }
  }
  function move(q:Point){
    const next={...spot,[mode]:q}
    const issue=placementIssue(next)
    msg.textContent=issue
    if(issue)return
    spot[mode]=q;draw();update()
  }
  function shift(x:number,z:number){move({x:round(spot[mode].x+x),z:round(spot[mode].z+z)})}
  map.onclick=e=>{
    const r=map.getBoundingClientRect()
    move(point((e.clientX-r.left)*640/r.width,(e.clientY-r.top)*640/r.height))
  }
  function range(key:'reach'|'height',title:string,min:number,max:number,step:number){
    const box=el('label'),value=el('span'),slider=el('input')
    slider.type='range';slider.min=String(min);slider.max=String(max);slider.step=String(step);slider.name=key
    slider.value=String(spot[key])
    const refresh=()=>{value.textContent=title+'　'+spot[key].toFixed(2)+' 米'}
    slider.oninput=()=>{spot[key]=round(Number(slider.value));refresh();update();draw()}
    refresh();box.append(value,slider)
    return box
  }
  const controls=el('div'),wrap=el('div','','plot')
  controls.append(line(a,b),location,note('点图选位，或每次微调 10 厘米。青色可站立，实线圈内触发。虚线圈可放旗。'),
    line(button('西',()=>shift(-.1,0)),button('北',()=>shift(0,-.1)),button('南',()=>shift(0,.1)),button('东',()=>shift(.1,0))),msg)
  wrap.append(map,controls)
  host.replaceChildren(pick('pin','借景地点',names,spot.pin,change),wrap,
    line(range('reach','触发半径',.6,1.8,.1),range('height','标记高度',round(p.height-1),round(p.height+1),.05)),
    button('还原本站位置',()=>change(spot.pin),'subtle'),note('仅移动这篇故事的站位与标记。换景时请复核观察任务。示意图不对应真实遗址。'))
  draw()
  if(distance(spot.pos,spot.marker)<.1)msg.textContent='站位和标记相近，可切换选中目标。'
}
