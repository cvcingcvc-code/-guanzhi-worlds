import type {V} from './kit'
import {docks,type Pier} from './boat'
import type {Point} from './places'

/** These are camera directions in the fictional sets, never historical coordinates.
 * Period, genre, narrative, quotation and locators come from the same pinned Tale. */
export type Observation={name:string;cue:string;from:V;aim:V;fov:number}
export type ObjectNote={
  object:string;people:string;where:string;event:string
  theme:string;reading:string;question:string
  frames:[Observation,Observation]
}
const see=(name:string,cue:string,from:V,aim:V,fov:number):Observation=>({name,cue,from,aim,fov})
export const notes:Record<string,ObjectNote>={
  boat:{
    object:'乌篷与船灯',people:'王子猷、戴安道',where:'山阴至剡',event:'王子猷雪夜访友，至门而返。',
    theme:'舟 · 去与留',
    reading:'故事的转折在朋友门前。把视线从远处的渡口移回船灯，兴致或许已在路上得到回应。',
    question:'最近一次让你舍不得结束的路途，目的地还重要吗？',
    frames:[
      see('看船身','沿船舷看过去，乌篷把船上的空间分成了几段？',[-8.34,2.84,13.37],[-3.38,.81,11.62],47),
      see('看船灯','灯在篷外。若现在转身回去，你还想多看一眼哪一处水光？',[-5.75,1.43,7.8],[-4.224,1.125,8.96],40)
    ]
  },
  tea:{
    object:'茶盏与竹窗',people:'陆羽',where:'《茶经》所述煮茶法',event:'辨认水从初沸到三沸的变化。',
    theme:'茶 · 候时',
    reading:'陆羽把动作交给水的变化来决定。先看到器壁连珠，才知道何时取水。窗边的布置借这种等待，让人静下来细看。',
    question:'平日急着做决定时，哪一种细小变化值得再等一等？',
    frames:[
      see('数茶盏','壶前有几只茶盏？再找找壶嘴和提梁。',[-11.26,2.17,3.28],[-13.04,1.72,3.11],39),
      see('辨竹影','竹叶映在圆窗上。比较窗的圆弧与两侧直棂怎样框住光。',[-11.76,2.63,3.35],[-14.294,2.57,3.38],47)
    ]
  },
  bell:{
    object:'石桥与悬铃',people:'张继',where:'诗中姑苏城外的寒山寺与客船',event:'夜泊的听者从船上听见远处钟声。',
    theme:'钟 · 远处与此刻',
    reading:'以有形的小铃提示无形的远声。诗把寺与客船放在相邻两句，读到“到”时，听者的位置才格外清楚。桥栏小铃是游戏线索。',
    question:'闭眼听一种远处的声音。它会把你带回哪里？',
    frames:[
      see('看桥拱','从水面向上找桥额，再沿拱弧找到另一岸。',[.15,1.45,4.43],[0,2.35,-4.48],42),
      see('看悬铃','在桥栏旁找铃下的红色垂饰。想想诗中的钟声从哪里传来。',[.003,5.13,-4.78],[1.11,4.825,-6.03],35)
    ]
  },
  canal:{
    object:'水驿碑与河道',people:'隋炀帝、参与渠工的人们',where:'通济渠，板渚至淮河段',event:'大业元年开渠，史书另有采木造船的记载。',
    theme:'水 · 相连的劳作',
    reading:'碑面容得下两个字，水路却要靠许多人合力开凿。把目光从石头移向远处，想想哪些工作没有留在题字里。',
    question:'你熟悉的一条路，有谁一直在维护？',
    frames:[
      see('看题字','辨认牌面上的两个字。这块碑只为引路。',[6.32,2.19,-14.33],[8.84,1.86,-14.7],52),
      see('沿河望','沿水面望向拱桥，试着说出水上与岸边的两种工作。',[4.41,2.72,-17.05],[.2,1.34,-5.76],46)
    ]
  },
  rice:{
    object:'埠头竹篮',people:'漂母、韩信',where:'《史记》所写城下水边',event:'漂母多日给韩信饭吃，后来韩信赐她千金。',
    theme:'饭 · 施与和记得',
    reading:'篮子只用来提示日常。设想每一天都把一份饭带到岸边，再读漂母的“岂望报乎”，能分出给予与报答的两种心意。',
    question:'你愿意把自己收到过的一份帮助，怎样传给别人？',
    frames:[
      see('看竹篮','提梁下面，篮沿的编纹是一圈还是一层层？',[6.86,1.57,8.28],[5.32,1.17,7.4],39),
      see('看水埠','从河道回望篮子，找找系船的木桩、石岸和路面有多高。',[2.21,1.86,6.84],[5.51,.96,7.4],42)
    ]
  },
  law:{
    object:'御道与宫灯',people:'汉文帝、张释之',where:'中渭桥',event:'因行人惊马，廷尉坚持按律判罚。',
    theme:'路 · 共同的尺度',
    reading:'同一条路，对车上的人和桥下的人意味着不同的危险。两旁相对的灯是这一幕的观看提示，借它来讨论公正。',
    question:'讲述一场争执时，你会先听哪一方，再听哪一方？',
    frames:[
      see('看两边','沿中间的浅色石板往前看。两盏灯各在路的哪一侧？',[0,2.46,13.69],[0,1.96,1.38],48),
      see('看灯格','灯格从中间分开。试着比一比左右两边，再回头看路两旁的灯。',[-4.53,2.01,9.16],[-2.8,2.04,8.25],45)
    ]
  },
  drum:{
    object:'陶缶与击具',people:'蔺相如、秦王、赵王、两国御史',where:'渑池',event:'从鼓瑟到击缶，两国御史各记下一笔。',
    theme:'缶 · 谁留下记录',
    reading:'两位君王先后奏乐。蔺相如关心的还有哪件事会被记下。一声短响，改变了后来读者能看到的文字。',
    question:'如果两个人写下同一场相遇，哪一个细节最容易被漏掉？',
    frames:[
      see('看缶耳','留意缶口两旁的耳状构件，找找它们是否成对。',[12.41,1.65,4.05],[13.83,1.37,3.91],39),
      see('看案面','从上方看，击具放在器物的哪一边？',[13.03,2.65,4.28],[13.84,1.1,3.9],48)
    ]
  },
  terrace:{
    object:'台阶与重檐',people:'汉文帝、工匠',where:'汉文帝拟建的露台',event:'听到工匠估价百金，文帝放弃修建。',
    theme:'台 · 取舍',
    reading:'眼前的殿堂用来想象造价。把一根梁、一段石阶与十户人家的生活放在一起想，能体会文帝换过的那把尺子。',
    question:'如果可以把一项开支留给别处，你最先会想到谁？',
    frames:[
      see('数石阶','从下往上看正中的石阶。雪多留在常走的中间，还是靠近栏杆的两边？',[1.88,1.87,-4.48],[0,1.08,-10.91],37),
      see('寻承托','沿红柱向上看，哪些木件一层层托起横梁？再找一找并排伸到瓦下的椽子。',[6.25,5.7,-13.39],[3.36,7.55,-17.97],35)
    ]
  },
  letter:{
    object:'书案与卷轴',people:'缇萦、太仓公、汉文帝',where:'随父到长安后上书',event:'缇萦提出替父赎罪，文帝随后下诏。',
    theme:'书 · 把处境说清',
    reading:'缇萦先写父亲，再写受刑之后还能否改过。她把一个家庭的痛苦讲成了掌权者也需要回答的问题。',
    question:'如果只有一句话，你想让决定者看见谁的明天？',
    frames:[
      see('看书案','找出笔尖和砚台。卷上是《史记》所载的上书，布景为当代想象。',[-12.895,2.39,-5.71],[-14.045,1.075,-5.45],35),
      see('看卷轴','从右往左读。哪句话从谈父亲转为谈所有受刑的人？',[-13.94,2.28,-5.45],[-14.06,1.053,-5.45],33)
    ]
  },
  catkin:{
    object:'梅枝与月窗',people:'谢太傅、谢朗与谢太傅的侄女',where:'谢氏家中',event:'家人咏雪，以撒盐、柳絮作比。',
    theme:'雪 · 观看的方法',
    reading:'红梅和月窗是今天给你的取景框。盐让人想到颗粒，絮把风也带进了画面。原典里没有用梅花来回答。',
    question:'把目光在亮窗和暗枝间移动。你想用什么比喻同一场雪？',
    frames:[
      see('留意花枝','在深色的树枝边，找几处红、白相接的地方。',[-11.02,2.46,9.68],[-12.44,2.36,10.87],39),
      see('看月窗','从梅旁望向圆窗，观察雪落在窗台的哪一面。',[-11.73,1.96,13.35],[-16.07,2.24,15.16],46)
    ]
  }
}
/** Follow the skiff even if a previous traveller left it on the other bank. */
export function observation(id:string,index:0|1,pier:Pier,v?:Point&{course:number}):Observation{
  const frame=notes[id].frames[index]
  if(id!=='boat')return frame
  const boat=v||docks[pier],left=boat.x>0?-1:1
  const cos=Math.cos(v?.course||0),sin=Math.sin(v?.course||0)
  function at([x,y,z]:V,eye=false):V{
    const a=(x-docks.boat.x)*(eye?left:1),b=z-docks.boat.z
    return [boat.x+cos*a-sin*b,y,boat.z+sin*a+cos*b]
  }
  return {...frame,from:at(frame.from,true),aim:at(frame.aim)}
}
