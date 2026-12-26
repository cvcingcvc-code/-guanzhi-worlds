import {heard,records,recordAt} from './histories'
import {recording,type Bound} from './path-memory'
import {findPin} from './places'

export function printHistory(work:Bound,frame?:HTMLCanvasElement){
  const sheet=document.createElement('canvas'),w=sheet.width=1080,h=sheet.height=1820
  const c=sheet.getContext('2d',{alpha:false})!
  const serif='"Noto Serif CJK SC","Songti SC",serif',sans='"PingFang SC","Noto Sans CJK SC",sans-serif'
  const ink='#203d35',verm='#953e2b'
  function line(text:string,x:number,y:number,size:number,color:string,font=serif,max=900){
    c.fillStyle=color;c.font='600 '+size+'px '+font;c.fillText(text,x,y,max)
  }
  function rule(y:number){
    c.fillStyle='#b6a581';c.fillRect(86,y,908,1)
    c.fillStyle='#98462f';c.fillRect(86,y,51,3)
  }
  c.fillStyle='#f9f1df';c.fillRect(0,0,w,h)
  c.fillStyle=ink;c.fillRect(0,0,w,426)
  if(frame){
    const crop=frame.width*426/w
    c.drawImage(frame,0,Math.max(0,(frame.height-crop)/2),frame.width,crop,0,0,w,426)
    const shade=c.createLinearGradient(0,0,w*.7,426)
    shade.addColorStop(0,'#0f222ad9');shade.addColorStop(1,'#13261f4b')
    c.fillStyle=shade;c.fillRect(0,0,w,426)
  }
  line('问 境　 /　观 止 山 河',86,109,31,'#f7d294')
  line(recording.title,82,240,69,'#fffae6')
  line('三站手记　·　'+(frame?'京华游戏内取景':'文字版　/　无三维取景')+'　·　虚构借景',86,346,26,'#fff4d6',sans)
  line('我 的 取 舍',86,519,27,verm)
  line(work.line,86,593,45,ink)
  work.picks.forEach((n,i)=>{
    const y=664+i*319,stage=records[i],pin=findPin(recording.stops[i])!
    rule(y)
    c.fillStyle=verm;c.beginPath();c.roundRect(86,y+52,80,82,10);c.fill()
    c.strokeStyle='#f8dfb7';c.lineWidth=2;c.strokeRect(93,y+59,66,68)
    line(pin.token,102,y+111,47,'#ffeed0')
    line(pin.name+'  /  '+stage.where,197,y+77,30,ink)
    line('今人拟写　'+stage.captions[n],197,y+132,32,verm,serif,797)
    heard(i,n).forEach((quote,j)=>{
      line(quote.words,88,y+191+j*43,30,ink,serif,904)
    })
    line(recordAt(i).book+'　·　节录，繁简与标点整理',88,y+278,24,'#63563c',sans)
  })
  rule(1628)
  line('人物与时地分篇读。讲述的次序，由我选择。',86,1716,30,ink)
  c.lineWidth=2;c.strokeStyle='#be985b'
  c.strokeRect(29,29,w-58,h-58);c.lineWidth=1;c.strokeRect(37,37,w-74,h-74)
  const image=new Image()
  image.alt='记录历史手记，含我的取舍、题跋和三篇原典整理'
  image.src=sheet.toDataURL('image/png')
  return image
}
