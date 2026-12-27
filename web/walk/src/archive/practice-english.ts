import type {PracticeWords} from '../practice-language'
import {studyQuotes} from '../practice'

const seats=['Family','Traveler','Me'] as const
const to=['family','the traveler','myself']
const positions=['Left','Middle','Right'] as const
const quotes=studyQuotes.tea
const scoops=(n:number)=>n+' scoop'+(n===1?'':'s')

// Modern English instructions and readings. The quoted Chinese is unchanged.
export const practiceEn:PracticeWords={
  lang:'en',close:'Close',ready:'Opening the object…',
  provenance:{tea:'Teahouse · The Classic of Tea',drum:'East gallery · Shiji'},
  heading:{tea:'Three boils',drum:'Two records'},
  repeat:'Reset',story:'Read again',exit:'Explore',serve:'Watch the host',
  explain:{tea:'An imagined pot shows three stages of boiling.',drum:'The jar and its sound are simulations.'},
  host:'The host and the serving gesture are fictional.',noHost:'Back in the scene. Visit the teahouse in 3D to see the host.',
  offered:guest=>guest===undefined?'The host serves tea · Drag to look around':'The host serves tea · First to '+to[guest],
  saved:'In journal',temporary:'This tab only',
  actions:{hit:'strike',scoop:'scoop',add:'add tea',pour:'pour back',again:'boil again'},
  describe:(id,action)=>(id==='tea'?'Pot':'Jar with simulated sound')+'. Tap to '+action+'.',
  rotate:(touch,action)=>(touch?'Drag':'Drag or use arrows')+' to turn · Tap to '+action,
  diagram:action=>'Diagram · Tap to '+action,
  cool:'Less heat',heat:'More heat',scoop:'Scoop water',add:'Add tea',pour:'Pour the water back',restart:'Boil again',
  boiling:['','Tiny bubbles rise in the middle','Bubbles ring the rim like pearls','Waves roll across the pot'],
  waves:'The tea rises in a foamy wave',foam:'The tea is still. Froth floats on top.',
  when:'In Lu Yu’s method, is it time to take out a ladle of water?',
  early:'Too soon. Fish-eye bubbles mark the first boil. Try more heat.',
  late:'Too late. “'+quotes[1]+'” Rolling waves mark the third boil. Try less heat.',
  keep:'“'+quotes[0]+'” At the second boil, set one ladle of water aside. You’ll need it soon.',
  rolling:'The tea rolls like a wave. Remember the water you set aside?',
  settle:'“'+quotes[2]+'” The water stops the boil and brings out the “flower” of the tea, its froth.',
  first:'Qin’s record · “'+studyQuotes.drum[0]+'” The king of Zhao was ordered to play the se.',
  hit:'Strike',again:'Again',qin:'Qin',zhao:'Zhao',who:'Who?',for:'played for',strike:'',
  start:'Keep the record for Zhao. Strike the earthenware jar first.',
  subject:'Which king struck the jar? Pick his state first.',
  guest:'Which king did he play for?',reverse:'The kings are reversed. Zhao played the se. Who struck the jar? Try again.',
  compare:'“'+studyQuotes.drum[1]+'” Qin played for Zhao. What would you miss if you read only the first record?',
  silent:'Sound unavailable. You can still write. The jar is a simulation.',
  divide:'Serve tea',undo:'Undo',return:'Put back',clear:'Reset',back:'Pot',
  seats,positions,reflection:[
    'Who in your family would you sit with until the tea was gone?',
    'If you walked together only a little way, what would you ask this traveler?',
    'When you look after others, do you leave a warm bowl for yourself?'
  ],
  source:'Chapter 5 (Chinese) ↗',game:'The guests, six scoops and froth counts are part of the game.',
  save:'Save',done:'Saved',retry:'Retry',update:'Update',
  confirm:'Replace',failed:'Unsaved',
  noted:'Your pouring order and first guest are in the journal on this device.',lost:'Only in this tab. You may lose the note when you close it.',
  overwrite:'You can update your local note. We’ll ask before replacing it.',local:'You can save the order and first guest on this device only.',
  conflict:'Another tab changed the note. This round is still unsaved.',replace:'Only one tea note is kept. Press Replace to overwrite it.',
  changed:'Another tab updated the note. Its changes are safe.',invalid:'The journal changed. Return to the scene and revisit the teahouse.',
  cups:(i,full)=>'Three bowls. Arrow keys to choose. Enter to '+(full?'offer':'pour')+' to '+to[i]+'.',
  map:'Diagram · ',adjust:'Pick another bowl or put this one back',pick:'Tap a bowl to serve it first',
  fill:touch=>touch?'Tap a bowl or drag the ladle to it':'Click or drag to a bowl · Arrows and Enter also work',
  serving:(n,flower)=>'Scoop '+n+' of 6 · Froth '+flower,
  filled:(i,flower)=>seats[i]+' · Full. Next scoop has '+flower+' froth.',
  question:'Who gets the first bowl?',offering:i=>'First bowl for '+to[i],
  rules:'Two scoops per bowl. Some have more froth. How will you share it?',
  compareFoam:even=>'“'+quotes[3]+'” Lu Yu asks for even froth. '+(even?'You shared both tea and froth equally.':'Equal tea, uneven froth.'),
  water:['Empty','1 scoop','Full'],flower:n=>'Froth '+n,
  seat:(i,water,flower,full)=>positions[i]+' bowl. '+seats[i]+', '+scoops(water)+', froth '+flower+'.'+(full?' Full, choose another bowl.':''),
  focus:(i,flower)=>positions[i]+' · '+seats[i]+', froth '+flower
}
