import {englishStops} from './stops'
import {englishIndex} from './vocabulary'
import {type Entry,type Facet,facets,knowledge} from './knowledge'

export const roles={person:'人物',place:'地点',object:'物件',period:'时代',event:'事件',theme:'主题'} as const
export type Edge={label:string;type:Facet}
type Entity=Edge&{aliases:string[];members:Entry[]}
const also:Record<string,string[]>={
  王子猷:['王徽之','Wang Ziyou','Wang Huizhi'],戴安道:['戴逵','Dai Andao'],陆羽:['Lu Yu'],
  范钦:['范欽','范东明','Fan Qin'],天一阁:['天一閣','Tianyi Pavilion','Tianyi Ge'],
  宁波:['鄞县','Ningbo'],汉文帝:['刘恒','Emperor Wen of Han'],张继:['Zhang Ji'],全祖望:['Quan Zuwang'],
  王世贞:['王世貞','Wang Shizhen'],钱大昕:['錢大昕','Qian Daxin'],缇萦:['緹縈','Tiying'],张释之:['Zhang Shizhi'],
  姑苏:['苏州','Suzhou'],蔺相如:['Lin Xiangru'],漂母:['洗衣','洗絮'],乌篷船:['乌篷','舟'],陶缶:['缻','缶'],拓本:['拓片','rubbings'],
  书目:['catalogues','書目'],弘历:['Qianlong Emperor'],文源阁:['文源閣'],文渊阁:['文淵閣','Wenyuan Ge (渊)'],谢太傅:['谢安','Xie An'],乡愁:['思乡','想家'],行旅:['旅途'],取舍:['放弃'],建筑:['古建筑','楼阁']
}
function aliasesFor(type:Facet,label:string){
  const aliases=Object.hasOwn(also,label)?[...also[label]]:[]
  const en=englishIndex(type,label)
  if(en&&!aliases.includes(en))aliases.push(en)
  return aliases
}
const weights:Record<Facet,number>={person:8,place:2,object:5,period:1,event:9,theme:6}
const normal=(value:string)=>value.normalize('NFKC').replaceAll('’',"'").toLowerCase().replace(/[\s·—、,.，。?!！？]/gu,'')
export function sameLabel(node:Entity,term:string){
  const q=normal(term)
  return !!q&&[node.label,...node.aliases].some(alias=>normal(alias)===q)
}
const key=(type:Facet,label:string)=>type+'/'+label
function facetsFor(item:Entry){
  return facets.flatMap(type=>item.nodes[type].map(label=>({type,label})))
}
export function createGraph(records:Entry[]){
  const lookup=new Map<string,Entity>()
  const searchable=new Map<Entry,string[]>()
  for(const item of records){
    const words=[item.name,item.stage.name,englishStops[item.stage.pin],item.id,item.en.name,item.en.point,item.kind,item.source.title,item.source.quote,
      item.placeInText,item.summary,item.interpretation,item.reflect]
    for(const {type,label} of facetsFor(item)){
      const k=key(type,label)
      const node=lookup.get(k)||{type,label,aliases:aliasesFor(type,label),members:[] as Entry[]}
      if(!node.members.includes(item))node.members.push(item)
      lookup.set(k,node)
      words.push(label,...node.aliases)
    }
    searchable.set(item,words.map(normal))
  }
  const nodeOf=(edge:Edge)=>lookup.get(key(edge.type,edge.label))
  const entities=[...lookup.values()]
  function match(query:string,by?:Facet,filter?:Edge){
    const q=normal(query.slice(0,100)),scope=filter?nodeOf(filter)?.members||[]:records
    if(!q)return query.trim()?[]:scope
    const scores=new Map<Entry,number>()
    for(const item of scope){
      const hay=by?item.nodes[by].flatMap(v=>[v,...(lookup.get(key(by,v))?.aliases||[])]).map(normal):searchable.get(item)!
      if(hay.some(s=>s===q))scores.set(item,2)
      else if(hay.some(s=>s.includes(q)))scores.set(item,1)
    }
    return [...scores.keys()].sort((a,b)=>scores.get(b)!-scores.get(a)!)
  }
  function neighbours(from:Entry,filter?:Edge){
    const edges=facetsFor(from)
    if(filter&&!edges.some(e=>e.label===filter.label&&e.type===filter.type))return []
    const candidates=new Map<Entry,Edge[]>()
    for(const edge of edges){
      for(const row of nodeOf(edge)?.members||[]){
        if(row===from)continue
        if(!candidates.has(row))candidates.set(row,[])
        candidates.get(row)!.push(edge)
      }
    }
    const rows=[...candidates].map(([item,common])=>{
      const score=common.reduce((s,e)=>s+weights[e.type]/Math.sqrt(nodeOf(e)!.members.length),0)
      common.sort((a,b)=>weights[b.type]-weights[a.type])
      return {item,common,score}
    })
    return rows.filter(r=>!filter||r.common.some(c=>c.label===filter.label&&c.type===filter.type)).sort((a,b)=>b.score-a.score)
  }
  function branches(item:Entry){
    return facets.map(type=>{
      const options=item.nodes[type].map(label=>nodeOf({type,label})!)
      return {type,options}
    })
  }
  return {match,nodeOf,entities,neighbours,branches}
}
export const graph=createGraph(knowledge)
