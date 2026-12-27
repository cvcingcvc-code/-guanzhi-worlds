import {studyNames,studyQuotes,type ObjectStudy} from './practice'
import {seats,positions,reflection,type Seat} from './tea-table'

// Content and feedback share the same state machine in either language.
const quotes=studyQuotes.tea
export const practiceZh={
  lang:'zh-Hans',close:'关闭',ready:'正取出器物…',
  provenance:{tea:'临水茶寮　·　《茶经》',drum:'东廊陶缶　·　《史记》'},
  heading:{tea:studyNames.tea,drum:studyNames.drum},
  repeat:'重来',story:'回看故事',exit:'回到游境',serve:'近看奉茶',
  explain:{tea:'器物为今人想象，三档演示水势变化。',drum:'陶缶形制与音色均为模拟。'},
  host:'茶寮主人与奉茶动作为游戏创作。',noHost:'已回到游境。三维茶寮内可近看奉茶。',
  offered:(guest?:Seat)=>guest===undefined?'茶寮主人奉茶 · 拖动环看':'茶寮主人奉茶 · 先给'+seats[guest],
  saved:'已记入行记',temporary:'仅本页有效',
  actions:{hit:'击缶',scoop:'舀水',add:'下茶',pour:'止沸',again:'重煮'},
  describe:(id:ObjectStudy,action:string)=>(id==='tea'?'煮水器':'陶缶')+'，点按'+action+(id==='tea'?'':'，模拟音效'),
  rotate:(touch:boolean,action:string)=>(touch?'拖动旋转':'拖动或按方向键旋转')+' · 点按'+action,
  diagram:(action:string)=>'轻量示意图 · 点按'+action,
  cool:'收火',heat:'添火',scoop:'舀一瓢水',add:'下茶，接着煮',pour:'倒回一瓢水止沸',restart:'再煮一次',
  boiling:['','水中央，几颗小泡初起','器壁边，小泡连成一圈','满锅水翻滚起浪'],
  waves:'茶汤翻涌，溅起细沫',foam:'水势平了，浮沫未散',
  when:'按陆羽的煮茶法，此时该舀水了吗？',
  early:'还早。泡如鱼眼，这是“一沸”。添火再看。',
  late:'迟了。“'+quotes[1]+'” 收火看看前一刻。',
  keep:'“'+quotes[0]+'” 这瓢水先留着，等会儿还有用。',
  rolling:'茶下锅，汤面像奔涌的浪。还记得刚才留的那瓢水吗？',
  settle:'“'+quotes[2]+'” 陆羽把茶汤上的沫饽称作“华”。',
  first:'秦方已记　“'+studyQuotes.drum[0]+'”',
  hit:'击一次缶',again:'再击一次',qin:'秦王',zhao:'赵王',who:'谁',for:'为',strike:'击缶',
  start:'轮到赵国御史记事。先敲一下陶缶。',subject:'替赵国御史落笔。先选击缶的人。',
  guest:'这一声缶响，是为谁而奏？',reverse:'两王的位置颠倒了。赵王鼓瑟，谁击缶？重新选一次。',
  compare:'“'+studyQuotes.drum[1]+'” 两行并读，谁还会只记得赵王鼓瑟？',
  silent:'声音不可用，可继续记事。器形为模拟。',
  divide:'分三盏',undo:'退一勺',return:'放回',clear:'重分',back:'回到锅边',
  seats,positions,reflection,
  source:'《茶经》五之煮 ↗',game:'三盏、六勺、汤花份数及席上人物为游戏设定。',
  save:'记入行记',done:'已记下',retry:'再试保存',update:'更新茶记',
  confirm:'确认替换',failed:'暂未保存',
  noted:'本机行记已保存分盏次序和首盏去向。',lost:'仅本页有效，关闭后可能丢失。',
  overwrite:'可更新本机茶记。按下后需确认替换。',local:'自愿记下本次分盏与首盏去向，仅存本机。',
  conflict:'另一页更新了茶记。本席尚未写入。',replace:'行记只保留最近一席。再按一次替换旧记。',
  changed:'另一页更新了茶记，已保留新记录。',invalid:'行记已变更。请回到游境，重新走到茶寮。',
  cups:(i:Seat,full:boolean)=>'三只茶碗，方向键换盏，按回车'+(full?'递给':'舀给')+seats[i],
  map:'轻量图 · ',adjust:'再点一盏可改选，或放回重分',pick:'点一盏，选先递给谁',
  fill:(touch:boolean):string=>touch?'轻点茶盏，或把茶勺拖到盏上':'点茶盏或拖勺入盏 · 方向键选，回车倒',
  serving:(n:number,flower:number)=>'第 '+n+' / 6 勺　汤花 '+flower+' 份',
  filled:(i:Seat,flower:number)=>seats[i]+'这盏已满 · 汤花 '+flower+' 份',
  question:'茶已分好，先递给谁？',offering:(i:Seat)=>'先递给'+seats[i]+'的那盏茶',
  rules:'每盏两勺。勺里汤花有多有少，你想怎么分？',
  compareFoam:(even:boolean)=>'陆羽写道“'+quotes[3]+'”'+(even?'你把汤和浮沫都分匀了。':'每盏茶一样多，浮沫却不同。'),
  water:['空盏','一勺','已满'],flower:(n:number)=>'汤花 '+n,
  seat:(i:Seat,water:number,flower:number,full:boolean)=>positions[i]+'盏，'+seats[i]+'，'+water+'勺，汤花'+flower+'份'+(full?'，已满，请换盏':''),
  focus:(i:Seat,flower:number)=>positions[i]+'盏 · '+seats[i]+'，汤花 '+flower+' 份'
}
export type PracticeWords=Omit<typeof practiceZh,'seats'|'positions'|'reflection'> & {
  [K in 'seats'|'positions'|'reflection']:readonly [string,string,string]
}
