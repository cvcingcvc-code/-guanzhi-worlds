export function paper(frame?:HTMLCanvasElement){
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
  return {sheet,c,w,h,line,ink,verm,serif,sans,rule}
}
