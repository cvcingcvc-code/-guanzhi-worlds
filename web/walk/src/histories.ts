import {passages} from './petition'
import {stories} from './stories'
import {recording,type Bound} from './path-memory'

type RecordPage={
  where:string; name:string;act:string;mission:string;invite:string;question:string
  choices:readonly [string,string,string]
  captions:readonly [string,string,string]
  contrasts:readonly [string,string,string]
  extracts:{voice:string;words:string}[]
  warning:string
}
// Wording in the viewer is modern and punctuated. Each excerpt occurs
// inside the original story's locked passage. Present-day choices never
// enter the array of extracts.
export const records:RecordPage[]=[
  {
    where:'战国 · 渑池',name:'缶声入简',act:'击缶',mission:'敲一次，决定在简上写谁。',
    invite:'渑池相会，赵王鼓瑟。蔺相如捧缶上前，秦王也击了一下。现在由你执笔。',
    question:'这次会面，你要记下哪一幕？',
    choices:['赵王鼓瑟','秦王击缶','两件都记'],
    captions:['我只记赵王鼓瑟。','我只记秦王击缶。','我把鼓瑟与击缶并列。'],
    contrasts:['只读这一行，另一位君王似乎从未动手。','若只听缶声，先前的瑟声会被抹去。','你把两件事放到了一起。再看秦方写下的“令”字，是谁让谁演奏？'],
    extracts:[{voice:'秦方所记',words:'某年月日，秦王与赵王会饮，令赵王鼓瑟。'},{voice:'赵方所记',words:'某年月日，秦王为赵王击缶。'}],
    warning:'两行均据《史记》记述的御史落笔，今加标点。原字“缻”写作“缶”。器物与音色是艺术模拟，未见当时原简。'
  },
  {
    where:'西汉 · 长安',name:'留下她的声音',act:'展卷',mission:'展读上书，截取你愿意传下去的一段。',
    invite:'父亲面临刑罚，缇萦跟到长安。慢慢展卷，从她自述家情读到她愿意付出的代价。',
    question:'篇幅只容一段。把哪一段收入你的行记？',
    choices:['父亲的处境','改过的出路','她的请求'],
    captions:['我把篇幅留给她为父亲说的话。','我留下了对改过出路的追问。','我记下她愿为父亲付出的代价。'],
    contrasts:['你留下了一家人的处境。再看她怎样把话题推向所有受刑之人。','你抓住了对人日后的追问。再看看她愿以什么代价换来机会。','你保留了她的请求。请求与最后下达的诏令是两段不同的文字。'],
    extracts:[{voice:'《史记》所载诏令节选',words:'其除肉刑。'}],
    warning:'后续刑制仍有变化。这里不把她的请求改写成文帝的原话，也不能由一道诏令推定后世所有身体刑罚消失。'
  },
  {
    where:'西汉 · 拟建露台',name:'没有落成的台',act:'比算',mission:'摆出十户的筹码，再想一想该为谁留一笔。',
    invite:'汉文帝想建一座露台。工匠估价百金。怎样让人理解这个数字？试把十户中等人家的家产放到另一边。',
    question:'若你来写这一页，先让人看到什么？',
    choices:['工匠的估价','十户的家产','文帝的取舍'],
    captions:['我先写工匠估出的百金。','我让读者先看见十户人家的家产。','我把文帝的取舍放在开头。'],
    contrasts:['只写工匠估价，读者会怎样想象百金的分量？','你和书中的说法都把目光转向了人家。这十户只是比方。','你让掌权者先出场。把工匠和中等人家写回去，读者会多知道些什么？'],
    extracts:[{voice:'《史记》叙述',words:'尝欲作露台，召匠计之，直百金。'},{voice:'本纪所记文帝的话',words:stories.terrace.quote}],
    warning:'本纪以反问收束这段记载，常解为文帝止建。筹码只是把文中比喻摆给你看，不是实际征收或等额户产统计。承霁殿为虚构借景。'
  }
]
export const questions=['我会先问还有谁没有说话','我会把依据留给后来的人','我想听听另一边怎样记']
export const recordAt=(n:number)=>stories[recording.stops[n]]
export function heard(n:number,pick:number){
  const q=records[n].extracts
  if(n===1)return [{voice:'从上书选读 · '+passages[pick].label,words:passages[pick].text},...q]
  return q
}
export function finalNote(work:Bound){
  const [a,b,c]=work.picks
  const opening=['从一侧的瑟声','从一声击缶','从并排的两行'][a]
  const middle=['一个家庭的处境','人能否改过','缇萦的代价'][b]
  const end=['工匠的估价','十户人家','掌权者的决定'][c]
  return opening+'写起，你留下了'+middle+'，最后把'+end+'放在前面。还想把哪一个人的声音写回来？'
}
