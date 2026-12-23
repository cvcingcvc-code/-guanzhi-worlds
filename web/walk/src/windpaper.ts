import type {Breeze} from './breeze'

/** An alternate hand-drawn scene, driven by the same grains and gesture state. */
export function windpaper(canvas:HTMLCanvasElement){
  const c=canvas.getContext('2d',{alpha:false})!
  const paper=document.createElement('canvas')
  paper.width=1120;paper.height=780
  const a=paper.getContext('2d')!
  a.scale(2,2)
  const dot=(x:number,y:number,r:number,color:string)=>{
    a.fillStyle=color;a.beginPath();a.arc(x,y,r,0,Math.PI*2);a.fill()
  }
  const wall=a.createLinearGradient(0,0,0,355)
  wall.addColorStop(0,'#331d24');wall.addColorStop(.58,'#973b2b');wall.addColorStop(1,'#481b1e')
  a.fillStyle=wall;a.fillRect(0,0,560,390)
  for(let i=0;i<12;i++){
    a.fillStyle='#52211f';a.fillRect(i<6?i*17:560-(i-5)*17,42,7,273)
  }
  dot(289,186,132,'#9d8c70');dot(289,186,128,'#294153')
  a.save();a.beginPath();a.arc(289,186,117,0,Math.PI*2);a.clip()
  const sky=a.createLinearGradient(0,50,0,282)
  sky.addColorStop(0,'#253b53');sky.addColorStop(1,'#8fb1bc')
  a.fillStyle=sky;a.fillRect(155,40,291,270)
  dot(235,131,21,'#fff4ca')
  for(let i=0;i<2;i++){
    const y=244-i*65,x=318+i*15,w=211-i*135
    a.fillStyle='#28313e';a.fillRect(x-w*.66,y-22,w*1.32,88)
    a.beginPath();a.moveTo(x-w,y-42);a.quadraticCurveTo(x-w*.55,y-30,x,y-78)
    a.quadraticCurveTo(x+w*.55,y-30,x+w,y-42);a.lineTo(x+w*.59,y-18)
    a.lineTo(x-w*.61,y-18);a.closePath()
    a.fillStyle='#243345';a.fill();a.lineWidth=4;a.strokeStyle='#c4d5d5';a.stroke()
    for(let j=-3;j<=3;j++){a.fillStyle='#ffb14b';a.fillRect(x+j*12,y-10,7,21)}
  }
  a.restore()
  a.fillStyle='#2d3039';a.fillRect(0,0,560,27);a.fillRect(0,316,560,41)
  a.fillStyle='#dce6ec';a.fillRect(0,352,560,44);a.fillRect(0,310,560,7)
  a.strokeStyle='#332026';a.lineWidth=10;a.beginPath();a.moveTo(560,252)
  a.lineTo(493,142);a.lineTo(466,78);a.lineTo(297,21);a.stroke()
  for(let i=0;i<36;i++){
    const x=480-4.6*i+24*Math.sin(i*5.3),y=104-2.1*i+27*Math.cos(i*4)
    a.lineWidth=2;a.beginPath();a.moveTo(466-4.6*i,78-i*1.5);a.lineTo(x,y);a.stroke()
    for(let j=0;j<5;j++)dot(x+4*Math.cos(j*1.257),y+4*Math.sin(j*1.257),4,j%2?'#f09298':'#dc505a')
    dot(x,y,1.66,'#ffd87c')
  }
  function paint(model:Breeze){
    if(!c||!canvas.clientWidth||!canvas.clientHeight)return
    const ratio=Math.min(2,devicePixelRatio||1),w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio)
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const s=Math.min(w/490,h/373)
    c.fillStyle='#172d34';c.fillRect(0,0,w,h)
    c.save();c.translate(w/2,h/2);c.scale(s,s);c.translate(-280,-195)
    c.drawImage(paper,0,0,560,390)
    c.save();c.translate(110,18);c.rotate(-model.angle)
    c.fillStyle='#5b2929';c.fillRect(-2,0,4,188)
    c.fillStyle='#be3b26';c.fillRect(-4,133,8,44)
    c.shadowColor='#ff9f3b';c.shadowBlur=23
    c.fillStyle='#ffbf5d';c.beginPath();c.roundRect(-29,43,58,86,18);c.fill()
    c.shadowBlur=0;c.strokeStyle='#d3712e'
    for(let j=-2;j<=2;j++){c.beginPath();c.moveTo(j*10,45);c.lineTo(j*10,126);c.stroke()}
    c.restore()
    c.fillStyle='#fff7dd'
    for(const p of model.grains){
      if(p.age>=p.life)continue
      const scale=620/(5.6-p.z)
      c.save();c.translate(280+p.x*scale,195+(1.55-p.y)*scale);c.rotate(p.angle)
      c.globalAlpha=Math.min(p.kind==='snow'?.74:1,(p.life-p.age)*2)
      const r=Math.max(.89,p.r*scale*.45)
      if(p.kind==='salt')c.fillRect(-r,-r,r*2,r*2)
      else{
        if(p.kind==='tuft'){c.shadowBlur=5;c.shadowColor='#fff' }
        c.beginPath();c.ellipse(0,0,r,p.kind==='snow'?r:r*.37,0,0,Math.PI*2);c.fill()
      }
      c.restore()
    }
    c.restore()
  }
  return {paint,dispose(){paper.width=paper.height=1}}
}
