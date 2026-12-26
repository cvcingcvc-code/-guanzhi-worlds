import type {RefCode} from '../archive/knowledge'

export const topics=['legacy','restart','journey','longing','history','justice','craft','language','labor','gratitude','architecture','library'] as const
export type Subject=typeof topics[number]
export type Topic=Subject|'clarify'|'outside'
export type Goal={subject:Subject;anchor?:RefCode}
export type Lens='succession'|'effort'|'gift'|'practice'|'freedom'
export type Audience='public'|'parent'|'school'|'guest'|'curator'
export type Lang='zh'|'en'
export type Context={audience:Audience;lang:Lang}
export const isSubject=(key:unknown):key is Subject=>topics.some(id=>key===id)

const repairs=[
  [/天一[格閣哥個]/g,'天一阁'],[/范[欽亲琴]/g,'范钦'],[/[提緹缇堤][英莹萤萦縈]/g,'缇萦'],
  [/接[斑搬办]/g,'接班'],[/[传傳][诚成程丞承]/g,'传承'],[/创[夜叶業]/g,'创业'],
  [/訪/g,'访'],[/访[带代]/g,'访戴'],[/寒山[侍诗]/g,'寒山寺'],[/听[锺钟鐘]/g,'听钟'],
  [/乌[棚蓬]|烏篷/g,'乌篷'],[/建[住築]/g,'建筑'],[/[宁寧][波拨]/g,'宁波'],[/枫[桥乔]/g,'枫桥'],
  [/書/g,'书'],[/樓/g,'楼'],[/詩/g,'诗'],[/歷史/g,'历史'],[/後代/g,'后代'],[/記錄/g,'记录']
] as const
export function normalize(value:string){
  let s=value.slice(0,500).normalize('NFKC').toLowerCase().replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,' ')
  for(const [key,word] of repairs)s=s.replace(key,word)
  return s.replace(/\s+/g,' ').trim()
}

export function context(s:string,old:Context):Context{
  const foreign=/英文|英语|双语|中英|外语|\benglish\b/.test(s)
  const domestic=/只.{0,2}中文|普通话|汉语|用中文|中文就好|不要英|不用英|中文讲/.test(s)
  const english=/[a-z]{3}/.test(s)&&!/\p{Script=Han}/u.test(s)
  const lang=domestic?'zh':foreign||english?'en':old.lang
  const guest=/外国|外宾|外籍|国际团|国际游客|入境|老外|海外|境外|\b(overseas|international|guests?|visitors?|tourists?)\b/.test(s)
  const curator=/旅行社|文旅|策展|文化公司|产品经理|组团社/.test(s)
  const school=/研学|学校|老师|班级|学生|年级|小学|初中|高中|课堂|同学|师生|\b(classroom|pupils|students?|school)\b/.test(s)
  const parent=/亲子|小朋友|带.{0,6}(小孩|娃|儿女|闺女|孩子|儿子|女儿)|[跟同和陪].{0,4}(闺女|娃|女儿|孩子|小孩|儿子)|孩子.{0,3}(爱看书|读书|看书)|\b(with my (son|daughter|child)|kids|children)\b/.test(s)
  const audience=guest?'guest':curator?'curator':school?'school':parent?'parent':
    (english||foreign)&&old.audience==='public'?'guest':/独自|普通游客|成年人|自己一个人/.test(s)?'public':old.audience
  return {audience,lang}
}

// Keep service requests outside the catalogue even when a place or a person matches.
export function unsupported(s:string){
  return /法语|德语|日文|日语|法文|西班牙语|俄语|韩语|粤语语音|宣传片|推广文案|广告词|营销方案|代写|论文查重|影视剪辑|合同模板|门票|闭馆|开放时间|营业时间|票价|订票|买票|预约|预订|订房|酒店|停车|地铁几号|几路公交|时刻表|下雨吗|天气|气温|导航到|多少钱|好吃|好喝|美食|餐(?:厅|馆)|奶茶|打卡|机位|摄影攻略|拍照|实景复原|测绘图|卫星图|导游电话|景点电话|接送机|身份证|手机号|代码|编程|python|javascript|\bjava\b|函数|子类|父类|算法|接班表|班次|班表|工时|白班|晚班|早班|交班|排班|轮班|夜班|换班|值班|考勤|退款|订单|刷金币|税[款务]|诊断|处方|症状|法律咨询|买什么股票|理财|融资方案|商业计划书|投资建议|遗产税|遗嘱|股权转让|遗产分配|门诊|彩票|算命|\b(book a|prices?|tickets?|open hours|restaurants?|photos?|parking|weather)\b/.test(s)
}

