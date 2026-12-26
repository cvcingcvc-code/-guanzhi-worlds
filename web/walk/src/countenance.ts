import {Kit,complexion,robe,tint,type V} from './kit'
import {TAU} from './places'

// A stylised, original face for the wayfarer. From the chin to the
// crown, set width, front and nape independently. Forward is -Z.
const profile=[
  [1.485,.022,.091,-.051],[1.494,.045,.105,-.011],
  [1.511,.066,.111,.044],[1.525,.078,.114,.067],
  [1.54,.085,.116,.086],[1.555,.092,.115,.098],
  [1.564,.097,.116,.107],[1.574,.101,.117,.116],
  [1.589,.104,.119,.126],[1.604,.104,.119,.132],
  [1.615,.103,.121,.134],[1.629,.105,.124,.136],
  [1.646,.104,.124,.137],[1.683,.101,.118,.132],
  [1.721,.077,.095,.106],[1.747,.039,.042,.063],
  [1.755,.002,.002,.008]
]

const bell=(x:number,r:number)=>Math.exp(-(x*x)/(r*r))
function depth(x:number,y:number,section:number[],cos:number){
  const p=(section[3]-section[2]-(section[3]+section[2])*cos)/2
  if(cos<=0)return p
  const d=Math.abs(x)
  const ridge=.014*bell(x,.015)*bell(y-1.585,.035)
  const tip=.014*bell(x,.016)*bell(y-1.564,.011)+.008*bell(d-.014,.008)*bell(y-1.558,.006)
  const orbit=.006*bell(d-.046,.027)*bell(y-1.605,.012)
  const cheek=.007*bell(d-.056,.031)*bell(y-1.576,.024)
  return p-(ridge+tip+cheek-orbit)*cos
}

// Place the strokes on the same contour as the sculpt. The slight
// projection keeps pupils, lips and brows attached even in profile.
function front(x:number,y:number){
  const b=profile.findIndex(row=>row[0]>y)
  const s=profile[b-1],e=profile[b],f=(y-s[0])/(e[0]-s[0])
  const row=s.map((v,j)=>v+(e[j]-v)*f)
  return depth(x,y,row,Math.sqrt(Math.max(0,1-(x/row[1])**2)))
}

export function visage(k:Kit,skin:number,cords=true){
  const hair=0x271d1e,ink=0x341f1e
  const count=40
  // Give the face and bridge more vertices than the area under the hair.
  k.rings(count,profile.length,complexion,(j,i)=>{
    const row=profile[j],a=TAU*i/count,t=a-.433*Math.sin(a)
    const y=row[0],x=Math.sin(t)*row[1],c=Math.cos(t),z=depth(x,y,row,c)
    const flush=bell(Math.abs(x)-.052,.04)*bell(y-1.568,.031)
    const shade=.979-.148*bell(y-1.649,.041)-.114*bell(y-1.478,.022)+.051*c
      -.105*bell(y-1.556,.008)*bell(x,.02)+.073*bell(y-1.581,.026)*bell(x,.014)
    return [[x,y,z],tint(skin+Math.round(10*flush)*65536-Math.round(9*flush)*256,shade)]
  })
  const stroke=(curve:(t:number,s:number)=>V,n:number,colour:number)=>{
    for(let i=0;i<n;i++)k.quad(curve(i/n,0),curve((i+1)/n,0),curve((i+1)/n,1),curve(i/n,1),colour,complexion)
  }
  for(const side of [-1,1]){
    const face=(x:number,y:number,h=.0016):V=>[side*x,y,front(x,y)-h]
    // Narrow eyes, raised outer corners and a rim of light below the lid.
    const eye=(t:number)=>1.5987+.0033*t
    const lid=(t:number)=>eye(t)+.0056*Math.sin(Math.PI*t)
    stroke((t,s)=>face(.023+.042*t,s?lid(t):eye(t)-.0045*Math.sin(Math.PI*t),.0018),8,0xe6c5a4)
    stroke((t,s)=>face(.037+t*.0145,lid(.333+t*.345)-(s?.0091*Math.sin(Math.PI*t)**.46:0),.0024),7,0x422726)
    stroke((t,s)=>face(.021+.048*t,lid(t)-.0009+s*(.00081+.0028*Math.sin(Math.PI*t)),.0031),9,ink)
    stroke((t,s)=>face(.026+.039*t,lid(t)+.005+s*.0011*Math.sin(Math.PI*t)),6,0xb56a49)
    stroke((t,s)=>face(.019+.063*t,1.619+.007*Math.sin(2.8*t)+.001*t+s*(.0048-.0045*t**3),.0021),8,0x453028)
    stroke((t,s)=>face(.005+.012*t,1.555+.0011*t+.0018*s*Math.sin(Math.PI*t),.0017),4,0x87432e)
    k.ball(side*.103,1.576,-.007,.016,.03,.02,skin,complexion,9,6)
    k.ball(side*.116,1.578,-.007,.0036,.018,.011,0xad694b,complexion,7,4)
  }
  const lip=(t:number,s:number,top:boolean):V=>{
    const x=(t-.5)*.051,f=Math.sin(Math.PI*t)
    const line=1.5282-.0031*f+.0006*Math.cos(Math.PI*6*t)
    const y=line+s*f*(top?.0037+.0016*Math.sin(Math.PI*t*3):-.0049)
    return [x,y,front(x,y)-.0017]
  }
  stroke((t,s)=>lip(t,s,true),12,0x8d4535)
  stroke((t,s)=>lip(t,s,false),12,0xc27359)
  // The neck continues into the head. The hairline is built around the
  // ears, leaving the temples visible beneath the broad brim.
  k.lathe(0,0,.003,[[1.412,.068],[1.493,.061],[1.546,.071]],tint(skin,.82),complexion,16,1.07)
  k.rings(28,7,robe,(j,i)=>{
    const a=TAU*i/28,c=Math.cos(a),t=j/6
    const line=1.488+.181*(.5+.5*Math.tanh(5.13*(c-.19)))+.005*Math.cos(7*a)
    const ear=bell(c-.129,.229)*bell(line+(1.737-line)*t-1.566,.061)
    const r=(.111+.008*Math.sin(3.3*t))*(1-.26*t**4)-.022*ear
    return [[r*Math.sin(a),line+(1.737-line)*t,.014-.146*c*(1-.27*t**4)],tint(hair,.96+.119*Math.cos(17*a))]
  })
  k.ball(0,1.561,.134,.076,.129,.062,hair,robe,12,7)
  for(const side of [-1,1]){
    k.bar([side*.102,1.66,-.042],[side*.102,1.57,-.031],.015,hair,robe,7,.004)
    if(!cords)continue
    // The cords pass in front of the ears, clear the cheeks and meet
    // at the throat, without drawing two lines through the chin.
    const points:V[]=[[side*.151,1.706,-.07],[side*.114,1.563,-.043],[side*.086,1.503,-.046],[0,1.467,-.098]]
    for(let i=1;i<points.length;i++)k.bar(points[i-1],points[i],.0038,0x703d25,robe,6)
  }
}
