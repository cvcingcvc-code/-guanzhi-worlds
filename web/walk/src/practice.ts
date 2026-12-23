export type Study='tea'|'drum'
export type Brew='water'|'tea'|'froth'
export type ModelViewer={
  phase:(level:number,brew?:Brew)=>void
  act:(pour?:boolean)=>void
  aim:(dx:number,dy:number)=>void
  pause:(paused:boolean)=>void
  dispose:()=>void
}
export const isStudy=(id:string|undefined):id is Study=>id==='tea'||id==='drum'
export const studyNames={tea:'试一试火候',drum:'击缶记事'}
export const studied={tea:'已辨二沸',drum:'已记缶声'}

/** Simplified excerpts, punctuated here, within each story's pinned primary source. */
export const studyQuotes={
  tea:['第二沸，出水一瓢。','腾波鼓浪，为三沸。','以所出水止之，而育其华也。'],
  drum:['令赵王鼓瑟','秦王为赵王击缶。']
}