const interest=/传承|延续|传下|留(?:点|给|下)|交给|交到|付出|辛苦|努力|心血|辛劳|理解|懂得|明白|记得|失传|留住|守住|继承|传给/
const family=/子女|孩子|下一代|后代|后人|晚辈|闺女|女儿|儿子|娃|父母|父辈|祖辈|爸妈|上一[代辈]|老一辈|两代|这[一辈]*代|亲人|小孩|家人|长辈|子孙|父亲|母亲|后辈|孙子|孙女/
const business=/事业|生意|公司|家业|家族|厂[子里]?|小店|作坊|摊子|铺子|家里|祖业|企业|品牌/
const choice=/不(肯|想|愿|乐意)|没人|无人|不愿意|另有|冲突|分歧|接手|接管|来接|交给|接着|谁来|意见不一|不感兴趣/
const failure=/倒闭|黄了|破产|做砸|失败|不下去|没熬|没挺|撑不住|亏|赔|关(店|门)|散伙|挫败|失利|受挫|被迫.{0,3}停|没做成/
const startup=/创业|开厂|开店|开.{0,4}店|买卖|公司|做生意|生意|品牌|项目|合伙|办厂|小店|门店|店铺|自立门户|企业|事业|商铺/
export function lens(s:string):Lens|undefined{
  if(/让我.{0,7}(接班|继承|接手)|父母.{0,10}(逼|让我|叫我|坚持)|不想走.{0,5}路|我自己.{0,4}(自由|选择)|自由选择|不同的路|另有志向|自己的(梦想|想法|打算|追求|方向|事业|路)|另有打算/.test(s))return 'freedom'
  if(/辛苦|付出|理解|看见|懂得|努力|心血|来路|记得|明白|辛劳/.test(s))return 'effort'
  if(/手艺|手工|失传|技艺|家传|传统|老规矩|非遗|秘方|本事/.test(s))return 'practice'
  if(/留给|留下|交给|传什么|礼物|传下/.test(s))return 'gift'
  if(/接班|家业|接手|接管|继承|子承父业|家族|不肯接|接.{0,4}公司/.test(s))return 'succession'
}
export function situational(s:string){
  const legacy=/接班|继承人|子承父业|家业|家风|祖业|家族.{0,5}(继|分|交|管)|继承.{0,4}(事业|企业)|传承|传下去|失传|家传|传统.{0,4}(延续|传)|\b(inherit\w*|legacy|succession|take over|family (tradition\w*|business)|pass (something )?(on|down))\b/.test(s)||
    family.test(s)&&interest.test(s)||business.test(s)&&choice.test(s)
  const restart=failure.test(s)&&startup.test(s)||/东山再起|重整旗鼓|创业.{0,6}重新|创业.{0,6}从头|business failed|failed (startup|business)/.test(s)
  return {legacy,restart}
}

