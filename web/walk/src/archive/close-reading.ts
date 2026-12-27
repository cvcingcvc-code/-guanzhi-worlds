import {fanSource} from './fan'
import type {FanId} from './editions'

// Editor's word divisions, distinct from the source. The short English
// glosses help a learner point at the original without replacing it.
type Study={
  prompt:string
  question:string
  units:string
  gloss:string
  target:string
  peer:FanId
}
const close:Record<FanId,Study>={
  'fan.identity':{
    prompt:'哪个词点出了范钦在做的事？',question:'Which phrase describes what Fan Qin did?',
    units:'欽/博雅好古/聚書/天一閣',gloss:'Qin / learned, fond of antiquity / collected books / Tianyi Pavilion',
    target:'聚書',peer:'fan.copy'
  },
  'fan.place':{
    prompt:'圈出天一阁所在的城市。',question:'Find the city named in this passage.',
    units:'莅/寧波/天一閣/藏書具在',gloss:'arrived in / Ningbo / Tianyi Pavilion / books all there',
    target:'寧波',peer:'fan.identity'
  },
  'fan.origin':{
    prompt:'哪几个字说的是开端的年代？',question:'Point to the period when it began.',
    units:'是閣/肇始/於/明嘉靖閒',gloss:'this pavilion / began / during / Ming, Jiajing era',
    target:'明嘉靖閒',peer:'fan.pool'
  },
  'fan.copy':{
    prompt:'买书之外，还有什么动作？',question:'Find another way of acquiring texts besides buying books.',
    units:'范侍郞欽/素好購書/先時/嘗從道生/鈔書',gloss:'Minister Fan Qin / liked buying books / earlier / once from Daosheng / copied books',
    target:'鈔書',peer:'fan.letter'
  },
  'fan.pool':{
    prompt:'圈出写到动土开池的字。',question:'Which part describes the digging of a pond?',
    units:'吾鄕/范侍郞東明/築閣貯書/亦取/以水制火/之旨/署曰天一閣/而鑿池/于其前',
    gloss:'of my region / Fan Dongming / built a library / also drew on / water restrains fire / the idea / named it Tianyi / dug a pond / in front',
    target:'而鑿池',peer:'fan.imitation'
  },
  'fan.letter':{
    prompt:'回信提到，双方打算各自拿出什么？',question:'What did the two propose sharing?',
    units:'所喻欲/彼此/各出/書目/互補其闕失/甚盛心也',
    gloss:'you propose / each of us / provide / catalogues / fill each other’s gaps / most generous',
    target:'書目',peer:'fan.link'
  },
  'fan.gossip':{
    prompt:'全祖望亲眼看到了吗？圈出你的依据。',question:'Which words introduce the account as something heard?',
    units:'吾聞/侍郞二子/方析產時/以爲/書不可分',gloss:'I have heard / two sons / dividing the estate / considered / keep books together',
    target:'吾聞',peer:'fan.rubbings'
  },
  'fan.rubbings':{
    prompt:'哪一处说明作者本人动手编目？',question:'Where does the writer describe his own work?',
    units:'其拓本/皆散亂/未及裝爲軸/如棼絲之難理/予訂之爲目/一通/附於/其書目之後',
    gloss:'rubbings / scattered / still unmounted / tangled like silk / I catalogued them / in a list / added / after the book list',
    target:'予訂之爲目',peer:'fan.gossip'
  },
  'fan.labels':{
    prompt:'题签上记下的，究竟是哪一个时间？',question:'Which date did he record?',
    units:'手自題籤/精細詳審/并記/其所得之歲月',gloss:'labelled by hand / with care / also noted / when acquired',
    target:'其所得之歲月',peer:'fan.sort'
  },
  'fan.team':{
    prompt:'文中如何称呼苇舟与范侍郎的关系？',question:'How is Weizhou related to Fan in this text?',
    units:'而侍郞之/六世孫/葦舟/亦耽嗜法書/三人者/晨夕過從',
    gloss:'the minister’s / sixth-generation descendant / Weizhou / loved calligraphy too / the three / met often',
    target:'六世孫',peer:'fan.record'
  },
  'fan.record':{
    prompt:'找出整理者处理重复记录的字句。',question:'How did they deal with repeated entries?',
    units:'乃相約撰次之/拂塵袪蠹/手披目覽/幾及十日/去其重複者',
    gloss:'agreed to arrange / dusted, removed pests / examined by hand / nearly ten days / removed duplicates',
    target:'去其重複者',peer:'fan.sort'
  },
  'fan.sort':{
    prompt:'编目录为了谁？圈出这份用意。',question:'Who would benefit from this work?',
    units:'以時代先後/爲次/并記/撰書人姓名/俾後來有攷',
    gloss:'by date / in order / also recorded / writers’ names / for future readers',
    target:'俾後來有攷',peer:'fan.labels'
  },
  'fan.link':{
    prompt:'钱大昕如何概括信里的提议？',question:'How does Qian interpret the proposal?',
    units:'予嘗讀/弇州續槀中/荅范司馬/小簡/有書籍/互相借鈔/之約',
    gloss:'I once read / in Wang’s collection / reply to Fan / a short letter / about books / lending for copies / an agreement',
    target:'互相借鈔',peer:'fan.letter'
  },
  'fan.imitation':{
    prompt:'奉命参考的是哪一点？',question:'What did the emperor ask people to study?',
    units:'因輯/四庫全書/命/取其閣式/以構/庋貯之所',
    gloss:'compiling / Siku Quanshu / ordered / take the pavilion’s design / to build / a repository',
    target:'取其閣式',peer:'fan.wenyuan'
  },
  'fan.wenyuan':{
    prompt:'《文渊阁记》请读者另查哪一篇？',question:'Which other essay does the author point to?',
    units:'閣之制/一如/范氏天一閣/而其詳/則見於/御園/文源閣之記',
    gloss:'the design / follows / Fan’s Tianyi Pavilion / details / see / imperial garden / essay on 文源閣',
    target:'文源閣之記',peer:'fan.imitation'
  }
}
export function study(key:FanId){
  const {units,gloss,peer,...info}=close[key]
  const bits=units.split('/')
  const meanings=gloss.split(' / ')
  return {...info,peer:fanSource(peer),bits:bits.map((word,i)=>({word,gloss:meanings[i]}))}
}
export function studyOrder(){
  return (['fan.identity','fan.place','fan.origin','fan.gossip','fan.copy','fan.letter','fan.link','fan.rubbings','fan.labels','fan.team','fan.record','fan.sort','fan.pool','fan.imitation','fan.wenyuan'] as FanId[]).map(fanSource)
}

// Hints direct attention to the language before opening the commentary.
export const hints:Record<FanId,string>={
  'fan.identity':'试着找一个动词和它收拢的东西。',
  'fan.place':'这处地名今天仍在浙江。',
  'fan.origin':'找一找年号，留意它前面的朝代。',
  'fan.copy':'留意末尾另一个与书有关的动作。',
  'fan.pool':'找一找与挖掘有关的动词。',
  'fan.letter':'要先知道对方缺什么，未必需要送去整箱书。',
  'fan.gossip':'先分清谁在讲、谁在分家，再读句首。',
  'fan.rubbings':'古人自称时，也用“予”。',
  'fan.labels':'碑刻立时和拓本入藏时，可能相去甚远。',
  'fan.team':'找一找表示辈分的字。',
  'fan.record':'先翻检，后取舍。这处动作发生在最后。',
  'fan.sort':'这一段从做法写到用意，再读句尾。',
  'fan.link':'找两个连续的动作，再和下方王世贞的用词比较。',
  'fan.imitation':'一个“式”字，牵起了两处建筑。',
  'fan.wenyuan':'留心“淵”和“源”两个同音字。'
}
