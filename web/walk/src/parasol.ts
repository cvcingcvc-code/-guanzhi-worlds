import {Kit,wood,copper,inkPaper,robe,tint,type V} from './kit'
import {TAU} from './places'

const cane=0x945226,red=0xac3021,rim=0x6a2920,thread=0xf0bd68
// Occlusion envelope for the top of the parasol in grip space. Each row
// is [bottom, top, radius] in metres. Keep the empty space above the
// rim free for sight lines instead of filling it up to the ferrule.
export const canopyProfile=[
  [.904,1.17,.698],
  [1.164,1.282,.386],
  [.87,1.367,.066]
] as const

// The origin is the centre of the grip. Each sector of the paper rests on
// a curved bamboo rib. The sliding runner and stays meet the actual hub.
export function parasol(k:Kit,near:boolean){
  const count=near?28:18
  const vertex=(t:number,i:number,lift=0):V=>{
    const a=TAU*i/count,r=t*.678
    return [Math.sin(a)*r,1.27-t*.152-t*t*.112+lift,Math.cos(a)*r]
  }
  k.pole(0,-.166,0,1.5,.0135,cane,wood,near?9:6)
  k.pole(0,-.18,0,.224,.022,rim,wood)
  k.pole(0,.874,0,.081,.031,rim,wood)
  k.pole(0,1.236,0,.049,.061,rim,wood,10,.041)
  k.pole(0,1.286,0,.009,.045,thread,copper)
  const panels=near?[0,.071,.436,.701,.854,.872,.95,.968,1]:[0,.71,.94,1]
  for(let i=0;i<count;i++){
    for(let j=1;j<panels.length;j++){
      const u=panels[j-1],v=panels[j]
      const paper=v===1?rim:v===.968||v===.872?thread:v===.95||v===.071?red:0xd86132
      const col=tint(paper,.951+(i%2)*.051+.061*Math.sin(i*4.38))
      k.quad(vertex(u,i),vertex(v,i),vertex(v,i+1),vertex(u,i+1),col,inkPaper,tint(col,1.04))
    }
    if(!near)continue
    k.bar(vertex(0,i,-.019),vertex(.436,i,-.009),.0058,cane,wood,4,.007)
    k.bar(vertex(.436,i,-.009),vertex(.79,i,-.01),.007,cane,wood,4,.0051)
    k.bar(vertex(.79,i,-.01),vertex(1.018,i,-.004),.0051,cane,wood,4,.0039)
    k.bar([0,.919,0],vertex(.436,i,-.014),.0049,cane,wood,4)
    k.bar(vertex(.881,i,.003),vertex(.939,i+.49,.003),.003,thread,robe,3)
    k.bar(vertex(.939,i+.49,.003),vertex(.881,i+1,.003),.003,thread,robe,3)
    if(i%4===0){
      const end=vertex(1,i),tie:V=[end[0],end[1]-.034,end[2]]
      k.bar(end,tie,.0038,red,robe,4)
      k.bar(tie,[tie[0],tie[1]-.051,tie[2]],.006,thread,robe,5,.011)
    }
  }
  if(near){
    k.pole(0,-.168,0,.014,.023,thread,copper)
    k.pole(0,.037,0,.012,.023,thread,copper)
    k.pole(0,.922,0,.011,.034,thread,copper)
    k.pole(0,1.308,0,.044,.024,rim,wood,9,.013)
    k.ball(0,1.347,0,.014,.015,.014,thread,copper,7,4)
  }
}
