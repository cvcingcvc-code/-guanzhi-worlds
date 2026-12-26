import {byCode,type Entry} from '../archive/knowledge'
import {anchor,citation,type Stop,type Sheet} from './schema'

// An editable opening question. The old text and the modern response have
// separate fields. A new lesson does not become a new source in the graph.
export function article(k:Entry):Stop{
  const n=k.nodes
  return {
    source:citation(k),spot:anchor(k.stage.pin),task:'open',
    index:{people:n.person.join('·'),place:n.place.join('·'),theme:n.theme.join('·'),period:n.period.join('·'),
      event:n.event.join('·'),objects:n.object.join('·'),relation:'同篇索引，不能据此断定人物相识或曾在此相遇。'},
    zh:{title:k.name,voice:k.interpretation,look:k.look,reflect:k.reflect,
      question:'要向同伴介绍这段文字，你先讲哪一件事？',a:'先读能找到的一句',b:'先讲我在场景里看到的',
      replyA:'指一个有分量的字，说说换掉它，意思会如何改变。',replyB:'指出一件画面有而原文未必有的物件。说清哪些是今天的想象。'},
    en:{title:k.en.name,voice:k.en.point,look:'Find one detail in the scene. Is it actually named in the passage?',reflect:k.en.today,
      question:'How would you introduce this passage to a friend?',a:'Read one line of the text',b:'Point to a detail in this scene',
      replyA:'Choose one word. How would the meaning change if you replaced it?',replyB:'Name a detail created by the designers. Say which parts are imagined.'}
  }
}
export function one(k:Entry):Sheet{
  return {title:k.name,english:k.en.name,group:'general',state:'draft',note:'',goal:'用原文中的一个字，分辨记载与当代创作。',
    objective:'Use one detail in the text to tell the source apart from its modern staging.',stops:[article(k)]}
}
export function water():Sheet{
  const [tea,bell,canal]=['tea','bell','canal'].map(id=>article(byCode(id)!))
  tea.task='order'
  tea.index.relation='陆羽以水的声与形区分沸次，茶寮与壶是今天的创作。'
  tea.zh={title:'壶边，等一个信号',voice:'茶寮借来一把壶，陪我们读陆羽。鱼眼大小的气泡、轻轻的水声，都说水才初沸。再等一会儿，沿着器壁看，像一串珠子。把两个画面按顺序交给下一位煮茶人。',look:'走到茶寮，指出壶嘴与提梁。设想自己俯看的是敞口的煮茶器，目光沿着内壁走一圈。',
    question:'按《茶经》里的先后，哪种水象先出现？',a:'鱼目，微有声',b:'缘边，似连珠',
    replyA:'听到轻微的声音，先记下一沸。看见器壁连珠，再记二沸。',replyB:'留意“缘边”二字。陆羽把器壁边的连珠放在鱼目之后。',reflect:'下次着急时，有什么小信号值得你再等一等？'}
  tea.en={title:'Waiting by the kettle',voice:'Imagine an open vessel. Lu Yu describes bubbles like fish eyes, with a faint sound. Then a string of pearls appears around the rim. Pass these two observations on to the next person making tea.',
    look:'Find the spout and handle. Imagine looking down into an open pot. Trace the inside of its rim.',question:'Which sign comes first in Lu Yu’s account?',a:'Small bubbles and a faint sound',b:'Pearls around the rim',
    replyA:'A faint sound marks the first boil. The string of pearls comes next.',replyB:'Look again at the rim. The pearls appear after the first small bubbles.',reflect:'When you are in a hurry, what little signal is worth waiting for?'}
  bell.task='second'
  bell.index.relation='张继诗中把寒山寺和客船用钟声相连。听雨桥为借景。'
  bell.zh={title:'桥上，声音到哪里',voice:'站在桥上，挑一头作远方，另一头作近处。张继写了一声看不见的钟。顺着“到”字走，钟声从寺院出发。请一人朗读，另一人用手指画出声音的路。',
    look:'沿桥拱找到对岸。把栏边的小铃当提示，想一想诗中钟声来自哪里。',question:'只凭这两句，钟声传到了哪里？',a:'这座听雨桥',b:'旅人停泊的客船',
    replyA:'听雨桥是我们今天的想象。再看“到”字后面跟了哪两个字。',replyB:'“到客船”把远处的寺和近处的听者连在一起。诗里没有这座桥的名字。',reflect:'离家很远的时候，哪一种声音能让你想起家？'}
  bell.en={title:'Where the bell is heard',voice:'Stand on the bridge. Choose one end for “far” and the other for “near”. Zhang Ji gives an invisible sound a direction. Read the lines aloud while a partner traces the sound’s journey from the temple.',
    look:'Follow the arch to the opposite bank. The little bell on this bridge is a clue invented for the walk.',question:'According to these lines, where does the sound arrive?',a:'At this bridge',b:'At the traveller’s boat',
    replyA:'This bridge is imaginary. Look for the words after 到, “reaches”.',replyB:'The words “reaches the boat” bring the temple and the listener together. The lines do not name this bridge.',reflect:'What sound reminds you of home when you travel?'}
  canal.index.relation='史书以帝王纪年记工程，参与者的个体经历须另找证据。'
  canal.zh={title:'碑旁，谁留下了水路',voice:'把目光从石碑移向河道。《隋书》留下了通济渠的名字和水的去向。这方小碑是今天为讲故事立的。若给它加一句话，你愿意把有限的地方留给谁？',
    look:'找出牌面的两个字。转身看看水面，再找一个维持这条水路可能要做的动作。',question:'给这块虚构的小碑写题记，你想先写什么？',a:'先写水从哪里来',b:'先问谁在照料水路',
    replyA:'可以从“板渚”“淮”读起。别把眼前河道当作实地测绘。',replyB:'留下这个问题。引文没给出工匠的姓名，找新材料之前让名字空着。',reflect:'你天天经过的一条路，谁在照料它？'}
  canal.en={title:'Whose work keeps a route open?',voice:'Look from the marker to the water. The Book of Sui records the name of the Tongji Canal and the course of the water. This stone was created for our story. There is room for one line. What would you write?',
    look:'Find two characters on the marker. Turn to the water. Mime one job that could help keep a channel open.',question:'What would you put on this imaginary stone?',a:'Where the water comes from',b:'A question about the workers',
    replyA:'Start with Banzhu and the Huai River. This waterway is an artist’s invention.',replyB:'Keep that question. The excerpt does not name the workers. Leave their names blank until you find evidence.',reflect:'Who looks after a route you take every day?'}
  return {title:'在江南，三次读水',english:'Three ways of reading water',group:'school',state:'draft',note:'',
    goal:'从一把壶、一座桥、一方碑读三种文字。每站用一个细节区分典籍、诗意与今天的想象。',objective:'Read a tea manual, a poem and a history. At each stop, use one detail to tell the source from our invention.',stops:[tea,bell,canal]}
}
