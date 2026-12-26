import {type Context,type Goal,type Lens,type Subject,type Topic,context,lens,normalize,parts,refused,signal,unsupported} from './signals'

export type Intent=Context&{
  topic:Topic
  goals:Goal[]
  avoid:Subject[]
  lens?:Lens
  time?:'short'|'long'
  boundary?:'scope'|'other'|'partial'
  phase:'ask'|'confirm'|'limit'
}
export const initial=():Intent=>({audience:'public',lang:'zh',topic:'clarify',goals:[],avoid:[],phase:'ask'})
const query=/故事|人文|文化|介绍下|有什么|逛逛|散[步心]|随便|随意|体验|看看|游览|游玩|旅行|走走|看看|迷茫|茫然|累了|[心好挺太很点]累|孤独|难过|心里|烦|低落|焦虑|离开|难受|不知道|不开心|读书|看书|变化|推荐一个|来看看|古人|心情|人生|选择|学[生校]|亲子|旅[行程游]|活动|朋友|分歧|后悔|孩子|意见|困惑|犹豫|家庭|不容易|从哪|开场|从头来|重新开始|打算|中英文|英语|英文|中文|研学|爷爷|父母|游客|需要.{0,3}导览|讲解|入境|外宾|看什么|你好|您好|古代|\b(hello|story|visit|activity|culture|tour|guests?|recommend)\b/
const continued=/^(想知道更多|如果|还想|然后呢|接下去|再详细|详细一点|有没有其他|他不|她不|她的|他的|这件|好|是|确认|就|行|对|想|继续|重新|回来|下一|可以|为什么|讲讲|想想|看一下|动手|走吧|出发|带我|来[吧点]|你选|我[会要在]|这个|第[一二三]|怎[么样]|再来|我选|我还|暂时|时间|能不能|直接|没[有问]|不急|算了|明白|嗯|好的|没错|试|[一二三四五六七八九十\d].{0,3}[分秒时]|ok\b|yes\b|go\b|please\b|continue\b)/
const replace=/改为|改看|换成|换个|改聊|改成|而是|只(想|看|问|要)|(?:^|[,，])(?:更想|重选|换一条)/
const add=/^还想|^也想|^另外|^还有|^顺便|^接着/
const offMap=/故宫|博物院|莫高窟|埃及|金字塔|东京|北京天安门|罗马|三星堆|长城|兵马俑|西湖|颐和园|拙政园|敦煌|巴黎|埃菲尔|大英博物馆|长安城复原/
export function advance(previous:Intent,utterance:string):Intent{
  const s=normalize(utterance)
  if(!s)return previous
  const meta=context(s,previous)
  const time=/别太长|赶时间|短一点|快些|快速|快点|简单一点|几分钟|[1-5一二三四五]分钟/.test(s)?'short':
    /慢慢|详细|深入|半小时|充裕|时间很长/.test(s)?'long':previous.time
  const avoid=new Set(previous.avoid),goals:Goal[]=[]
  if(/^(?:不了|算了|重新开始|重新问|换个话题|换个问题)$/.test(s))return {...initial(),...meta}
  const keep=(g:Goal)=>{
    if(!avoid.has(g.subject)&&!goals.some(other=>other.subject===g.subject))goals.push(g)
  }
  let outside=false,denied=false,clarify=false
  for(const clause of parts(s)){
    const no=refused(clause)
    if(unsupported(clause)||offMap.test(clause)){
      if(!no)outside=true
      else denied=true
      continue
    }
    const goal=signal(clause,s)
    if(!goal){clarify||=query.test(clause);continue}
    if(no){
      denied=true
      avoid.add(goal.subject)
      const at=goals.findIndex(g=>g.subject===goal.subject)
      if(at!==-1)goals.splice(at,1)
      continue
    }
    avoid.delete(goal.subject)
    if(replace.test(clause)&&!add.test(clause))goals.length=0
    keep(goal)
  }
  const retained=previous.goals.filter(g=>!avoid.has(g.subject))
  if(!goals.length&&!outside&&!denied){
    const spanning=signal(s)
    if(spanning&&!refused(s))keep(spanning)
  }
  if(!goals.length&&!outside&&!denied&&!clarify&&!continued.test(s)&&
    meta.lang===previous.lang&&meta.audience===previous.audience&&time===previous.time)outside=true
  if(!goals.length&&!outside&&!denied&&retained.length&&/^(那|他|她|真的|可能|怕|可是|因为|还是)/.test(s))retained.forEach(keep)
  if(goals.length&&add.test(s))for(const g of [...retained].reverse()){
    if(!goals.some(other=>other.subject===g.subject))goals.unshift(g)
  }
  const limit=!goals.length&&outside
  if(!goals.length&&!replace.test(s))retained.forEach(keep)
  const topic=limit?'outside':goals.length?goals[0].subject:'clarify'
  const thread=goals.some(g=>g.subject==='legacy')?(lens(s)||previous.lens):undefined
  const phase=limit?'limit':topic==='clarify'||topic==='legacy'&&!thread?'ask':'confirm'
  const boundary=outside?limit?unsupported(s)?'scope':'other':'partial':undefined
  return {...meta,time,goals,avoid:[...avoid],topic,lens:thread,phase,boundary}
}
export const interpret=(turns:readonly string[])=>turns.reduce(advance,initial())

/** A button represents a user-confirmed choice. No assistant text is fed
 * back into the scorer. Reopen the concern only through an explicit action. */
export function select(intent:Intent,goal:Goal,facet?:Lens):Intent{
  const goals=[goal,...intent.goals.filter(g=>g.subject!==goal.subject)]
  const thread=goal.subject==='legacy'?facet||intent.lens:intent.lens
  const next=goal.subject==='legacy'&&!thread?'ask':'confirm'
  return {...intent,goals,topic:goal.subject,avoid:intent.avoid.filter(t=>t!==goal.subject),phase:next,boundary:undefined,lens:thread}
}
