import {paper} from './path-paper'
import {setting,at,type Setting} from './rice-place'
import {notes,together} from './rice-note'
import {foam,seats,mixLine,type TeaNote} from './tea-table'
import {stories} from './stories'
import {studyQuotes} from './practice'

const dark='#183c37',cream='#fff1cf',sand='#e7c594',celadon='#8ec1ac'
const red='#933f2b',slate='#465750'
const rim='#eedbb2'
const names=['Family','Traveler','Me']
const guest=['my family','a traveler','myself']
function oval(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,fill:string){
  c.fillStyle=fill
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()
}
// This diagram uses exactly the placement saved on the 1.5 m table.
// It is not an image of the historical event or of the 3D scene.
function diagram(c:CanvasRenderingContext2D,u:number,key:Setting){
  c.fillStyle=dark;c.fillRect(0,0,1080,464)
  c.fillStyle='#714433';c.fillRect(66,83,948,309)
  c.strokeStyle='#c69a61';c.lineWidth=2
  c.strokeRect(76,93,928,289)
  for(const y of [116,353])for(let i=-1;i<=1;i+=2){
    const x=i>0?982:98
    c.beginPath();c.moveTo(x-i*25,y);c.lineTo(x,y);c.lineTo(x,y+(y>200?-24:24));c.stroke()
  }
  const p=540+at(u)*632
  for(const x of [540-.551*632,p]){
    oval(c,x+7,240,89,85,'#190e0866')
    oval(c,x,225,83,83,rim);oval(c,x,225,78,78,'#254443')
    oval(c,x,225,75,75,x===p?'#fdf5d7':'#85a996')
  }
  if(key==='apart'){
    oval(c,p,225,83,83,'#d7b176');oval(c,p,225,77,77,'#356858')
    oval(c,p,225,21,21,'#174837');oval(c,p,220,17,17,rim)
  }else{
    for(let i=0;i<74;i++){
      const a=i*2.39,r=7.56*Math.sqrt(i)
      oval(c,p+Math.cos(a)*r,225+Math.sin(a)*r,5,2.6,'#caa677')
    }
    c.fillStyle=sand
    for(const x of (key==='between'?[102,p-99]:[102])){
      c.fillRect(x,318,203,6);c.fillRect(x,331,203,6)
    }
  }
}
export function printTable(u:number,tea:TeaNote,english:boolean,frame?:HTMLCanvasElement){
  const {sheet,c,line,rule,serif,sans,ink}=paper()
  const en=Number(english),key=setting(u)
  const text=(zh:string,other:string)=>english?other:zh
  const question=together(u,tea.guest)[en],answer=notes[key][en]
  const teaQuote=studyQuotes.tea[3],mealQuote=stories.rice.quote
  const caption=frame?text('三维重取景','Reframed in 3D'):text('摆席示意','Table diagram')
  const recipients=english?names:seats
  const first=text('分好茶后，我先递给'+seats[tea.guest]+'。','After pouring, I served '+guest[tea.guest]+' first.')
  const teaReading=text('陆羽说，分茶时要让各碗的汤花均匀。','Lu Yu calls for even froth in each bowl.')
  const riceReading=text('漂母给韩信饭吃，怜他挨饿，哪里指望回报。','She fed Han Xin out of pity, expecting nothing back.')
  const teaSource=text(stories.tea.book,'Lu Yu  ·  The Classic of Tea, chapter\u00a05')
  const riceSource=text(stories.rice.book,'Records of the Grand Historian  ·  The Marquis of Huaiyin')
  const unit=text('六勺分茶的顺序  ·  每点计一份汤花','Six scoops in order  ·  One dot per unit of froth')
  const totals=text('各碗汤花  ·  家人、过客、自己   ','Froth for family, traveler and me   ')+mixLine(tea.order)
  const work=text('器物、摆法与分茶为当代设想','Objects, settings and choices are imagined today')
  const parts=tea.order.map((i,k)=>recipients[i]+'\u00a0'+foam[k])
  const title=text('一茶一饭','Tea and rice')
  function right(label:string,y:number,size:number,color=slate){
    c.textAlign='right';line(label,994,y,size,color,sans,445);c.textAlign='left'
  }
  function paragraph(label:string,top:number,limit:number,size:number,color:string){
    const words=english?label.split(' '):Array.from(label.matchAll(/.[，、。！？“”]?/gu),m=>m[0])
    for(let px=size;px>=30;px--){
      c.font='600 '+px+'px '+serif
      const rows:string[]=[]
      let row=''
      for(const word of words){
        const candidate=row+(english&&row?' ':'')+word
        if(row&&c.measureText(candidate).width>900){rows.push(row);row=word}
        else row=candidate
      }
      if(row)rows.push(row)
      if(rows.length>limit)continue
      rows.forEach((r,i)=>line(r,86,top+i*57,px,color))
      return
    }
    throw Error('Text exceeds the available space')
  }
  if(frame)c.drawImage(frame,0,0,1080,464)
  else diagram(c,u,key)
  c.fillStyle='#173830de';c.fillRect(0,400,1080,64)
  line(text('烟 雨 江 南　 /　浣纱埠','RIVER STEPS   /   JIANGNAN'),86,443,27,cream,sans,555)
  right(caption,444,27,cream)
  line(title,82,579,english?78:85,ink,serif,590)
  right(text('我的行记   /   两次选择','TWO CHOICES'),573,28,red)
  rule(627)
  line('“'+teaQuote+'”',82,697,46,ink)
  line(teaSource,89,742,29,slate,sans)
  line(teaReading,86,792,32,ink,sans)
  line(first,86,855,45,red)
  for(const [i,seat] of tea.order.entries()){
    const x=158+153*i
    const col=[dark,'#965140','#526777'][seat]
    oval(c,x,923,54,25,col)
    oval(c,x,918,56,21,'#ddc59a')
    oval(c,x,918,52,18,col)
    for(let n=0;n<foam[i];n++)oval(c,x+(n-(foam[i]-1)*.5)*18,917,5.5,5.5,cream)
    c.textAlign='center'
    line(recipients[seat],x,995,english?29:33,col,sans,143)
    c.textAlign='left'
  }
  line(unit,86,1056,31,slate,sans)
  line(totals,86,1106,31,slate,sans)
  rule(1152)
  line('“'+mealQuote+'”',82,1221,46,ink)
  line(riceSource,89,1266,29,slate,sans)
  line(riceReading,86,1316,32,ink,sans)
  paragraph(answer,1382,2,42,red)
  c.fillStyle=dark;c.fillRect(0,1480,1080,340)
  line(text('留给自己的一问','A question to take home'),86,1552,31,sand,sans)
  paragraph(question,1625,2,44,cream)
  line(text('问境 · 观止山河　 /　','Wenjing   /   ')+work,86,1769,27,celadon,sans)
  const reading=[
    ['q',teaQuote],['small',teaSource],['p',teaReading],
    ['b',first],['small',text('分茶顺序与每勺的汤花','Scoops in order and their froth')],
    ['p',parts.join(' · ')],['small',totals],['q',mealQuote],['small',riceSource],
    ['p',riceReading],['b',answer],['p',question],['small',work]
  ]
  const alt=[title,caption,...reading.map(x=>x[1]),...(english?[stories.rice.book,stories.tea.book]:[])].join('　')
  return {title,alt,caption,reading,url:sheet.toDataURL('image/jpeg',.959)}
}

