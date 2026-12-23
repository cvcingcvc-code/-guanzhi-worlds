export const qualityLabels={auto:'自动',smooth:'流畅',fine:'精致'} as const
export type Quality=keyof typeof qualityLabels
const key='guanzhi.walk.quality'
export const knownQuality=(q:unknown):q is Quality=>q==='auto'||q==='fine'||q==='smooth'
export function preference(hint:string|null){
  if(knownQuality(hint))return hint
  try{
    const saved=localStorage.getItem(key)
    if(knownQuality(saved))return saved
  }catch{/* Private windows may reject storage */}
  return 'auto'
}
export function remember(value:Quality){
  try{localStorage.setItem(key,value);return true}catch{return false}
}
export function pixelLimit(q:Quality,small:boolean,width:number,height:number,dpr:number){
  const budget=q==='smooth'?(small?590000:1030000):q==='fine'?(small?1800000:3000000):(small?1100000:2180000)
  return Math.min(dpr||1,q==='smooth'?1.04:q==='fine'?2.1:1.7,Math.sqrt(budget/(width*height)))
}
