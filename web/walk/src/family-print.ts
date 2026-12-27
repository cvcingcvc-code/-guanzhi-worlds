import type {Bound} from './path-memory'
import {chapters,lensLabel,perspective,place,visits} from './family'
import {paper} from './path-paper'

export function printFamily(work:Bound,frame?:HTMLCanvasElement){
  const {sheet,c,w,h,line,ink,verm,serif,sans,rule}=paper(frame)
  const lens=work.lens!
  line('问 境　 /　 观 止 山 河',84,112,29,'#f5cf94')
  line('致 后 来 的 人',82,247,78,'#fffaea')
  line('天一阁借景行读　 /　'+lensLabel[lens]+'　 /　'+(frame?'游戏内取景':'文字版 · 无三维取景'),86,357,26,'#ffedc5',sans)
  line(perspective(lens),86,513,31,ink)
  line(work.line,84,601,49,verm)
  visits(lens).forEach((site,i)=>{
    const y=668+i*307,r=chapters[site],ref=r.source
    rule(y)
    c.fillStyle=verm;c.beginPath();c.roundRect(87,y+42,80,83,9);c.fill()
    c.lineWidth=2;c.strokeStyle='#f5d5a2';c.strokeRect(94,y+49,66,69)
    line(r.seal,104,y+102,47,'#ffeacc')
    line(place(site)+'　/　'+r.name,195,y+68,29,ink)
    line(r.choice[work.picks[i]],195,y+120,36,verm,serif,784)
    line(ref.source.quote,87,y+195,34,ink)
    line(ref.kind+'　·　'+ref.source.title+'　节录',88,y+250,25,'#655437',sans,914)
  })
  rule(1600)
  line('朱字为今人心愿，墨字古文为录文摘引。',86,1684,29,ink)
  line('三站均属游戏创作，未复原真实天一阁。',86,1731,26,'#68573e',sans)
  c.strokeStyle='#cfac74';c.lineWidth=3;c.strokeRect(31,31,w-62,h-62)
  c.lineWidth=1;c.strokeRect(39,39,w-78,h-78)
  const img=new Image()
  img.alt='致后来的人，三次选择与三份天一阁文献对读'
  img.src=sheet.toDataURL('image/png')
  return img
}