export async function pressTable(root:HTMLElement,u:number,tea:TeaNote,
  preview?:()=>Promise<HTMLCanvasElement>){
  let frame:HTMLCanvasElement|undefined
  if(preview)try{frame=await preview()}catch{/* Use the labelled table sketch. */}
  if(!root.isConnected)return
  const line=root.querySelector<HTMLElement>('.caption')!
  const controls=root.querySelector<HTMLElement>('.story-bottom')!
  const flip=document.createElement('button'),save=document.createElement('a')
  flip.className='secondary';flip.dataset.language=''
  save.className='primary'
  const print=new Image()
  print.width=1080;print.height=1820
  const read=document.createElement('button'),large=document.createElement('article')
  read.className='meal-read';large.id='meal-large'
  read.setAttribute('aria-controls',large.id)
  large.tabIndex=0;large.hidden=true
  let en=false
  function readable(on:boolean){
    read.setAttribute('aria-expanded',String(on))
    read.textContent=on?(en?'View image':'看成图'):(en?'Large text':'大字读笺')
    print.hidden=on;large.hidden=!on
    large.scrollTop=0
  }
  read.addEventListener('click',()=>{
    readable(large.hidden)
    if(!large.hidden)large.focus({preventScroll:true})
  })
  async function draw(current:boolean){
    flip.disabled=true
    const page=printTable(u,tea,current,frame)
    print.src=page.url
    await print.decode()
    if(!root.isConnected)return
    en=current
    const lang=en?'en':'zh-Hans'
    print.lang=line.lang=save.lang=lang
    print.alt=page.alt
    const title=root.querySelector<HTMLElement>('h2')!
    title.textContent=page.title;title.lang=lang
    large.lang=read.lang=lang
    large.replaceChildren(...page.reading.map(([tag,words])=>{
      const item=document.createElement(tag)
      if(tag==='q')item.lang='zh-Hans'
      item.textContent=words
      return item
    }))
    line.replaceChildren(document.createTextNode(page.caption),read)
    readable(!large.hidden)
    flip.lang=en?'zh-Hans':'en'
    flip.textContent=en?'中文':'English'
    save.href=page.url;save.download=en?'Wenjing-Tea-and-Rice.jpg':'问境-一茶一饭.jpg'
    save.textContent=en?'Save image':'另存图片'
    controls.querySelector('button')!.textContent=en?'Journal':'回行记'
    controls.querySelector('button')!.lang=lang
    root.dataset.page=lang;root.dataset.source=frame?'render':'diagram'
    if(!print.isConnected){
      line.before(print,large)
      controls.append(flip,save)
    }
    flip.disabled=false
  }
  flip.addEventListener('click',()=>void draw(!en).catch(()=>{
    if(root.isConnected){
      flip.disabled=false
      print.src=save.href
      line.replaceChildren(document.createTextNode(en?'Try again':'请重试'),read)
    }
  }))
  await draw(false)
}
