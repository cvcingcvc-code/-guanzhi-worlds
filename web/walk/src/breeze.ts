import {clamp} from './places'
type Kind='snow'|'salt'|'tuft'
export type Grain={kind:Kind;x:number;y:number;z:number;vx:number;vy:number;vz:number;r:number;angle:number;age:number;life:number;phase:number}

// Distances are in stage metres. Salt follows a short ballistic arc. Light down
// quickly acquires the wind's velocity, with a small lift from the sideways gust.
export class Breeze{
  time=0
  gust=0
  lift=0
  angle=0
  angularSpeed=0
  grains:Grain[]=[]
  private seed=2491
  private random(){return ((this.seed=Math.imul(this.seed,1664525)+1013904223|0)>>>0)/4294967296}
  constructor(){
    for(let i=0;i<214;i++){
      const g=this.grain('snow')
      g.x=this.random()*10-5;g.y=this.random()*4.7;g.z=this.random()*7.5-5.8
      g.r=.009+.026*this.random();g.vy=-.26-this.random()*.42
    }
  }
  private grain(kind:Kind){
    const phase=this.random()*6.28
    const g={kind,x:0,y:0,z:0,vx:0,vy:0,vz:0,r:.02,angle:phase,phase,age:0,life:Infinity}
    this.grains.push(g)
    return g
  }
  blow(x:number,up=0){
    this.gust=clamp(x,-4.6,4.6)
    this.lift=clamp(.42*Math.abs(x)+up,-1.8,3.4)
  }
  scatter(kind:'salt'|'tuft',direction=1){
    const salt=kind==='salt'
    this.grains.length=214
    // Repeat the same gust for both metaphors. Their drag, lift and settling differ.
    this.blow(3.08*direction,.55)
    for(let i=0;i<(salt?122:50);i++){
      const g=this.grain(kind)
      g.x=(this.random()-.5)*(salt?1.2:2.31)-direction*(salt?.57:.86)
      g.y=salt?1.71+this.random()*.6:.27+this.random()*1.56
      g.z=.24+this.random()*1.05
      g.vx=direction*(salt?1.14:1.36)+(this.random()-.5)*(salt?3.45:1.34)
      g.vy=salt?.27+this.random()*2.46:.58+this.random()*1.64
      g.vz=this.random()*.64-.32
      g.r=salt?.019+.029*this.random():.092+.123*this.random()
      g.life=salt?1.75+this.random()*.5:5+this.random()*2.6
    }
  }
  clear(){this.grains.length=214;this.gust=this.lift=this.angle=this.angularSpeed=0}
  advance(dt:number){
    let t=clamp(dt,0,.55)
    while(t>0){
      const h=Math.min(1/90,t)
      t-=h;this.time+=h
      this.gust*=Math.exp(-h*1.32)
      this.lift*=Math.exp(-h*1.78)
      this.angularSpeed+=h*(this.gust*1.42-14.2*this.angle-2.06*this.angularSpeed)
      this.angle+=this.angularSpeed*h
      for(const g of this.grains){
        if(g.age>=g.life)continue
        g.age+=h
        if(g.kind==='salt'){
          g.vy-=9.81*h;g.vx+=.18*(this.gust-g.vx)*h
        }else{
          const light=g.kind==='tuft',swirl=g.phase+this.time*(light?2.4:1.7)
          const flow=this.gust+(light?.44:.185)*Math.cos(swirl)
          g.vx+=(flow-g.vx)*h*(light?3.52:1.76)
          const terminal=light?-.47:-.28-g.r*7.1
          const target=terminal+this.lift*(light?1.18:.41)+.22*Math.sin(swirl)
          g.vy+=(target-g.vy)*h*(light?2.63:1.63)
          g.vz+=(-.24*Math.sin(swirl)-g.vz)*h
        }
        g.x+=h*g.vx;g.y+=h*g.vy;g.z+=h*g.vz
        g.angle+=h*(g.kind==='salt'?4.4:g.vx*.68+Math.sin(this.time+g.phase)*.62)
        if(g.kind==='snow'){
          if(g.y<0)g.y=4.3
          if(Math.abs(g.x)>5)g.x-=Math.sign(g.x)*10
        }else if(g.y<.08){
          g.y=.08;g.vy=g.vy<-.7?-g.vy*.27:0;g.vx*=.8;g.vz*=.8
        }
      }
    }
  }
}
