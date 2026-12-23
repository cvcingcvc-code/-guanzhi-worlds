import {Kit, type V, wood, leaf, snow, tint, mix} from './kit'
import {TAU} from './places'
import {frost} from './craft'

export function tree(k:Kit,plum=false,scale=1){
  const bark=plum?0x4a3430:0x4b4235,r=k.random
  const lean=plum?.44:.71
  const end:V=[lean,scale*2.93,.07]
  const crook:V=[.06,1.58*scale,.23]
  k.bar([0,-.08,0],crook,.276,bark,wood,10,.196)
  k.bar(crook,end,.199,bark,wood,9,.12)
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    k.bar([0,.69,0],[Math.cos(a)*.44,-.038,Math.sin(a)*.44],.175,0x473529,wood,6,.087)
  }
  for(let i=0;i<8;i++){
    const a=i*2.4,length=scale*(1.26+1.73*r())
    const base=i%2?end:mix(crook,end,r())
    const b:V=[lean+length*.65*Math.sin(a),base[1]+.34+r(),length*.66*Math.cos(a)]
    const tip:V=[lean+length*Math.sin(a),b[1]+.43+r()*.96,length*Math.cos(a)]
    k.bar(base,b,.119,bark,wood,6,.076)
    k.bar(b,tip,.078,bark,wood,5,.025)
    if(plum)k.bar([b[0],b[1]+.055,b[2]],[tip[0],tip[1]+.012,tip[2]],.042,frost,snow,4,.015)
    for(let j=0;j<4;j++){
      const from=mix(b,tip,j/4),q=a+r()*2.2-1.1
      const to:V=[from[0]+Math.sin(q)*.84,from[1]+r()*.83,from[2]+Math.cos(q)*.84]
      k.bar(from,to,.036,bark,wood,4,.008)
      if(plum){
        for(let i=0;i<4;i++){
          const p=mix(from,to,r()),s=.038+.045*r()
          k.ball(...p,s,s*.82,s,tint(r()<.45?0xef4444:0xc51631,.79+r()*.5),leaf,4,2)
          if(i===1)k.ball(p[0]+.03,p[1]+.04,p[2]+.02,.036,.041,.037,0xffbbb6,leaf,4,2)
        }
      }else{
        for(let g=0;g<3;g++){
          const source=mix(from,to,r()),length=.82+r()*2.9
          const color=tint(r()>.5?0x758344:0x3f624c,.73+r()*.45)
          let prev=source
          for(let i=1;i<=9;i++){
            const u=i/9,sg=i%2>0?1:-1
            const p:V=[source[0]+Math.sin(u*2+g)*u*.19,source[1]-u*length,source[2]+u*.25]
            k.quad(prev,[prev[0]+.015,prev[1],prev[2]+.015],[p[0]+.015,p[1],p[2]+.015],p,0x534d2d,leaf)
            for(const d of [-1,1]){
              const v=mix(prev,p,d<0?.28:.72)
              k.tri(v,[v[0]+.047*sg*d,v[1]-.096,v[2]+.029*d],[v[0]+.051*sg*d,v[1]-.236,v[2]+.075*d],tint(color,.8+r()*.42),leaf)
            }
            prev=p
          }
        }
        for(let j=0;j<21;j++){
          const p=mix(from,to,r())
          const x=p[0]+r()*.9-.45,z=p[2]+r()*.9-.45,y=p[1]+r()*.5-.25
          const c=tint(r()>.3?0x536841:0x8d9440,.65+r()*.64)
          const dir=TAU*r(),ax=Math.cos(dir),az=Math.sin(dir)
          k.quad([x,y+.104,z],[x+ax*.034+az*.045,y,z+az*.034-ax*.045],
            [x+ax*.117,y-.15,z+az*.117],[x+ax*.033-az*.046,y,z+az*.033+ax*.046],c,leaf)
        }
      }
    }
  }
}
export function distantPines(k:Kit,x:number,y:number,z:number,s:number,white:boolean){
  const height=s*(white?.74:.82)
  k.pole(x,y,z,height*.81,s*.016,0x2b3026,wood,5)
  for(let i=0;i<8;i++){
    const a=i*2.4,length=s*.17*(1-i*.088),b=y+height*(.3+.074*i)
    const xx=x+length*Math.cos(a),zz=z+length*Math.sin(a)
    k.bar([x,b,z],[xx,b+length*.26,zz],s*.014,0x363931,wood,4,.02)
    const r=s*(.137-i*.006)
    k.ball(xx,b+length*.41,zz,r*1.32,r*.79,r,0x384d43,leaf,6,3)
    if(white)k.ball(xx,b+length*.41+r*.32,zz,r*1.14,r*.52,r*.94,0xe6edf0,snow,6,3)
  }
}
