// Notes for live exhibits. Fields shared with the game (including citations,
// positions, observation cameras and questions) are joined in knowledge.ts.
export const gameTexts={
  boat:{
    title:'A visit in the snow', people:'王子猷·戴安道', place:'山阴·剡', objects:'乌篷船·船灯',
    event:'雪夜访友',themes:'去与留·行旅·选择',action:'停船上岸，自己决定在门前做什么，再读王子猷的选择。',
    point:'The tale takes Wang Ziyou from Shanyin towards Dai Andao in Shan. This landing is imaginary. He turns back at the door. A visit may be more than its destination.',
    watch:'Watch the light from the boat. Decide what to do at the door, then read the anecdote.',
    today:'What made a journey worthwhile, even if your plans changed?'
  },
  tea:{
    title:'The three boils of tea', people:'陆羽',place:'煮茶法未指一地', objects:'茶盏·水壶',
    event:'候汤煮茶',themes:'看见细微·候时·手艺',action:'点火观察泡形，试在二沸时舀水。',
    point:'Lu Yu describes successive stages of boiling. Bubbles like a string of pearls form near the rim in the second stage. The tea room and kettle are inventions.',
    watch:'Heat the water and watch the edge. Try taking a ladleful during the second boil.',
    today:'Which small change would you wait for before making a decision?'
  },
  bell:{
    title:'A bell across the water',people:'张继',place:'姑苏·寒山寺',objects:'悬铃·客船',
    event:'枫桥夜泊',themes:'听见远方·乡愁·行旅',action:'停舟听钟或静看声波，补上诗中一字。',
    point:'Zhang Ji’s poem places a bell at Hanshan Temple outside Gusu and lets its sound reach the traveller’s boat. It does not locate a real mooring for our bridge.',
    watch:'Stop rowing. Listen or watch the pulse and recover the verb that brings the bell to the boat.',
    today:'Where does a distant sound take you?'
  },
  canal:{
    title:'What a waterway costs',people:'隋炀帝·渠工',place:'通济渠·板渚·淮河',objects:'水驿碑·船只',
    event:'开通济渠',themes:'共同生活·劳作·取舍',action:'对照水驿碑与河道，辨认史书记载的水流去向。',
    point:'The Book of Sui records the opening of a canal and an order for timber and boats. Our stone marker is a prompt to consider the workers, not an archaeological find.',
    watch:'Look from the stone to the water. Find the river named as a destination in the history.',
    today:'Whose labour keeps a familiar route open?'
  },
  rice:{
    title:'A meal by the water',people:'漂母·韩信',place:'史传中的城下水边',objects:'竹篮·饭食',
    event:'漂母饭信',themes:'如何回应·感念·传递',action:'从篮子向水边观察，比较施与者和受助者的说法。',
    point:'In the Records of the Grand Historian, a woman washing by the river feeds Han Xin. She rejects the idea of doing it for a reward. Our basket is an imagined prop.',
    watch:'Look from the basket to the bank. Compare her reply with his promise.',
    today:'How could you pass on some care you once received?'
  },
  law:{
    title:'After the horse shied',people:'汉文帝·张释之',place:'中渭桥',objects:'宫灯·御道',
    event:'惊马案',themes:'共同生活·公正·权力',action:'站在宫灯中间，分别从车上与桥下想象惊马一刻。',
    point:'At the Zhongwei Bridge, a passer-by startles the emperor’s horses. The historian recounts how Zhang Shizhi insists on the legal penalty. Our avenue is only a stage.',
    watch:'Use the two lamps to imagine two viewpoints. Compare the emperor’s reaction and the official’s ruling.',
    today:'Whose side do you usually hear first?'
  },
  drum:{
    title:'Two records of one meeting',people:'蔺相如·秦王·赵王·两国御史',place:'渑池',objects:'陶缶·击具',
    event:'渑池会',themes:'听见远方·记录·权力',action:'自己击缶，比较两国御史分别记下的事件。',
    point:'The Grand Historian describes a meeting at Mianchi. A string instrument and a struck jar appear in accounts entered by opposing scribes. The sound here is imagined.',
    watch:'Strike the vessel. Compare which ruler and instrument each scribe chooses to record.',
    today:'What detail would you keep if two people remembered a meeting differently?'
  },
  terrace:{
    title:'The terrace never built',people:'汉文帝·工匠',place:'史载拟建露台',objects:'石阶·重檐·木梁',
    event:'文帝止建露台',themes:'去与留·取舍·权力',action:'从台阶移到檐下找支撑构件，结合工匠估价作一次取舍。',
    point:'The historian says Emperor Wen of Han abandoned a proposed terrace after hearing the estimate. The hall in the game is an imagined way to think about costs.',
    watch:'Look under the eaves for supports. Weigh the estimate against the needs of households.',
    today:'If one expense could be redirected, whom would you think of first?'
  },
  letter:{
    title:'A daughter’s petition',people:'缇萦·太仓公·汉文帝',place:'长安',objects:'书案·卷轴',
    event:'缇萦上书',themes:'如何回应·家庭·权力·记录',action:'展读书案上的文字，分出一个家庭的处境和希望改变的事。',
    point:'Tiying travelled to Chang’an and petitioned for her father. The account also records an edict by the emperor. Our desk is a place for reading, not an original artefact.',
    watch:'Read the scroll. Trace how an appeal for one family raises a question about punishment.',
    today:'Whose future would you ask a decision maker to see?'
  },
  catkin:{
    title:'What does snow look like?',people:'谢太傅·谢朗·谢氏兄女',place:'谢氏家中',objects:'梅枝·月窗·盐·柳絮',
    event:'谢家咏雪',themes:'看见细微·家庭·比喻',action:'撒盐、拂絮，比较两种运动，再用自己的话写雪。',
    point:'An anecdote about the Xie family compares falling snow to salt and windblown catkins. The plum branch and round window here are modern framing devices.',
    watch:'Try both motions, switch your viewpoint and write an image of your own.',
    today:'What do the moving flakes remind you of?'
  }
} as const
export type GameKey=keyof typeof gameTexts