type Cue=[RegExp,Subject,RefCode?]
// Named people, activities and places take precedence over ambiguous atmosphere.
// References here are keys only. Availability and words come from the catalogue.
const cues:Cue[]=[
  [/缇萦|太仓公|肉刑|上书|西廊书案|救父|\btiying\b/,'history','letter'],
  [/鼓瑟|击缻|蔺相如|渑池|陶缶|秦赵|秦王|击缶|敲缶|东廊|秦国.{0,2}赵国|\bmianchi\b/,'history','drum'],
  [/张释之|廷尉|法度|公正|公平|中渭桥|惊马|执法|法治|法理|\bjustice\b/,'justice','law'],
  [/池塘|防火|凿池|挖池|水池|[一有个]池水|池子|阁前.{0,7}池|以水制火|阁式/,'architecture','fan.pool'],
  [/文[渊源]阁|仿建/,'architecture','fan.wenyuan'],
  [/露台|筑台|盖楼|建楼|盖房|建台|百金|十户|承霁殿|工匠|斗[拱栱]|檐|老[房屋]|木[头构作建]|古建|建筑|楼阁|屋顶|屋面|梁柱|榫卯|屋瓦|瓦当|木结构|\b(roofs?|eaves|timber|architecture|buildings?)\b/,'architecture','terrace'],
  [/谢[安朗]|写诗|题诗|仿写|咏雪|照雪梅|盐粒|撒盐|柳絮|白雪|雪.{0,4}(比|像|喻|盐|花)|打比方|比喻|写雪|\b(simile|snow|metaphor)\b/,'language','catkin'],
  [/陆羽|茶|候汤|烧水|三沸|煮水|沏水|\b(tea|kettle|brewing|lu yu)\b/,'craft','tea'],
  [/家乡|想.{0,2}(爸妈|妈妈|家人|家乡|亲人|家里|故乡|家了)|思念|故[乡土里]|异乡|想家|乡愁|离别|告别|离家|思乡|游子|乡音|乡情|听.{0,3}钟|钟声|张继|枫桥|寒山寺|听雨桥|夜泊|\b(bells?|homesick(ness)?|hometown|farewell|longing)\b/,'longing','bell'],
  [/乌篷|访戴|王子猷|王徽之|戴安道|行舟|掌[舵橹]|[划坐乘摇小一]船|坐.{0,2}船|泛舟|坐.{0,2}舟|船上|摇橹|渡口|半途|达到目的|终点|目的地.{0,5}意义|没.{0,4}走到|白走|无功而返|放弃|坚持.{0,4}(吗|么|去|算)|前进|去留|止步|乘兴|兴尽|值得.{0,2}走|\b(boats?|sail\w*|journey|wang ziyou)\b/,'journey','boat'],
  [/运河|通济渠|板渚|隋炀帝|劳作|工程|徭役|挖河|渠工|\bcanals?\b/,'labor','canal'],
  [/漂母|韩信|一饭|感恩|报答|感激|报恩|恩惠|雪中送炭|还.{0,5}人情|感念|感谢|回报|\b(gratitude|kindness)\b/,'gratitude','rice'],
  [/编目|目录|拓片|碑目|碑帖|拓本|题签|钱大昕|著录|整理.{0,4}(书|资料)|书目/,'library','fan.sort'],
  [/互补|借抄|王世贞|抄书/,'library','fan.letter'],
  [/范钦|天一阁|藏书|藏书楼|书阁|范氏|聚书|全祖望|\b(tianyi|library|fan qin|book collection)\b/,'library','fan.identity'],
  [/史官|史[料书记]|读史|正史|史实|谁的声音|不同人.{0,3}(笔下|写)|记下.{0,3}(什么|哪些)|记录|两种说法|两方|两边|叙述|执笔|权力|汉文帝|\b(records?|historians?|history)\b/,'history','drum']
]
export function signal(s:string,whole=s):Goal|undefined{
  const {restart,legacy}=situational(s)
  // A shift handover can span a comma. Only suppress the ambiguous token.
  const shift=/交班|接岗|接班人员|夜班|白班|早班|晚班|当班|下班|排班|值班|轮班|班次|工时|考勤|班表|换班|班车|班组|班长|替班/.test(whole)
  if(shift&&/接班/.test(s)&&!situational(s.replaceAll('接班','')).legacy)return
  if(restart)return {subject:'restart',anchor:'boat'}
  if(legacy)return {subject:'legacy',anchor:'fan.gossip'}
  for(const [pattern,subject,anchor] of cues)if(pattern.test(s))return {subject,anchor}
}
export function refused(s:string){
  // Disliking the role of successor describes the situation. Refusing the
  // topic itself is a request to take that theme off the itinerary.
  if(/(?:不想|不愿|不肯|不乐意|不要|不爱|不原意|不打算)(?:意|再|让.{0,4}|来|回去|继续|以后|给我|以后再|现在|将来|去|做|当|来我家){0,3}(?:继承|接手|接.{0,2}班|接管|做.{0,3}生意|管.{0,5}公司|当.{0,4}继承人|接.{0,6}家业)/.test(s))return false
  return /^(?!.*(?:没.{0,5}走到|没人|无人|不知道|没熬|没做成|没能|没到|没达))(?:(?:我|我们|今天|这次|现在|这回|咱|请|先|暂时|并|其实|暂且|还是|也|就|可以|咱们|希望|暂|已经|倒是|真的|不如|再|最好|你|麻烦|可){0,5})(?:不要|不需要|不再|不想|不考虑|不谈|不关心|不愿|不去|不听|不看|不用|不讲|不聊|不读|不打算|不讨论|别|拒绝|无需|跳过|略过|避开|排除|不感兴趣|不是|比起|除了|stop |no |not |skip |without )|不[要能]跟我谈|不要提|不再谈|放一边|放下不谈|先[搁放]着|就免了|暂时算了|不要了|别讲了|不必了|没兴趣|先不谈/.test(s)
}
export function parts(s:string){
  return s.replace(/(?:而是|只想|只要|就想|更想|其实想|另外|还有一个|还想|顺便|顺带|不过|但是|然后|改成|改为|换成|接下来|再去|先不谈|暂不|只问|改看|只看|就看|不必|再说|以及|之后|回头再|我想|也想|希望能|第一步|第二步|[，。；,.;!！?？\n、])/g,m=>{
    if(/^[，。；,.;!！?？\n、]$/.test(m))return '\n'
    return '\n'+m
  }).replace(/(先[^,，。！？\n]{1,20}?)(再)(?=划|听|看|玩|读|学|走|聊|煮|试|去|找|讲)/g,'$1\n').split('\n').map(v=>v.trim()).filter(Boolean)
}
