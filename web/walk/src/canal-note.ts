import type {TeaStatus} from './tea-table'

// First task and the people the reader would make room for. No raw
// captions, stroke coordinates or performance scores enter the journal.
export const sites=['cut','ship'] as const
export type Site=typeof sites[number]
export const roles=['hands','makers','both'] as const
export type Role=typeof roles[number]
export type Labour=`${Site}-${Role}`
export const isLabour=(code:unknown):code is Labour=>
  typeof code==='string'&&sites.some(s=>roles.some(r=>code===s+'-'+r))
export const labourFirst=(code:Labour)=>code.startsWith('ship-')?'ship':'cut'
export const labourRole=(code:Labour)=>roles.find(r=>code.endsWith('-'+r))!
export const jobs={cut:['引水','Water'],ship:['合舟','Boat']}
export const who={hands:['开渠的人','Canal diggers'],makers:['采木造船的人','Timber and boat workers'],both:['两边都写','Both groups']}
export const excerpts={
  hands:'發河南諸郡男女百餘萬，開通濟渠',
  makers:'往江南採木，造龍舟'
}
const reflect={
  hands:['一句“开通”，留下了河的名字。谁能说出一个开渠人的姓名？','The canal is named. What if we knew one worker by name?'],
  makers:['从一棵树到一条船，你想跟着哪双手走一段？','Whose hands would you follow from tree to boat?'],
  both:['眼前一条船，身后两处劳作。讲述时，你会从哪儿说起？','One boat, two kinds of work. Where would your story begin?']
}
export const labourEntry=(code:Labour)=>'先'+jobs[labourFirst(code)][0]+' · '+who[labourRole(code)][0]
const read=(cn:string,en:string)=>`<span lang="zh-Hans">${cn}</span><span lang="en">${en}</span>`
export function labourNote(code:Labour,status?:TeaStatus){
  const first=labourFirst(code),choice=labourRole(code)
  const saved=status==='saved'?read('已写入本机行记','Saved in this browser'):
    status==='session'?read('仅本页保留','Kept on this page only'):
    status?read('另一页已改动，本次未覆盖','Your journal changed. This did not replace the other entry.'):''
  const both=choice==='makers'||choice==='both'&&first==='ship'?['makers','hands'] as const:['hands','makers'] as const
  return `<div class="bridge-note labour-note" data-labour="${code}" data-status="${status??'review'}">
    <b>${read('我先'+jobs[first][0]+'，想在行记里留一笔','I started with the '+(first==='ship'?'boat':'canal')+'. I would include')}</b>
    <p>${read(who[choice][0],who[choice][1])}</p>
    ${both.map(r=>`<div><small>${read(who[r][0],who[r][1])}</small><q lang="zh-Hant">${excerpts[r]}</q>
      ${r==='hands'?read('“百余万”是史书记数，涉及被征发的男女。','The annals say over a million men and women were conscripted. This is a textual figure.'):
        read('同卷另记派人到江南采木造船。','A separate entry records an order to procure timber in Jiangnan and build boats.')}</div>`).join('')}
    <em>${read('今天的追问　'+reflect[choice][0],reflect[choice][1])}</em>
    <small>${read('同卷两处节引，字形依录文，标点今加。模型为创作，两项操作不代表史实先后。','Two excerpts from the cited volume. Punctuation is editorial. Models and the order of play are illustrative.')}</small>
    ${saved?`<small role="status">${saved}</small>`:''}
  </div>`
}
