import {knowledge,type Entry,type RefCode} from '../archive/knowledge'
import {createGraph,graph,type Edge} from '../archive/graph'
import type {Intent} from './intent'
import type {Subject,Goal} from './signals'

export const entry:Record<Subject,RefCode>={
  legacy:'fan.gossip',library:'fan.identity',architecture:'terrace',history:'drum',
  journey:'boat',restart:'boat',longing:'bell',craft:'tea',justice:'law',
  language:'catkin',gratitude:'rice',labor:'canal'
}
const complete=(row:Entry)=>!!(row.source.quote&&row.source.links[0]?.startsWith('https://')&&row.source.edition&&row.stage.name&&row.look)
export type Recommendation={item:Entry;kind:'lead'|'other'|'related';goal:Subject;via:Edge[]}

// The graph only accepts existing catalogue rows. A topic is a modern lens,
// never a reason to fabricate a passage or to fill a missing reference.
export function recommendationEngine(catalogue:Entry[],network=createGraph(catalogue)){
  const rows=new Map(catalogue.filter(complete).map(item=>[item.id,item]))
  return (intent:Intent)=>{
    const result:Recommendation[]=[]
    if(intent.topic==='clarify'||intent.topic==='outside')return result
    if(!intent.goals.length)return result
    const main=intent.goals[0]
    const start=(g:Goal)=>rows.get(g.anchor||entry[g.subject])
    const lead=start(main)
    if(!lead)return result
    const add=(item:Entry|undefined,goal:Subject,kind:Recommendation['kind'],via:Edge[]=[])=>{
      if(!item||!rows.has(item.id)||result.length>=3||result.some(r=>r.item.id===item.id))return
      result.push({item,goal,kind,via})
    }
    add(lead,main.subject,'lead')
    for(const other of intent.goals.slice(1))add(start(other),other.subject,'other')
    // No side suggestions to reintroduce a theme the visitor just ruled out.
    if(intent.avoid.length||intent.time==='short')return result
    const next=network.neighbours(lead)
    const ranked=main.subject==='legacy'?next.filter(n=>!!n.item.leaf):next
    for(const {item,common} of ranked){
      if(result.some(r=>r.item.stage.pin===item.stage.pin))continue
      add(item,main.subject,'related',common)
    }
    return result
  }
}
export const recommend=recommendationEngine(knowledge,graph)
