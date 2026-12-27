import type {Setting} from './rice-place'

export const acts={
  beside:['递到手边','Offer it'],
  between:['摆在两人之间','Sit together'],
  apart:['留在另一端','Give space']
}
const notes={
  beside:['我把饭推到空碗旁，问他愿不愿意接。','I slid the rice up to the empty bowl and asked if he wanted it.'],
  between:['我把饭摆在中间，添了一双筷子，邀他同坐。','I set the rice between us with two pairs of chopsticks and invited him to sit.'],
  apart:['我给饭碗加了盖，招呼他一声，留他独坐。','I covered the rice, let him know it was there and gave him room.']
}
const echoes={
  beside:['如果他摇头，你会怎么办？','What would you do if he shook his head?'],
  between:['陪人吃一顿饭和送人一顿饭，差别在哪儿？','How does sharing a meal differ from giving one?'],
  apart:['你受人帮助时，希望对方留下，还是走开？','When someone offers you help, would you like them to stay?']
}
export function mealNote(key:Setting){
  return `<aside class="meal-note" data-setting="${key}"><b>我的选择 · 当代设想</b><p>${notes[key][0]}</p><em>${echoes[key][0]}</em></aside>`
}
export function inEnglish(key:Setting){
  return {note:notes[key][1],question:echoes[key][1]}
}
