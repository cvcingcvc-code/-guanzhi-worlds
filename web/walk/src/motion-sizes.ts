// The drawing buffer can be much smaller than the CSS viewport. Keep
// dimensions of submitted moving frames, without keeping a time series
// in the export or forcing WebGL to read pixels or wait.
export const capacity=600
export class MotionSizes{
  private dimensions=new Uint32Array(capacity*2)
  private count=0
  push(width:number,height:number){
    if(!(width>0&&height>0&&width<=0xffffffff&&height<=0xffffffff&&Number.isInteger(width)&&Number.isInteger(height)))return
    const i=2*(this.count++%capacity)
    this.dimensions[i]=width
    this.dimensions[i+1]=height
  }
  result(){
    if(!this.count)return null
    const n=Math.min(capacity,this.count)
    const sizes=new Map<string,{width:number;height:number;frames:number}>()
    // Most recent size wins a tie.
    for(let i=1;i<=n;i++){
      const offset=2*((this.count-i)%capacity)
      const width=this.dimensions[offset],height=this.dimensions[offset+1]
      const key=width+'x'+height
      const sample=sizes.get(key)
      if(sample)sample.frames++
      else sizes.set(key,{width,height,frames:1})
    }
    const area=(r:{width:number;height:number})=>r.width*r.height
    const sorted=[...sizes.values()].sort((a,b)=>b.frames-a.frames)
    return {n,distinct:sorted.length,common:sorted[0],minPixels:Math.min(...sorted.map(area)),maxPixels:Math.max(...sorted.map(area))}
  }
}
