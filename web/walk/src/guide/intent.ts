import {type Context,type Goal,type Lens,type Subject,type Topic,context,lens,normalize,parts,refused,signal,unsupported} from './signals'
import {separateReading,service} from './relations'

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
const query=/闷|解闷|趣味|有意思|好玩|挑个|来一个|哪一[个处站]|有趣|打发时间|轻松|休息一下|逛一?逛|转一?转|想去.{0,5}江南|京华|没想好|有点烦|\b(?:options?|explore|suggest|something|recommendations?|ideas?|chinese culture|traditional)\b|故事|人文|文化|介绍下|有什么|逛逛|散[步心]|随便|随意|体验|看看|游览|游玩|旅行|走走|看看|迷茫|茫然|累了|[心好挺太很点]累|孤独|难过|心里|烦|低落|焦虑|离开|难受|不知道|不开心|读书|看书|变化|推荐一个|来看看|古人|心情|人生|选择|学[生校]|亲子|旅[行程游]|活动|朋友|分歧|后悔|孩子|意见|困惑|犹豫|家庭|不容易|从哪|开场|从头来|重新开始|打算|中英文|英语|英文|中文|研学|爷爷|父母|游客|需要.{0,3}导览|讲解|入境|外宾|看什么|你好|您好|古代|\b(hello|story|visit|activity|culture|tour|guests?|recommend)\b/
const continued=/^(想知道更多|如果|还想|然后呢|接下去|再详细|详细一点|有没有其他|他不|她不|她的|他的|这件|好|是|确认|就|行|对|想|继续|重新|回来|下一|可以|为什么|讲讲|想想|看一下|动手|走吧|出发|带我|来[吧点]|你选|我[会要在]|这个|第[一二三]|怎[么样]|再来|我选|我还|暂时|时间|中间|途中|路上|能不能|直接|没[有问]|不急|算了|明白|嗯|好的|没错|试|[一二三四五六七八九十\d].{0,3}[分秒时]|ok\b|yes\b|go\b|please\b|continue\b)/
// Explicit changes to the telling do not discard an agreed topic.
// Consume complete words once. Long runs of similar syllables (一点,
// 一点点, 些, 一些) must not backtrack through a repeated alternation.
const variations=/(?:[一二两三四五1-5]分钟|切换到|中英文|普通话|别太长|赶时间|几分钟|简单些|只想|改为|改用|换成|换回|换到|改成|改回|换个|给我|说明|解释|简单|快速|详细|深入|一点|一下|就好|就行|不用|不要|中文|汉语|双语|英文|英语|安排|一段|短版|版本|讲解|只有|再短|几句|很短|介绍|只用|快些|短点|请|能|吗|用|要|再|讲|说|短|快|慢|些|的|吧|点|更|来|个|我|一|简|版|[ ,，。！!？?])/g
const language=/英文|英语|中文|汉语|普通话|双语|中英|\b(english|chinese)\b/
const englishChange=new Set('in switch back use tell me a to with keep it just make little english chinese brief briefly short shorter longer slower faster more detail details detailed please and'.split(' '))
const shorter=/别太长|赶时间|短一?[点些]|短的|短版|简短|再短|快些|快速|快点|简单一?[点些]|几分钟|[1-5一二两三四五]分钟|\b(short(er)?|faster|brief(ly)?)\b/
const longer=/慢慢|慢一?点|详细|深入|半小时|充裕|时间很长|\b(longer|slower|detail(s|ed)?)\b/
export const adjust=(s:string)=>{
  if(!(language.test(s)||shorter.test(s)||longer.test(s)))return false
  if(!s.replace(variations,''))return true
  return s.split(/[ ,.!?]+/).every(word=>!word||englishChange.has(word))
}
const skipConcern=/^(?:我|我们|先|还)?不(?:求|说|聊|提|需要|讨论)/
const replace=/改为|改看|改去|改听|改读|改问|换成|换个|改聊|改成|而是|只(想|看|问|要)|(?:^|[,，])(?:更想|重选|换一条)/
const add=/^还想|^也想|^另外|^还有|^顺便|^接着/
const offMap=/故宫|博物院|莫高窟|埃及|金字塔|东京|北京天安门|罗马|三星堆|长城|兵马俑|西湖|颐和园|拙政园|敦煌|巴黎|埃菲尔|大英博物馆|长安城复原/
export function advance(previous:Intent,utterance:string):Intent{
  const s=normalize(utterance)
  if(!s)return previous
  const meta=context(s,previous)
  const time=shorter.test(s)?'short':longer.test(s)?'long':previous.time
  if(previous.goals.length&&previous.topic!=='outside'&&adjust(s)){
    const lang=!language.test(s)?meta.lang:
      /(?:不用|不要)(?:中文|汉语)|中英/.test(s)?'en':
      /中文|汉语|普通话|\bchinese\b|(?:不用|不要)英/.test(s)?'zh':'en'
    return {...previous,lang,time,chosenLanguage:language.test(s)?lang:previous.chosenLanguage}
  }
  const avoid=new Set(previous.avoid),goals:Goal[]=[]
  if(/^(?:不了|算了|重新开始|重新问|换个话题|换个问题)$/.test(s))return {...initial(),...meta}
  const keep=(g:Goal)=>{
    if(!avoid.has(g.subject)&&!goals.some(other=>other.subject===g.subject))goals.push(g)
  }
  const clauses=parts(s),accepted:string[]=[]
  let outside=false,denied=false,clarify=false
  for(const clause of clauses){
    const no=refused(clause)
    if(unsupported(clause)||offMap.test(clause)){
      if(!no)outside=true
      else denied=true
      continue
    }
    if(!no&&!skipConcern.test(clause))accepted.push(clause)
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
  // “天一阁，在哪儿存包？” is a single service request. Guard against
  // routing the name in the first clause to a story on its own.
  if(outside&&service(s)&&!accepted.some(separateReading))goals.length=0
  // Background on a relative's plans need not turn a family discussion
  // into a new tour merely because someone mentions moving away.
  const relative=/(?:^|,)(?:他|她|孩子|儿子|女儿|家人|小孩|我家)/.test(s)
  const leaving=/(?:离开|回到|离开了|远离|留在|不想回|不愿回|远离了)(?:自己的)?(?:老家|家乡|故乡|家里|家)/.test(s)
  const change=replace.test(s)||/更想|带我|换到|想谈|想说|想聊|想听|想读|思念|思乡|想念|想家|想回家|想起|乡愁|钟声|张继|枫桥|也想/.test(s)
  if(!outside&&!denied&&relative&&leaving&&!change&&retained[0]?.subject==='legacy'&&
    goals.length===1&&goals[0].subject==='longing'){
    goals.length=0
    retained.forEach(keep)
  }
  if(!goals.length&&!outside&&!denied){
    const spanning=signal(s)
    if(spanning&&!refused(s))keep(spanning)
  }
  const interest=lens(accepted.join('，'))
  const family=retained.some(g=>g.subject==='legacy')
  if(!goals.length&&!outside&&!denied&&family&&(interest||/再想想|考虑一下/.test(s)))retained.forEach(keep)
  if(!goals.length&&!outside&&!denied&&!clarify&&!continued.test(s)&&
    meta.lang===previous.lang&&meta.audience===previous.audience&&time===previous.time)outside=true
  if(!goals.length&&!outside&&!denied&&retained.length&&/^(那|他|她|真的|可能|怕|可是|因为|还是)/.test(s))retained.forEach(keep)
  if(goals.length&&add.test(s))for(const g of [...retained].reverse()){
    if(!goals.some(other=>other.subject===g.subject))goals.unshift(g)
  }
  const limit=!goals.length&&outside
  if(!goals.length&&!replace.test(s))retained.forEach(keep)
  const topic=limit?'outside':goals.length?goals[0].subject:'clarify'
  // Clarifying that a child need not take over does not replace a concern
  // already named, e.g. what to leave behind. An explicit new angle wins.
  const qualify=previous.lens&&/^(不是要|不是让)/.test(s)&&clauses.length===1
  const thread=goals.some(g=>g.subject==='legacy')?(qualify?previous.lens:interest||previous.lens):undefined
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
