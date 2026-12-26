import {docks,type Pier} from './boat'
import {bank,clamp,wrap} from './places'

export const headway=1.76
export const boardTop=.739
export const rim=.521
export const ashoreHeading=(port:Pier)=>port==='boat'?.457:1.41
export const edge=(port:Pier)=>port==='boat'?-1:1
export const slip=(port:Pier)=>({x:edge(port)*5.59,z:docks[port].z+1.159})
const mix=(x:number,y:number,t:number)=>x+t*(y-x)
const ease=(n:number)=>{const t=clamp(n,0,1);return t*t*(3-2*t)}

/** A passage only exists while moored. A save always points to solid land. */
export class Passage{
  time=0
  constructor(readonly port:Pier,readonly aboard:boolean,readonly startFace:number){}
  advance(delta:number){
    this.time=Math.min(headway,this.time+Math.max(0,delta))
    return this.time>=headway
  }
  get t(){return this.time/headway}
  get night(){const a=ease((this.t-.05)/.9);return this.aboard?a:1-a}
  get stroke(){return edge(this.port)*1.66*ease((1-this.night)*4)}
}

/** Six alternating footfalls including the starting and closing half steps.
 * Foot targets are anchored in the world. The torso never drags the stance
 * foot across a plank. The hull end sits lower than the two capstones. */
export function transit(p:Passage,deck:number,sternX:number,sternZ:number){
  const {port,aboard,t}=p,sign=edge(port)
  const from=slip(port),end=docks[port]
  const travel=-sign*(aboard?1:-1)
  const step=clamp((t-.095)/.785,0,1)*6
  const done=clamp((step-.5)/5,0,1)
  const at=(k:number)=>aboard?k:1-k
  const position=(k:number)=>{
    const a=at(k)
    // On the west bank the rowing position is beyond the centreline.
    // Shorten the closing stride and put the lead boot fully on deck.
    const heel=sign<0?.107*clamp(1-Math.abs(a-.8)*5,0,1):0
    return mix(from.x,end.x+sternX,a)+heel
  }
  const x=position(done),z=mix(from.z,end.z+sternZ,at(done))
  const height=(atX:number)=>Math.abs(atX)>5.34?bank:Math.abs(atX)>Math.abs(end.x)+rim?boardTop:deck
  const stride=travel*Math.PI/2
  const finish=aboard?-.244:ashoreHeading(port)
  const face=stride+wrap(p.startFace-stride)*(1-ease(t/.17))+wrap(finish-stride)*ease((t-.829)/.171)
  function foot(side:number){
    const n=Math.min(5,Math.floor(step)),swing=n%2===(side<0?0:1)
    const f=step-n
    const a=position(Math.max(0,n-1)/5),b=position(Math.min(5,n+1)/5)
    const stance=position(n/5)
    const amount=swing?ease(f):0
    const sole=swing?mix(a,b,amount):stance
    const offset=sole-x
    const floor=swing?mix(height(a),height(b),amount):height(stance)
    // The aft deck lies below the cap rail. The ankle may drop only once
    // clear of the projecting board, even when the boat is at its low point.
    const deckEdge=Math.abs(end.x)+rim
    const toe=travel*sign>0?.204:.093
    const heel=travel*sign>0?.093:.204
    const plank=boardTop-(boardTop-bank)*ease((Math.abs(sole)-5.34-heel)/(.25-heel))
    const support=mix(deck,plank,ease((Math.abs(sole)-deckEdge+.32)/(.32-toe)))
    const lift=swing?Math.sin(Math.PI*f)**2*.131+Math.max(0,support-floor):0
    return {x:side*.105,y:floor+lift,z:-travel*offset,lift,pitch:0}
  }
  const left=foot(-1),right=foot(1)
  const stop=(shoe:typeof left)=>shoe.y+.105+Math.sqrt(.862**2-shoe.z**2)
  const swing=Math.cos(Math.PI*step),weight=Math.sin(Math.PI*step)
  const power=ease(step*1.5)*ease((6-step)*1.5)
  const base=left.y-left.lift,other=right.y-right.lift
  const y=(base+other)*.5
  const hips=Math.min(y+.853-.026*weight*weight,stop(left),stop(right))-y
  left.y-=y;right.y-=y
  const gait={hips,left,right,swing:power*swing,weight:power*weight,intensity:power,grade:0}
  return {x,y,z,face,gait}
}
