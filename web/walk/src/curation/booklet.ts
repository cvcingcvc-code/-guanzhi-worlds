import {type Sheet,type Stop,states,groups,mechanics,target} from './schema'
import {el} from './ui'
import {locator} from '../atlas'
import {lands} from '../places'
import {byCode} from '../archive/knowledge'

const two=(n:number)=>String(n).padStart(2,'0')
const para=(text:string,style='')=>el('p',text,style)
const big=(text:string)=>el('h3',text)
const line=(key:string,text:string)=>{
  const p=para('','line')
  p.append(el('b',key),el('span',text))
  return p
}
const en=(text:string)=>{
  const p=para(text,'en')
  p.lang='en'
  return p
}
function batch<T>(all:T[],n:number,fn:(a:T[],start:number)=>void){
  for(let i=0;i<all.length;i+=n)fn(all.slice(i,i+n),i)
}

function rights(){
  return [
    ['古籍与电子整理','逐条核对版本、引文长度、标点、校注和链接。核清整理权及使用条件。'],
    ['讲解、翻译与题目','复核解释和改编是否准确。登记人工修改、AI 辅助范围和可用渠道。'],
    ['三维模型和原作图像','确认创作者、委托范围、纹理来源，分别落实展示、商用、改作和分发权。'],
    ['软件与声音','保留随构建的 NOTICE.md。核第三方库、音效及使用场所的许可要求。'],
    ['字体与标识','本册优先调用设备字体。印刷、嵌字与标识使用需分别核准。'],
    ['个人信息','不采集姓名、联系方式或真实行踪。记录、拍摄与展示须另征同意。']
  ]
}
function rubric(){
  return [
    ['文本','能从引文指出一个字词，解释它与回答的关系。'],
    ['观察','能说出场景的一处细节，并说明原文是否提及。'],
    ['对话','能说明自己的选择，也能复述同伴的一种不同看法。']
  ]
}
function criteria(){
  return [
    ['路线','按约定顺序走完全部站点。每站记录触发、观察、操作、对读的结果。'],
    ['资料','请专业人员逐项核对出处、版本、英译、历史表述、时代和借景边界。'],
    ['设备','分别在约定手机和电脑验证首屏、控制、到场、切景、低性能降级和恢复。'],
    ['成果','核对中英稿、任务单、行记模板、来源、备份、许可清单和更新说明。'],
    ['维护','另一个测试浏览器导入备份，保存为新稿，改一项后进场重测并复核旧版。'],
    ['研学','经同意组织真实试走，记录有效互动、复述、放弃点和需老师提示的环节。']
  ]
}
export function booklet(root:HTMLElement,d:Sheet,rev:number){
  const pages:HTMLElement[]=[]
  const n=d.stops.length
  const version=rev?'本机第 '+rev+' 版':'江南样稿'
  const duration=10+n*8
  function page(name:string,sub:string,title:string){
    const leaf=el('section','','leaf '+name)
    leaf.id=name
    const marker=el('div','','tag')
    marker.append(el('b','问境 · 观止山河'),el('span',sub))
    const h=el('h2',title)
    leaf.append(marker,h)
    pages.push(leaf)
    return leaf
  }
  const pageName=(title:string)=>[...title].length>24?[...title].slice(0,22).join('')+'…':title
  function table(rows:string[][],kind='criteria'){
    const p=el('div','',kind)
    for(const [label,value] of rows)p.append(line(label,value))
    return p
  }
  function samples(){
    const leaf=page('cover','FIELD GUIDE　/　'+version,'文化体验试点')
    const cover=el('div','','landscape'),art=el('img'),title=el('div','','cover-title')
    const first=target(d.stops[0].spot)
    art.alt=first.land==='river'?'烟雨江南创作场景':'雪落京华创作场景'
    art.src='./art/'+(first.land==='river'?'arch':'axis')+'.webp'
    title.append(el('h1',d.title),en(d.english))
    cover.append(art,title)
    const steps=el('ol','','stages')
    d.stops.forEach((s,i)=>{
      const li=el('li'),a=el('a')
      a.href='#stop-'+i
      a.append(el('small',two(i+1)),el('b',target(s.spot).name),el('span',s.zh.title))
      li.append(a);steps.append(li)
    })
    leaf.append(cover,para(groups[d.group]+'　·　'+n+' 站　·　建议 '+duration+' 分钟','accent'),para(d.goal),en(d.objective),steps,
      para('借景体验，地点与场景为当代创作。试点内审稿，尚需文史、译文与授权复核。','quiet'),
      en('An imaginary setting for close reading. For internal evaluation only.'),
      para('带队页 02　·　讲解从 03 开始　·　学生页 '+two(3+n)+'　·　来源表 '+two(3+n+2*Math.ceil(n/3)),'book-index'))
  }
  function lesson(){
    const p=page('lesson','带队页　/　FACILITATOR','一人观察，一人找证据')
    const brief={
      school:'中学研学，建议两人一组。先不发答案页，读完各自的证据再交换。',
      family:'亲子共读，孩子先指一个细节，成人帮忙读证据。允许改选。不可把选择当作能力测验。',
      general:'公众开放体验。可单人操作，邀请同行者追问一次“你怎么知道”。',
      visitor:'入境导览。先示范中文操作按钮，再按站点读英文讲稿。古籍摘引保留原文。'
    }
    p.append(para(brief[d.group],'accent'),en('One person observes a detail. The other finds evidence in the passage. Switch roles at the next stop.'),
      big('带队节奏'),table([
        ['开卷 5 分','给每组一台浏览器设备和一张观察单。说出今天的问题。先看物件，再读引文。'],
        ['每站 8 分','2 分钟到场观察，2 分钟听讲，2 分钟动手，2 分钟对读。排序要点两次，辨据可重试，立场题不判对错。'],
        ['回看 5 分','每组说出一个字、一件物、一处今天的想象。将选择和理由写在纪念行记上，带走一个未决问题。']
      ]),en('Allow five minutes to open, eight per stop and five to reflect. Ask for one word, one object and one detail created for the game.'),
      big('观察成果'),table(rubric()),
      para('每项记录“自己完成 / 提示后完成 / 尚未观察到”。不据此给个人排名。这里只提供观察方法，未对学生做测评。','quiet'),
      big('使用前'),para('预先试走，标注难字并核对年龄适配。打印学生页与纪念页，讲稿留给带队人。请在安全处停步操作，无需打开相机或定位。'))
  }
  function station(s:Stop,i:number){
    const p=target(s.spot),t=s.zh,u=s.en
    const leaf=page('stop-'+i,two(i+1)+'　/　'+lands[p.land].label+' · '+p.name,t.title)
    leaf.classList.add('station')
    const title=el('div','','spot-title'),lead=el('div'),map=el('figure')
    map.innerHTML=locator(p.land,p.pos)
    map.append(el('figcaption','北 ↑　红点为站位'))
    lead.append(leaf.querySelector('h2')!,en(u.title))
    title.append(lead,map);leaf.append(title)
    const evidence=el('div','','excerpt')
    evidence.append(el('blockquote',s.source.quote),para(s.source.title+'　·　见资料 '+two(i+1),'quiet'))
    const choose=el('div','','responses')
    for(const key of ['a','b'] as const){
      const a=el('div'),reply=key==='a'?'replyA':'replyB'
      a.append(el('strong',(key==='a'?'甲 / A　':'乙 / B　')+t[key]),en(u[key]),para(t[reply]),en(u[reply]))
      choose.append(a)
    }
    const prompt=el('div','','call')
    prompt.append(para(t.question),en(u.question))
    leaf.append(line('观察',t.look),en(u.look),line('讲解',t.voice),en(u.voice),evidence,
      big('互动　·　'+mechanics[s.task]),en(({order:'Order A, then B.',reverse:'Order B, then A.',first:'Evidence supports A.',second:'Evidence supports B.',open:'Both views are welcome.'})[s.task]),prompt,choose,line('带走一问',t.reflect),en(u.reflect))
  }
  function student(stops:Stop[],start:number){
    const p=page('student-'+start,'学生页　/　FIELD NOTES','先看现场，再圈一个字')
    p.classList.add('pupil')
    p.append(para('看实物或场景，记下一个细节。读过引文后，在能作证的字下画线。'),en('Notice one detail. Underline one word from the text that helps you decide.'))
    stops.forEach((s,k)=>{
      const a=el('article')
      a.append(big(two(k+start+1)+'　'+target(s.spot).name),para(s.zh.look),en(s.en.look),el('blockquote',s.source.quote),
        para('我看到的　/　I noticed','write-space'),para('依据与疑问　/　Evidence or doubt','write-space'))
      p.append(a)
    })
    p.append(para('可用自己的语言描述。与同伴交换问题，标记一处有待查证的地方。','quiet'))
  }
  function souvenir(stops:Stop[],start:number){
    const p=page('journal-'+start,'纪念页　/　KEEP THIS PAGE','我的山河行记')
    p.append(para(d.title,'accent'),en(d.english),para('按试走小记抄下自己的选择。你也可以画一件值得记住的物件。'),en('Copy your choices from the walk, or sketch an object you want to remember.'))
    stops.forEach((s,k)=>{
      const block=el('article','','souvenir')
      const card=el('div')
      card.append(big(two(k+start+1)+'　'+target(s.spot).name),para(s.zh.reflect),en(s.en.reflect),para('我的选择　/　I chose','write-space'))
      block.append(el('div',target(s.spot).token,'seal'),card)
      p.append(block)
    })
    p.append(para('想带回生活里做一次的事　/　One thing to try at home','write-space twice'))
  }
  function references(stops:Stop[],start:number){
    const p=page('sources-'+start,'来源表　/　REFERENCES','每一段话从哪里来')
    p.classList.add('references')
    p.append(para('内置引文已做版本定位或文本核对，仍需专家审校。修改过的讲稿、现场与人物关系须另核。','quiet'))
    stops.forEach((s,i)=>{
      const a=el('article'),k=byCode(s.source.code),j=s.index
      a.append(big(two(i+start+1)+'　'+s.source.title),para(s.source.edition+'　·　'+s.source.kind+'　·　'+(k?k.source.format:'自录待核'),'accent'),
        el('blockquote',s.source.quote),para(s.source.limit),
        para([j.people,j.period,j.place,j.event,j.objects,j.theme].join(' / '),'quiet'),para(j.relation,'quiet'),
        para(s.source.rights,'quiet'))
      for(const url of s.source.links){
        if(k){
          const link=el('a',url,'source')
          link.href=url;link.target='_blank';link.rel='noopener noreferrer'
          a.append(link)
        }else a.append(para(url,'source'))
      }
      p.append(a)
    })
  }
  function run(stops:Stop[],start:number){
    const p=page('delivery-'+start,'操作与维护　/　OPERATIONS','现场准备与换版')
    p.append(big('带什么设备'),para('手机、平板或电脑使用支持 ES2022 与 IndexedDB 的现代浏览器，三维需要硬件加速与 WebGL 2。若画面中断，先用轻量图，条件恢复后再切回三维。现场请备一台已验证的电脑和纸质材料。'),
      big('如何开场'),para('用 HTTP 或 HTTPS 服务完整构建目录。打开 curate.html，在文件中恢复可信 JSON。保存后点「试走」。电脑用鼠标和方向键，手机用左摇杆和右侧拖动。引路途中可随时接管，到场点标记。'),
      en('Use the marker to walk. On a phone, move with your left thumb and look around with your right. Tap the marker again when you arrive.'),
      big('本版布点'),para('以米计，北为负 Z 方向。立足点取 X、Z，旗标另列高度。全部为游戏场景坐标。','quiet'))
    const items=stops.map((s,i)=>{
      const q=s.spot
      return [two(i+start+1)+' '+target(q).name,'人 ('+q.pos.x+', '+q.pos.z+')　半径 '+q.reach+'　旗 ('+q.marker.x+', '+q.marker.z+')　高 '+q.height]
    })
    p.append(table(items),big('网络与退路'),para('首次加载需能访问静态文件源。离线时使用同机回环服务或本册与本地录像。工作台和游戏不依赖在线模型。核对外部资料链接另需联网。'),
      big('改稿与保留'),para('每次修改先导出当前方案备份。保留旧版本，重新核对引用与英译，试走后保存新稿，再导出交付册。更换浏览器用备份恢复。试走记录随页面离开而结束。'))
  }
  function checklist(){
    const p=page('permission','授权检查　/　RIGHTS','展示前逐项确认')
    p.append(para('请为每项留下来源、权利人、授权范围、期限、署名方式和凭据编号。未取得凭据时保持待核。','accent'))
    for(const [label,value] of rights()){
      const a=el('article')
      a.append(big(label),para(value),para('凭据与使用边界','write-space'))
      p.append(a)
    }
    p.append(para('工作台内置样稿、英译和游戏开发有 AI 辅助。内容自查不构成专业审定或公开、商业使用许可。','quiet'))
  }
  function review(){
    const p=page('accept','项目验收　/　SIGN-OFF','试点记录单')
    p.append(para(d.title+'　·　'+version,'accent'),line('编辑标记',states[d.state]),line('编辑说明',d.note||'暂无记录'),
      para('请按现场结果分别填写通过、退回或未测。记录设备、版本、证据和待修改项，勿填写体验者个人信息。','quiet'))
    for(const [label,value] of criteria()){
      const a=el('article')
      a.append(line(label,value),para('结果与证据','write-space'))
      p.append(a)
    }
    p.append(para('复核岗位与日期　　　　　　　　　　　下次复测','write-space'))
  }
  samples()
  lesson()
  d.stops.forEach(station)
  batch(d.stops,3,student)
  batch(d.stops,3,souvenir)
  batch(d.stops,3,references)
  batch(d.stops,5,run)
  checklist()
  review()
  pages.forEach((p,i)=>{
    const end=el('footer')
    end.append(el('span',pageName(d.title)+'　/　内审稿'),el('b',two(i+1)+'　/　'+two(pages.length)))
    p.append(end)
  })
  root.replaceChildren(...pages)
}
