import type {GameKey} from './game-texts'

// New interpretive text. Keep the revealing part separate from the question.
// The order corresponds to the two existing choices in stories.ts.
export type EnglishStory={
  time:string
  kind:string
  scene:string
  question:string
  answers:readonly [string,string]
  reading:string
  object:string
}
export const questions:Record<GameKey,EnglishStory>={
  boat:{
    time:'Eastern Jin',kind:'Anecdote',
    scene:'Snow lit up the night in Shanyin. Wang Ziyou remembered a friend in Shan and set out by boat. It took all night to reach Dai Andao’s door.',
    question:'In the anecdote, what did Wang do at the door?',
    answers:['He knocked and woke his friend.','He turned around and left.'],
    reading:'Wang said the impulse to go had passed. Why did he have to see Dai? Would the journey alone have been enough for you?',
    object:'Boat and lantern'
  },
  tea:{
    time:'Tang',kind:'Tea manual',
    scene:'Listen for a faint sound. Lu Yu describes three stages of boiling water. In the first, small bubbles appear like the eyes of a fish.',
    question:'What marks the second boil?',
    answers:['Bubbles line the rim like a string of pearls.','Waves roll across the surface.'],
    reading:'Watch the rim. When the bubbles form a string, Lu Yu takes out a ladleful of water. The rolling waves come later, at the third boil.',
    object:'Tea bowl and window'
  },
  bell:{
    time:'Tang',kind:'Poem',
    scene:'In Zhang Ji’s poem, the moon sets and a crow calls. At midnight a bell sounds beyond the water. One verb draws the boat into the poem.',
    question:'Which word takes the sound to the traveller?',
    answers:['过 · passes the boat','到 · reaches the boat'],
    reading:'The word 到 means “reaches”. From Hanshan Temple outside Gusu, the sound travels to the boat. Where does that put you as a listener?',
    object:'Bridge and bell'
  },
  canal:{
    time:'Sui',kind:'Historical account',
    scene:'In 605, Emperor Yang called up workers to dig the Tongji Canal. In the Book of Sui, an order for boats follows close behind.',
    question:'The canal drew Yellow River water at Banzhu. Where did it lead?',
    answers:['The Huai River','The Qiantang River'],
    reading:'The record connects the Yellow River to the Huai. To picture a single boat here, think of the people who dug the canal, cut timber and built boats.',
    object:'Stele and waterway'
  },
  rice:{
    time:'Late Qin to early Han',kind:'Historical biography',
    scene:'Han Xin was hungry. A woman washing silk floss by the water shared her food with him day after day. He promised a great reward.',
    question:'How did she respond in the account?',
    answers:['She agreed on a price and a day to meet.','She was angry. She had expected nothing in return.'],
    reading:'The woman said she had fed him out of pity. Much later, the account describes a generous gift from Han Xin. Did they understand that meal in the same way?',
    object:'Basket on the bank'
  },
  law:{
    time:'Western Han',kind:'Historical biography',
    scene:'A man stepped out from under a bridge and startled Emperor Wen’s horse. Zhang Shizhi imposed a fine. The emperor was angry. What if he had been hurt?',
    question:'How did Zhang respond?',
    answers:['He defended the fine under the law.','He increased the penalty to calm the emperor.'],
    reading:'Zhang stood by the fine. If a ruling changed with the emperor’s mood, who could rely on the law? After a long silence, the emperor accepted the ruling.',
    object:'Avenue and lanterns'
  },
  drum:{
    time:'Warring States',kind:'Historical biography',
    scene:'At Mianchi, the king of Qin had a scribe record that the king of Zhao played a string instrument. Lin Xiangru then persuaded the king of Qin to strike an earthenware jar once.',
    question:'What did Lin do next?',
    answers:['He put down the jar and left with his king.','He asked the Zhao scribe to record the strike.'],
    reading:'Lin called for a second record. This time the king of Qin had played for the king of Zhao. How much can the choice of a subject change a record?',
    object:'Earthenware jar and beater'
  },
  terrace:{
    time:'Western Han',kind:'Historical account',
    scene:'Emperor Wen of Han considered building a terrace. The account gives the estimate as 百金. He looked for another way to express the cost.',
    question:'What did the emperor compare it with?',
    answers:['The wealth of ten households of middling means','The cost of a court banquet'],
    reading:'The estimate equalled the wealth of ten households of middling means. The emperor kept the buildings he had inherited and dropped the plan. The terrace was never built.',
    object:'Steps and double eaves'
  },
  letter:{
    time:'Western Han',kind:'Historical account',
    scene:'Tiying followed her father to Chang’an, where he faced punishment. In a petition, she offered to enter government service as a bondwoman to redeem him.',
    question:'What did Tiying say punishment could take away?',
    answers:['The chance to live in one’s home town','The chance for a damaged body to be whole again'],
    reading:'She argued that a person might wish to change and still have no way to undo the harm to the body. The account goes on to describe an imperial edict on mutilating punishments.',
    object:'Desk and scroll'
  },
  catkin:{
    time:'Eastern Jin',kind:'Anecdote',
    scene:'Snow began to fall more heavily. Grand Tutor Xie asked his family what it looked like. His nephew Xie Lang suggested salt tossed into the air.',
    question:'What image did Xie’s niece offer?',
    answers:['Willow fluff rising on the wind','Plum blossoms opening at night'],
    reading:'Her image brings the wind into the scene. The account tells us that Xie laughed with delight. It does not say he declared a winner.',
    object:'Plum branch and round window'
  }
}
