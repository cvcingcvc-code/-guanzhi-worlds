// A GPU fence is polled from the next animation frame. Long gaps may include
// compositor pressure. Never infer performance from time spent inside a sheet.
export class Pace{
  private wait=0
  private clear=0
  private resumeAt=0
  private count=0
  private first=false
  private warming=false
  get constrained(){return this.wait>=160}
  get rest(){return this.wait}
  get calm(){return this.constrained||this.warming}
  reset(){
    this.first=this.warming=false
    this.wait=this.clear=this.resumeAt=this.count=0
  }
  // Only decorative frames honour this delay. Keep the first scene
  // fully detailed and let a look, tap-to-walk or key interrupt at once.
  arrive(cost:number,now:number){
    this.first=true
    if(cost>75)this.grace(now)
  }
  private grace(now:number){
    this.warming=true
    this.resumeAt=Math.max(this.resumeAt,now+820)
  }
  resume(now:number){
    // On a busy device a reader may close the map and immediately
    // open the journal. Don't fill the interval with a full-size redraw.
    this.resumeAt=Math.max(this.resumeAt,now+Math.max(this.calm?1000:180,this.wait))
  }
  intent(now:number){this.resumeAt=Math.max(this.resumeAt,now+280)}
  ready(now:number){return now>=this.resumeAt}
  sample(cost:number,now:number,stationary:boolean){
    if(this.first){
      this.first=false
      if(cost>75&&stationary)this.grace(now)
    }
    if(cost>95){
      this.clear=0
      this.count=Math.min(3,this.count+1)
      if(this.count>=2||cost>335){
        this.wait=Math.max(this.wait,Math.min(2100,Math.round(cost*1.72)))
      }
    }else if(cost<58){
      this.count=Math.max(0,this.count-1)
      if(++this.clear>=3){
        this.wait=this.wait>180?Math.round(this.wait*.57):0
        this.clear=0
        this.warming=false
      }
    }else this.clear=0
    if(stationary&&this.wait)this.resumeAt=Math.max(this.resumeAt,now+this.wait)
  }
}
