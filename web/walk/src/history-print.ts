import {heard,records,recordAt} from './histories'
import {recording,type Bound} from './path-memory'
import {paper} from './path-paper'
import {findPin} from './places'

export function printHistory(work:Bound,frame?:HTMLCanvasElement){
  const {sheet,c,w,h,line,ink,verm,serif,sans,rule}=paper(frame)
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
