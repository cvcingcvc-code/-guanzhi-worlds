// An imagined path of sound in the poem. These are reading positions,
// not measurements of a temple, the historical river or a real bell.
export const reaches=['far','crossing','bow'] as const
export type Reach=typeof reaches[number]
export function isReach(v:unknown):v is Reach{
  return reaches.some(key=>key===v)
}
export const reachText={
  far:{tag:'桥外',sense:'隔着一座桥，余音很轻。',after:'望见桥外的灯，先想象钟声还在远处。',prompt:'你会把这句诗寄给远处的谁？'},
  crossing:{tag:'水上',sense:'一重重水纹，接住了钟声。',after:'循着水纹，想象声音走过的那段路。',prompt:'从桥到船，沿途有什么值得写下来？'},
  bow:{tag:'船边',sense:'人停下来，余声还在。',after:'声近了，船上那个未眠的人也近了。',prompt:'你在等谁捎来一声问候？'}
} as const

/** An audition belongs to one open sheet. Repeating a position is
 * intentional, but the comparison needs two different distances. */
export class Listening {
  readonly visited=new Set<Reach>()
  focus?:Reach
  previous?:Reach
  pick(reach:Reach){
    if(!isReach(reach))return false
    if(this.focus!==reach)this.previous=this.focus
    this.focus=reach
    this.visited.add(reach)
    return true
  }
  get kept(){return this.visited.size>=2?this.focus:undefined}
}
export type Ripple={focus?:Reach;seconds:number;still:boolean}
export type WakeMarks=Record<Reach,{x:number;y:number}>
export const paperMarks:WakeMarks={
  far:{x:.39,y:.36},crossing:{x:.674,y:.497},bow:{x:.353,y:.604}
}

// In a very narrow portrait or a low landscape frame the projected
// water points can be closer than a readable label. Separate the labels,
// retaining the dots and the ends of the leaders at the true positions.
export function nameplates(marks:WakeMarks,w:number){
  const shift=(key:Reach)=>{
    const sign=key==='crossing'?1:-1
    return sign*Math.max(0,46-sign*(marks[key].x-.5)*w)
  }
  return {far:shift('far'),bow:shift('bow'),crossing:shift('crossing')}
}
