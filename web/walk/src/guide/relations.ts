import type {Goal} from './signals'

// Explicit service requests override a place name. A separately requested
// reading can still be handled on its own, with an out-of-scope notice.
const travel=/票价|门票|车费|预约|订票|买票|停车|拍照|开放时间|闭馆|开馆时间|营业时间|行李|寄存|存包|存物|储物柜|停车费|打车|包车|出租车|公交|高铁票|动车票|车票|票务|通票|联票|学生票|订.{0,6}(张|趟|动车|高铁|机票|客房)|入园费|几[点时].{0,5}(开|关|进|出)|几[点时]能.{0,2}去|哪天开放|几点钟开门|打折|价钱|价格|费用|折扣|优惠|民宿|宾馆|住宿|婚纱|旅拍|写真|拍摄许可|摄影师|小吃|吃饭的地方|饭店|推荐.{0,4}(吃|住)|到.{0,7}怎么走|怎么坐车|机票|船票|火车票|航班|核酸|导游费|签证|出入境政策/
const professional=/(?:代|帮|委托|代为|给我|能否|如何|怎么|想让).{0,10}(?:起草|拟定|拟一份|拟个|拟份|报税|撰写|打官司|贷款|办证|看病|用药|招聘)|股权(?:协议|合同|分配|代持|激励)|律师函|出诊|就医|医保|兽医|宠物医院|医院挂号|维修|修理|装修报价|会计师|招工|求职|面试题|配方比例|外卖/
const servicesEn=/\b(?:open hours|luggage|baggage|locker[s]?|stor(?:e|age) bags?|taxi|fares?|tickets?|admission fee|cost of entry|hours? of operation|(?:opening|closing|visiting|business) hours?|when (?:does|is|can) [^?.]{0,48}\b(?:open|close|visit|entry|enter)|what time|hotels?|hostels?|parking|park (?:at|near|my|our|the|a)|(?:can i|can we|to) park|[a-z]+card payments?|photo(?:graph)?s?|bookings?|reservations?|directions? to|subway|timetables?|train times?|restaurants?|dinner|where (?:can|should|to) (?:we |i )?(?:eat|stay|dine)|how much (?:does|is|are)|repair(?:s|man)?|legal advice|contract template|medical advice|pharmac(?:y|ist)|programming|javascript|payroll|stocks?|hire (?:a|an))\b/
export function visitInfo(s:string){
  return travel.test(s)||/\b(?:luggage|baggage|lockers?|tickets?|park near|visiting hours|admission|opening hours|closing hours|parking|taxis?|fares?|how much|how do i get to)\b/.test(s)
}
export function service(s:string){
  // "When does the water boil?" asks about a text, not opening times.
  return travel.test(s)||professional.test(s)||servicesEn.test(s)
}
export function separateReading(s:string){
  return /想.{0,5}(看|听|读|了解|玩|学|试|讲|聊|谈|讨论|找|体验)|请.{0,4}(介绍|讲|说|聊)|查阅|故事|记载|古文|史料|传说|典故|读本|讲解|文化|讲讲|看看|听听|研究|探讨|体验|读诗|亲手|试试|学习|感受|古代|是谁|怎么建|谁写|为何|为什么|先.{0,3}(去|看|聊|读|听)|\b(?:story|stories|poem|compare|explain|describe|tell me|learn|try|experience|show me|read)\b/.test(s)
}
// Combine a setting with an action, rather than scoring an isolated
// emotion or relative. These add a possible reading, never historical text.
export function relationships(s:string):Goal|undefined{
  const returnTrip=/折返|折回|回身|原路返回|转身.{0,4}(?:走|回|离)|返程|打道回府|回船|掉头|调头|回头|没进门|不(?:想|愿|肯|敢)?进(?:去|门|屋)?|没(?:能|有)?见到|不见|无功|落空|半途|白跑|未至|\b(?:turn(?:ing|ed)? (?:back|around)|return(?:ed|ing)?|go(?:ing)? back|without seeing|give up)\b/
  const distance=/路上|拜访|探望|探访|访友|看望|走到|快到|到了|到.{0,9}(?:家|门|前|地方)|门[外前口]|远行|赴约|这一?趟|这一路|专程|行程|离终点|目的|抵达|约好|\b(?:trip|path|travel\w*|visit\w*|friend|door(?:step)?|arriv\w*|destination|goal|distance)\b/
  if(returnTrip.test(s)&&distance.test(s))return {subject:'journey',anchor:'boat'}
  const kin=/家[里人]|全家|爸妈|父母|爹娘|亲人|老家|故里|故乡|妈妈|爸爸|母亲|父亲|亲友|\b(?:home|family|parents?|mother|father|friends?)\b/
  const yearning=/想念|怀念|牵挂|惦[念记]|挂念|想回|思念|思[乡亲]|常想|\b(?:miss(?:ing)?|long(?:ing)? for|far (?:away )?from|away from|thinking (?:about|of)|yearn\w*|reminds? me of)\b/
  if(kin.test(s)&&yearning.test(s))return {subject:'longing',anchor:'bell'}
  const help=/吃|救[命人]|[一顿口]饭|相助|照顾|帮助|帮我|给我|解囊|滴水|拉.{0,3}一把|\b(?:meal|food|fed|help\w*|hungry|bread|generosity|aid)\b/
  const gratitude=/还.{0,6}(?:情|恩)|报.{0,3}恩|之恩|感[恩激]|铭记|感谢|报答|还情|\b(?:thank\w*|repay|repaid|pay back|owe|grateful|reward\w*)\b/
  if(help.test(s)&&gratitude.test(s))return {subject:'gratitude',anchor:'rice'}
  const rules=/律法|法[律令]|规矩|规则|犯[罪法]|惩罚|判[刑罚案]|依法|按律|犯跸|\b(?:law|laws|rules?|punish\w*|judg\w*|court|verdict)\b/
  const equity=/君王|皇帝|天子|统治者|百姓|权贵|情面|人情|请托|徇私|熟人|朋友|亲戚|例外|同罪|一视同仁|网开一面|公平|适用|\b(?:same|equal\w*|fair\w*|ruler|king|emperor|person|exception|everyone|privilege\w*)\b/
  if(rules.test(s)&&equity.test(s))return {subject:'justice',anchor:'law'}
  const building=/建造|繁华|水运|开凿|修建|修筑|开渠|凿渠|开河|漕运|水道|水利|河道|挖渠|运河|\b(?:dug|digging|built|construct\w*|waterways?|rivers?|shipping|dredg\w*)\b/
  const work=/民夫|辛劳|苦工|劳工|役夫|民工|干活|工人|劳役|百姓|劳动|劳力|服役|劳作|纤夫|\b(?:workers?|toiled|builders?|labou?r(?:ers?)?|cost|hands?|people)\b/
  if(building.test(s)&&work.test(s))return {subject:'labor',anchor:'canal'}
}
