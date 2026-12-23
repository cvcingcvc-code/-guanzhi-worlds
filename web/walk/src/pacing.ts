// A GPU fence is polled from the next animation frame. Long gaps may include
// compositor pressure. Never infer performance from time spent inside a sheet.
export class Pace{
  private wait=0
  private clear=0
  private resumeAt=0
  private count=0
  get constrained(){return this.wait>=160}
  get rest(){return this.wait}
  reset(){this.wait=this.clear=this.resumeAt=this.count=0}
  resume(now:number){this.resumeAt=now+Math.max(180,this.wait)}
  ready(now:number){return now>=this.resumeAt}
  sample(cost:number,now:number,stationary:boolean){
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
      }
    }else this.clear=0
    if(stationary&&this.wait)this.resumeAt=now+this.wait
  }
}
