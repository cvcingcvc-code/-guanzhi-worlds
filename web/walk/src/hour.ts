/** Lighting states are for contemporary staging. Voyage always takes place at night. */
export const hours={scene:'随景',dawn:'清晨',dusk:'日暮',night:'入夜'} as const
export type Hour=keyof typeof hours
const key='guanzhi.walk.light'
export const knownHour=(v:unknown):v is Hour=>v==='scene'||v==='dawn'||v==='dusk'||v==='night'
export function getHour(query:string|null){
  if(knownHour(query))return query
  try{
    const saved=localStorage.getItem(key)
    if(knownHour(saved))return saved
  }catch{/* A preference need not be persisted. */}
  return 'scene'
}
export function saveHour(value:Hour){
  try{localStorage.setItem(key,value);return true}catch{return false}
}
