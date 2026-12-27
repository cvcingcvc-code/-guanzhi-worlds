import {clamp,heading,wrap,type Point,type Landmark} from './places'

type Pixel={x:number;y:number}
type Bounds={left:number;right:number;top:number;bottom:number}
type Viewer=Point&{yaw:number}

/** Hide distant hit areas as a whole. Keep a nearby story operable when looking away. */
export function placeBeacon(button:HTMLButtonElement,pin:Landmark,viewer:Viewer,p:Pixel|null,
  near:boolean,bounds:Bounds,occupied:Bounds[],horizon:number,action='',portrait?:Bounds&{includeEdge?:boolean}){
  const {left,right,top,bottom}=bounds
  const width=right-left,mid=left+width/2
  if(!near&&(!p||p.x<left+24||p.x>right-24||p.y<top+54||p.y>bottom)){
    button.hidden=true;return
  }
  const dx=wrap(heading(viewer,pin.marker)-viewer.yaw)
  const edge=!near?'':!p?(dx<0?'left':'right'):
    p.x<left?'left':p.x>right?'right':p.y<0?'up':p.y>bottom+48?'down':''
  if(button.dataset.edge!==edge){
    if(edge)button.dataset.edge=edge
    else delete button.dataset.edge
  }
  if(button.hidden)button.hidden=false
  button.classList.toggle('near',near)
  const done=button.classList.contains('done')
  const desc=!near?'前往':action||(done?'重读':'读故事')
  if(button.dataset.label!==desc){
    const tag=button.querySelector('small')
    if(tag)tag.textContent=action||(done?'再读':'读故事')
    button.dataset.label=desc
    button.setAttribute('aria-label',desc+' · '+pin.name)
    button.title=pin.name+' · '+desc
  }
  const half=button.offsetWidth*.5,height=button.offsetHeight
  let x=clamp(edge==='left'?left:edge==='right'?right:p?.x??mid,left+half,right-half)
  let aim=edge==='up'?top:edge==='down'?bottom:edge?horizon:p?.y??horizon
  if(!edge&&near&&Math.abs(x-mid)<width*.088)aim=Math.min(aim,horizon)
  let y=clamp(aim,top+height,bottom)
  // Keep the local action available without pinning a label to a face.
  // Prefer the original pointer, then move it just high enough or to
  // the nearest free side. The pin's actual walking target never moves.
  if(portrait&&(!edge||portrait.includeEdge)&&x+half>portrait.left&&x-half<portrait.right&&y>portrait.top&&y-height<portrait.bottom){
    if(portrait.top>=top+height)y=portrait.top
    else{
      const a=portrait.left-half,b=portrait.right+half
      const canLeft=a>=left+half,canRight=b<=right-half
      if(canRight&&(!canLeft||Math.abs(x-a)>=Math.abs(x-b)))x=b
      else if(canLeft)x=a
      else if(portrait.bottom+height<=bottom)y=portrait.bottom+height
    }
  }
  const rect={left:x-half,right:x+half,top:y-height,bottom:y}
  if(!near&&occupied.some(b=>b.left<rect.right+20&&b.right>rect.left-20&&b.top<rect.bottom+24&&b.bottom>rect.top-24)){
    button.hidden=true;return
  }
  occupied.push(rect)
  const transform=`translate3d(${Math.round(x)}px,${Math.round(y)}px,0) translate(-50%,-100%)`
  if(button.style.transform!==transform)button.style.transform=transform
}
