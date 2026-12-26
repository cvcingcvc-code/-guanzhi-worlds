import type {Subject,Lens,Audience} from './signals'
type Pair=[string,string]
export const samples:Pair[]=[
  ['孩子不愿接班，我还能给他留下什么？','My child does not want to take over our family business.'],
  ['走不到终点，这一趟还值得吗？','What makes a journey worth taking?'],
  ['同一件事，史官会怎么记？','Whose voice do the two court records preserve?']
]
export const titles:Record<Subject,Pair>={
  legacy:['下一代的选择','What one generation gives another'],
  library:['一座阁与一生藏书','The life of a library'],
  restart:['失意之后，再出发','Setting out after a setback'],
  journey:['去与留，由谁决定','Knowing when to turn back'],
  longing:['隔水听见故乡','Far from home'],
  history:['谁的声音会留下','Who makes the record?'],
  justice:['情面与法度','Favour and fairness'],
  craft:['一壶水，三次变化','Three changes in the kettle'],
  language:['雪落下来的样子','Ways to describe snow'],
  labor:['水路背后的人','The people behind a canal'],
  gratitude:['记住一饭之恩','Remembering an act of kindness'],
  architecture:['从檐下读建筑','Reading a building']
}
export const prompts:Record<Lens,Pair>={
  succession:['接手事业，还是接续一种责任？','Must a duty come with the same job?'],
  effort:['让下一代理解前人的付出','Make the work of earlier generations visible'],
  gift:['留下一样后来人用得上的东西','Leave something another person can use'],
  practice:['让一门手艺继续有人学','Keep a craft alive through practice'],
  freedom:['给孩子保留另选一条路的自由','Let the next generation choose a different path']
}
export const bridge:Record<Lens,Pair>={
  succession:['把家业换成一阁藏书。若书要留在一起，整理、保管和使用就得由同一个人承担吗？','Imagine a library kept together. Must one person sort it, care for it and use it?'],
  effort:['一本书能被找到，背后可能有几代人的抄写、题签与整理。试着让这些平常不被看见的动作留下痕迹。','Copying, labelling and sorting made books findable. Which acts of care could become visible?'],
  gift:['一本书、一张书目、一种找书的办法，哪一种更能留给未来的人？','Which will help a future reader most — a book, a catalogue or a way of finding things?'],
  practice:['把手艺放在藏书旁边想一想。物件可以锁起来，抄、校、教的办法又怎么留下？','Books can be locked away. How do the skills of copying, checking and teaching survive?'],
  freedom:['若各人有权选择自己的路，能不能有人守书、有人传抄，也有人只做读者？','Could someone keep books, another copy them and a third simply read?']
}
export const roles:Record<Audience,Pair>={
  public:['个人漫游','Solo'],parent:['亲子同行','Family'],school:['研学小组','Students'],guest:['入境导览','Visitors'],curator:['策展讲解','Guides']
}
export const roleTasks:Record<Audience,Pair>={
  public:['先不看别人的答案，给自己留一句话。','Write your own line before comparing views.'],
  parent:['两个人各选一样最想保留的细节，再交换理由。也可以彼此保留不同意见。','Pick one detail each and swap reasons. It is fine to disagree.'],
  school:['两人一组。一人指出文中的字句，另一人指出现场的创作，再交换角色。','Work in pairs. One points to a phrase in the text, the other to an invented detail. Swap roles.'],
  guest:['先说出眼前的一样东西，再用自己的语言向同伴解释它和古文的关系。','Name an object, then explain to a companion how it relates to the text. The game interface is in Chinese.'],
  curator:['请听众先指出证据，再给出你的讲解。标清哪句话是自己的理解。','Ask for evidence before giving a reading. Identify your own interpretation.']
}

export const reasons:Record<Subject,Pair>={
  legacy:['范氏藏书的记载可以帮助讨论责任如何交接。分家一事带有传闻标记，别把它当作教孩子照做的家规。','Accounts of the Fan library raise questions about care. A reported family arrangement is hearsay, not a rule for children.'],
  library:['从编目与抄书看见藏书的日常。读本可以查到每段材料的记述人和原字。','A library was built through copying and cataloguing. Follow each account back to its wording.'],
  restart:['暂时离开成败的尺度。先在门前决定要不要继续，再想哪些经历仍值得带走。古人轶事只作类比，不能替你判断事业前景。','Pause at the door before comparing your choice with an anecdote. What remains valuable after a setback? This is an analogy, not business advice.'],
  journey:['走到门口才回头，先前的路还剩下什么？试试掌橹靠岸，自己做一次决定。','Reach a door by boat. Decide whether to go on, then ask what made the journey matter.'],
  longing:['岸和船之间有多远？张继诗里的钟声，给在异乡的感受留了一条可以听见的线索。','The bell in Zhang Ji’s poem crosses the water. Listen for a sense of distance from home.'],
  history:['三次执笔，每次只能留下有限的篇幅。再看史书写下了什么。','Choose what to record three times and compare your choices with the historical account.'],
  justice:['把皇帝受惊与廷尉断案放在一起，看同一条法度会遇到怎样的压力。','What happens to a legal judgement when an emperor has been frightened?'],
  craft:['陆羽写下不同的沸腾迹象。试着在水声和气泡中找到它们。','Lu Yu describes stages of boiling. Find their signs in the water and its sound.'],
  language:['让盐粒和柳絮遇上同一阵风，试着用自己的话形容它们。','Watch salt and willow fluff in the same gust. Find your own comparison.'],
  labor:['把目光从水路转到开渠的人。通行的便利由谁承担？','Look from the canal to its builders. Who carried the cost of passage?'],
  gratitude:['对读漂母与韩信的一段相遇，想想受助和报答之间有没有别的可能。','Read about Han Xin and a woman who shared her food. What can gratitude mean beyond repayment?'],
  architecture:['先从眼前的木构或水面入手，分辨看得见的细节与后人的解释。','Start with a roof or a pool. Separate what you can observe from what a writer inferred.']
}
export const scenes:Record<Subject|'intro',[string,string,string]>={
  intro:['stern','江南　·　乌篷渡','Jiangnan · Boat landing'],
  journey:['arch','江南　·　桥畔','Jiangnan · Bridge'],
  restart:['stern','江南　·　乌篷渡','Jiangnan · Boat landing'],
  longing:['arch','江南　·　听雨桥','Jiangnan · Bridge'],
  labor:['arch','江南　·　水道','Jiangnan · Waterway'],
  gratitude:['stern','江南　·　河埠','Jiangnan · Quay'],
  legacy:['tea','江南　·　临水茶寮','Jiangnan · Tea table'],
  library:['tea','江南　·　临水茶寮','Jiangnan · Tea table'],
  craft:['tea','江南　·　临水茶寮','Jiangnan · Tea table'],
  history:['lantern','京华　·　回廊','Jinghua · Gallery'],
  justice:['axis','京华　·　中轴','Jinghua · Courtyard'],
  language:['gallery','京华　·　雪霁','Jinghua · After snow'],
  architecture:['axis','京华　·　殿宇','Jinghua · Roofscape']
}
