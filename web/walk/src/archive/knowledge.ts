import {allPins,findPin,type Land,type Point} from '../places'
import {stories} from '../stories'
import {notes} from '../culture'
import {gameTexts,type GameKey} from './game-texts'
import {studyOrder,study} from './close-reading'
import {lines,type FanSource,type Key} from './fan'
import type {FanId} from './editions'

export const facets=['person','place','object','period','event','theme'] as const
export type Facet=typeof facets[number]
export type RefCode=GameKey|FanId
export type Entry={
  id:RefCode;name:string;kind:string;placeInText:string
  nodes:Record<Facet,string[]>
  source:{title:string;quote:string;edition:string;links:string[];format:'整理节录'|'录文摘引'}
  stage:{pin:GameKey;location:Point;world:Land;name:string;fiction:true}
  summary:string;interpretation:string;limit:string
  look:string;action:string;reflect:string;audience:string[]
  en:{name:string;point:string;watch:string;today:string;kind:string}
  review:'机核待审';rights:string;revisions:{date:string;note:string}[]
  leaf?:FanId
}
function stage(pin:GameKey):Entry['stage']{
  const {name,pos,land}=findPin(pin)!
  return {pin,location:{...pos},world:land,name,fiction:true}
}
const part=(s:string)=>s.split('·')
const genres:Record<string,string>={
  '人物轶事':'Anecdote','茶事文献':'Tea manual','诗歌意境':'Poem','正史纪事':'Historical account','史传人物':'Historical biography'
}
const collection=(id:string)=>id.includes('/KR3l0002/')?'四部丛刊 · SBCK':id.includes('/KR2a0001/')?'Kanripo · tls':'文渊阁四库全书 · WYG'
function game(id:GameKey):Entry{
  const g=gameTexts[id],s=stories[id],n=notes[id]
  return {id,name:s.title,kind:s.genre,placeInText:n.where,
    nodes:{person:part(g.people),place:part(g.place),object:part(g.objects),period:[s.period],event:[g.event],theme:part(g.themes)},
    source:{title:s.book,quote:s.quote,edition:collection(s.links[0]),links:s.links,format:'整理节录'},stage:stage(id),
    summary:n.event,interpretation:n.reading,limit:s.note,look:n.frames[0].cue,action:g.action,reflect:n.question,
    audience:['公众','入境导览',...(['tea','catkin','boat','bell','rice'].includes(id)?['亲子共读']:['中学研学'])],
    en:{name:g.title,point:g.point,watch:g.watch,today:g.today,kind:genres[s.genre]},
    review:'机核待审',rights:'古籍摘引，现代改写、三维及英注权属待核',
    revisions:[{date:'2026-12-26',note:'复用已定位引文与双机位观察，补充英注、人物与跨篇索引'}]
  }
}

