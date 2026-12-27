import {type Landmark,type Point,type Land,clamp,distance,heading,walkable} from './places'
import {direct,path,type Walker} from './navigation'
import type {Resident} from './resident'
import type {Progress} from './progress'
import {icon} from './icons'
import type {Directions} from './directions'

export const callName=(land:Land)=>land==='river'?'送伞人':'扫雪人'

/** Stop short of the other person. Prefer a direct, unobstructed sight line
 * on the same pavement. A canal or a wall rules out a straight-line shortcut. */
export function meet(w:Walker,p:Resident):Landmark|undefined{
  const theta=heading(p,w),d=distance(w,p),land=w.land
  const aim={x:p.x,z:p.z}
  const mark=(pos:Point)=>({
    id:'street-call',land,name:callName(land),token:'问',pos,marker:aim,
    height:1.6,reach:2.65,hint:'走近问路'
  })
  if(d>=1.38&&d<=2.31&&direct(land,w,p))return mark({x:w.x,z:w.z})
  let best=Infinity,dest:Point|undefined
  for(const offset of [0,-.47,.47,-.97,.97,-1.57,1.57,-2.07,2.07,-2.6,2.6,Math.PI]){
    const a=theta+offset
    const q={x:p.x+1.91*Math.sin(a),z:p.z-1.91*Math.cos(a)}
    if(!walkable(land,q.x,q.z)||!direct(land,p,q))continue
    const score=distance(w,q)+Math.abs(offset)*.35
    if(score<best){best=score;dest=q}
    if(!offset&&direct(land,w,q))break
  }
  if(dest&&path(land,w,dest).length)return mark(dest)
}

export function streetTalk(land:Land,flat:boolean,p:Progress,question='',way?:Directions){
  const past=p.has('tea'),met=p.has('bell')
  const winter=land==='snow'
  const intro=winter?'我把路上的雪扫开，你倒可以慢一点。想看雪落在哪儿，还是听一听廊下的声音？':'送完这把伞，我还要过桥。你是想歇一歇，还是在等人？'
  const replies=winter?[
    {ask:'想看雪',id:'catkin',go:'去照雪梅',reply:p.has('catkin')?'回到红梅旁试着挪半步。原先藏在窗框后面的那一枝，露出来了吗？':'西南角有一株红梅。站在枝下，追着一片雪花看。风一吹，它落得还像刚才那么直吗？'},
    {ask:'想听廊下的声音',id:'drum',go:'去东廊击缶',reply:p.has('drum')?'你已经听过缶声。这次读读记载，谁下令，谁动手，又是谁把它写了下来？':'去东廊看看那件陶器，先听缶声，再读不同人的记录。廊子是我们借用的舞台，故事说的是渑池。'}
  ]:[
    {ask:'想歇歇脚',id:'tea',go:'去茶寮试火候',reply:past?'这回别急着落茶。再看一看，小泡挤在锅底和沿边连成一串，中间隔了多久？':'靠水那间茶寮可以坐坐。你留意壶边，水刚有动静和满壶翻滚，听起来一样吗？'},
    {ask:'我在等一个人',id:'bell',go:'上桥听钟',reply:met?'这次换个位置，在桥上朝来路听。人还没到，什么声音会先到呢？':'要是等得心焦，去听雨桥吧。把眼睛从来路上挪开一会儿，听听有多远的声音能过水。'}
  ]
  const answer=replies.find(r=>r.id===question)
  return `<div class="pad encounter${flat?' on-paper':''}">
    <p class="eyebrow"><span></span>${flat?'纸上相逢':winter?'雪中相逢':'巷陌相逢'} · 虚构人物</p>
    <h2 id="heading">${callName(land)}${answer&&way&&answer.id===way.id?`<small class="first-leg">${way.metres>1?`先向${way.first} · 全程约 ${way.metres} 米`:'就在近旁'}</small>`:''}</h2>
    <p class="said">${answer?.reply??intro}</p>
    <div class="talk-actions">${answer?`<button data-do="chat" class="secondary">再问一句</button>
      <button class="primary" data-go="${answer.id}">${icon('route')}${answer.go}</button>`:
      replies.map(r=>`<button class="secondary" data-ask="${r.id}">${r.ask}</button>`).join('')}</div>
    </div>`
}

type Bounds={left:number;right:number;top:number;bottom:number}
// Story pins keep priority. Hide this action when no room remains beside
// the actor. The map entry is available even when the character is off-screen.
export function placeCall(button:HTMLButtonElement,point:Point2|null,b:Bounds,used:Bounds[]){
  if(!point||point.x<b.left||point.x>b.right||point.y<b.top-32||point.y>b.bottom){
    button.hidden=true;return
  }
  if(button.hidden)button.hidden=false
  const w=button.offsetWidth,h=button.offsetHeight
  const left=clamp(Math.round(point.x-w/2),b.left,b.right-w)
  const top=clamp(Math.round(point.y-h-6),b.top,b.bottom-h)
  for(const x of [left,left+w*.8,left-w*.8]){
    if(x<b.left||x+w>b.right||top<b.top)continue
    if(used.some(m=>m.left<x+w+8&&m.right>x-8&&m.top<top+h+8&&m.bottom>top-8))continue
    const transform=`translate3d(${Math.round(x)}px,${top}px,0)`
    if(button.style.transform!==transform)button.style.transform=transform
    return
  }
  button.hidden=true
}
// Short split screens may have no free space directly above the
// umbrella. A nearest available rectangle must be flush with a blocker
// or centred on the requested point along each axis.
export function besideCall(button:HTMLButtonElement,face:Point2,b:Bounds,used:Bounds[]){
  if(!button.hidden)return
  button.hidden=false
  const w=button.offsetWidth,h=button.offsetHeight
  const xs=[Math.round(face.x-w/2),b.left,b.right-w]
  const ys=[Math.round(face.y-h/2),b.top,b.bottom-h]
  for(const rect of used){
    xs.push(Math.ceil(rect.right+8),Math.floor(rect.left-w-8))
    ys.push(Math.ceil(rect.bottom+8),Math.floor(rect.top-h-8))
  }
  let best=Math.max(150,(b.bottom-b.top)*.34)**2,at=''
  for(const x of xs)for(const y of ys){
    if(x<b.left||x+w>b.right||y<b.top||y+h>b.bottom)continue
    const cost=(x+w/2-face.x)**2+(y+h/2-face.y)**2
    if(cost>=best||used.some(m=>m.left<x+w+8&&m.right>x-8&&m.top<y+h+8&&m.bottom>y-8))continue
    best=cost
    at=`translate3d(${x}px,${y}px,0)`
  }
  if(at)button.style.transform=at
  else button.hidden=true
}
type Point2={x:number;y:number}
