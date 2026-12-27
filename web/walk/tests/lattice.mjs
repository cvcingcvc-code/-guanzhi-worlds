// Check the original joinery centre lines against the nearest cooked
// triangle in the central bay. Source dimensions in scenes/v3/joinery.py.
import {readStudy} from './read-study.mjs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=process.env.BUILD||fileURLToPath(new URL('../../walk-dist/',import.meta.url))
const data=await readStudy(resolve(out,'art/bay.bin'))
const n=data.readUInt16LE(0),full=data.readUInt32LE(4),coarse=data.readUInt32LE(8)
const xyz=i=>[0,2,4].map(a=>data.readInt16LE(12+i*10+a)/2000)
const id=i=>data.readUInt16LE(12+10*n+2*i)
const bay=68/11,span=(bay-.44)/6
const cell=(u,v)=>Math.floor(u*10)*1000+Math.floor(v*10)
const rates=[]
for(const [mode,offset,count,slope] of [['near',0,full,0],['far',full,coarse,0],['left',0,full,-.84],['right',0,full,.84]]){
  const project=i=>{
    const [x,y,z]=xyz(i)
    return [x+slope*(z+2.287),y,z]
  }
  const boxes=new Map()
  for(let i=offset;i<offset+count;i+=3){
    const [[x,y,z],[x1,y1,z1],[x2,y2,z2]]=[0,1,2].map(k=>project(id(i+k)))
    if(Math.max(z,z1,z2)<-2.38||Math.min(z,z1,z2)>-2.177||Math.max(y,y1,y2)<2.49)continue
    const u=x1-x,v=y1-y,p=x2-x,q=y2-y,area=u*q-v*p
    if(Math.abs(area)<1e-10)continue
    const mat=data[12+10*id(i)+9]
    const inside=(a,b)=>{
      const dx=a-x,dy=b-y
      const l=(dx*q-dy*p)/area,r=(u*dy-v*dx)/area
      if(l>=-1e-5&&r>=-1e-5&&l+r<=1.00001)return [z+l*(z1-z)+r*(z2-z),mat]
    }
    for(let a=Math.floor(Math.min(x,x1,x2)*10);a<=Math.max(x,x1,x2)*10;a++)
      for(let b=Math.floor(Math.min(y,y1,y2)*10);b<=Math.max(y,y1,y2)*10;b++){
        const key=a*1000+b
        if(!boxes.has(key))boxes.set(key,[])
        boxes.get(key).push(inside)
      }
  }
  const miss={},total={}
  function check(tag,x,y,light=false,behindPost=false){
    total[tag]=(total[tag]||0)+1
    let high=-2.36,mat=0,fabric=false
    for(const face of boxes.get(cell(x,y))||[]){
      const hit=face(x,y)
      if(hit?.[1]===2)fabric=true
      if(hit&&high<hit[0]){high=hit[0];mat=hit[1]}
    }
    const bad=behindPost?mat!==1||high< -2.21||!fabric:light?mat!==2:mat!==1||high< -2.296
    if(bad){
      miss[tag]=(miss[tag]||0)+1
      if(process.env.LIST&&miss[tag]<=6)console.log(tag,x.toFixed(3),y.toFixed(3),mat,high.toFixed(4))
    }
  }
  for(let leaf=0;leaf<6;leaf++)for(const [lo,hi,trim,rows] of [[2.518,5.558,.206,12],[6.292,7.019,.159,3]]){
    const dx=(span-trim)/3,dy=(hi-lo)/rows,first=(leaf-2.5)*span-dx*1.5
    for(let a=0;a<3;a++)for(let b=0;b<rows;b++){
      const x=first+a*dx,y=lo+dy*b
      for(const t of [.24,.34,.47,.59,.71,.78]){
        if(b)check('rail',x+t*dx,y)
        if(a)check('upright',x,y+t*dy)
      }
      for(const u of [0,1])for(const v of [0,1]){
        const side=(start,shift)=>start===0?shift:1-shift
        check('cut',x+side(u,.115)*dx,y+side(v,.115)*dy)
      }
      for(const u of [.35,.65])for(const v of [.35,.65]){
        // The .156 m deep stiles of the transom cover the leading
        // edge of its gauze when viewed from the side. Require both.
        const stile=lo>6&&(slope<0&&a===2&&u===.65||slope>0&&a===0&&u===.35)
        check(stile?'stile':'silk',x+u*dx,y+v*dy,true,stile)
      }
    }
  }
  console.log(mode,count/3,'tested',total,'missed',miss)
  rates.push(miss)
}
assert.equal(rates[0].upright||0,0)
assert.equal(rates[0].rail||0,0)
assert.equal(rates[0].silk||0,0)
assert.equal(rates[0].cut||0,0)
for(const row of rates){
  assert(!row.rail&&!row.upright&&!row.silk&&!row.stile,'retain all primary bars and visible fabric, including in motion')
  assert(!row.cut,'all four views must retain the diagonal cuts, including the distant range')
}