type StagePlan={pin:GameKey;look:string;watch:string;today:string;reflect:string}
const stations:Record<Key,StagePlan>={
  keeper:{pin:'tea',look:'从临水茶寮看桌面。设想只留一枚题签，该告诉后来人什么？',watch:'At the fictional tea table, imagine a label for a future reader.',today:'What would help another person find a book?',reflect:'怎样让下一位读者找到书？'},
  continuity:{pin:'tea',look:'面对茶桌，想象分家时摊开的书目。先看记载的前两个字。',watch:'At the fictional tea table, inspect the first two characters of the account.',today:'If a child chooses a different career, what could you still share?',reflect:'若孩子另有志向，有什么仍值得一起做一次？'},
  circulation:{pin:'letter',look:'看书案上的纸卷，再对读两篇里“书目”和“书籍”的差别。',watch:'Look at the fictional desk. Compare a list of books with the books themselves.',today:'What would you share before lending an irreplaceable object?',reflect:'若有一本孤本，你会先告诉别人什么？'},
  catalogue:{pin:'terrace',look:'留意殿前可反复查找的线索。想象按时代和作者重排一份目录。',watch:'At the fictional terrace, imagine indexing objects by date and author.',today:'What would you record to help another reader?',reflect:'留下怎样的线索，后来的人才能接着查？'},
  buildings:{pin:'terrace',look:'看承霁殿的屋檐和台阶，分清眼前的创作与文中写到的建筑。',watch:'Look up at the imaginary hall. Separate its design from the buildings in these texts.',today:'What changes when an idea travels between buildings?',reflect:'一种做法到了另一处建筑，可能改变什么？'}
}
// Period is the subject of a passage. Qing accounts of a Ming subject
// carry both periods. A theme or object link never asserts a meeting.
const related:Record<FanId,[person:string,period:string,objects:string,event:string,theme:string]>={
  'fan.identity':['范钦','明·清','藏书','天一阁聚书','传承'],
  'fan.place':['朱彝尊','清','藏书','序文述宁波藏书','行旅'],
  'fan.origin':['全祖望','明·清','藏书楼','追记建阁','建筑'],
  'fan.copy':['范钦·全祖望','明·清','藏书·抄本','购书与抄书','传递'],
  'fan.letter':['王世贞·范钦','明','书目·回信','书目互补提议','传递·如何回应'],
  'fan.gossip':['全祖望·范氏二子','明·清','藏书','分书转述','家庭·取舍·传承'],
  'fan.rubbings':['全祖望','清','拓本·书目','全祖望编目','记录·传承'],
  'fan.labels':['全祖望·范钦','明·清','拓本·题签','入藏题签','记录·看见细微'],
  'fan.team':['钱大昕·张芭堂·苇舟','清','拓本','同好往来','传承·共同生活'],
  'fan.record':['钱大昕·张芭堂·苇舟','清','拓本·碑目','钱大昕等编目','记录·劳作'],
  'fan.sort':['钱大昕','清','碑目','钱大昕等编目','传递·记录·传承'],
  'fan.pool':['范钦·全祖望','明·清','水池·藏书楼','追记建阁','建筑'],
  'fan.link':['钱大昕·王世贞','明·清','回信·抄本','重读回信','传递·记录'],
  'fan.imitation':['弘历','清','藏书楼','取天一阁式','建筑·传承'],
  'fan.wenyuan':['弘历','清','藏书楼','取天一阁式','建筑·看见细微']
}
function family(item:FanSource):Entry{
  const {id,title,kind,topic,citation,quote,claim,limit,edition,url,leaf}=item
  const [people,period,objects,event,theme]=related[id]
  const station=stations[topic],task=study(id)
  return {id,name:title,kind,placeInText:'宁波天一阁相关读本 · 不据此确定写作或事件地点',
    nodes:{person:part(people),place:['宁波','天一阁',...(id==='fan.wenyuan'?['文渊阁','文源阁']:id==='fan.imitation'?['文源阁']:[])],
      object:part(objects),period:part(period),event:[event],theme:[...part(theme),lines[topic][0]]},
    source:{title:citation,quote,edition:edition+' · '+leaf,links:[url],format:'录文摘引'},stage:stage(station.pin),
    summary:claim,interpretation:claim,limit,look:station.look,action:task.prompt,reflect:station.reflect,
    audience:['公众','中学研学','入境导览'],
    en:{name:item.enTitle,point:item.en,watch:station.watch+' '+task.question,today:station.today,kind:item.enKind},
    review:'机核待审',rights:'古籍短引与当代词注待权属复核，不含文物图像、测绘或真实馆址模型',
    revisions:[{date:'2026-12-26',note:'固定电子本文本比对，标注传闻、自述与转引，借景坐标不指向真实馆址'}],leaf:id
  }
}
export const knowledge:Entry[]=[...allPins.map(p=>game(p.id as GameKey)),...studyOrder().map(family)]
export function byCode(value:unknown){return knowledge.find(item=>item.id===value)}
