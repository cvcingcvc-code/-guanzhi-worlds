import type {GameKey} from './game-texts'

// Modern observation prompts for the guide, before the player has seen the
// account. Keep post-reading instructions and solutions out of this page.
const prompts:Record<GameKey,readonly [string,string]>={
  boat:['看船灯照亮的那一段水面。为了见一个人，你愿意走多远？','Look at the pool of light around the boat. How far would you go to see a friend?'],
  tea:['看茶器，想一想。没带计时器，你怎样告诉同伴现在该舀水了？','Look at the tea vessels. Without a clock, how would you tell a friend when to scoop?'],
  bell:['在桥上找一个能看见船的角度。钟声和你隔了些什么？','Find the boat from the bridge. What lies between you and the sound of the bell?'],
  canal:['沿碑边望向水面。如果要让一艘船从这里经过，得有哪些人动手？','Look past the stele to the water. Whose work makes one boat trip possible?'],
  rice:['从竹篮看到岸边。对一个饥饿的人来说，一餐饭值多少？','Look from the basket to the bank. What is a meal worth to someone who is hungry?'],
  law:['想象两个人隔着御道相望。受到惊吓的一方会怎么说？','Imagine two people across the avenue. What might the one who was startled say?'],
  drum:['看一看缶口。如果只能留下一句记录，你想让读者听到谁的声音？','Look at the mouth of the jar. If you could write one line, whose voice would you preserve?'],
  terrace:['从台阶望向屋檐。决定要不要建一座台，你先问工匠什么？','Look from the steps to the eaves. Before building a terrace, what would you ask a craftsperson?'],
  letter:['看向案上的书卷。替家人求助，第一句写自己的处境还是别人的难处？','Look at the scroll. In a petition for your family, whose predicament would you describe first?'],
  catkin:['借圆窗框住一片雪。第一眼看到的是颜色，还是飘落的样子？','Frame the snow in the round window. What catches your eye first, colour or movement?']
}
export const arrivalQuestion=(id:string,en:boolean)=>prompts[id as GameKey][en?1:0]
