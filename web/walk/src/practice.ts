import type {TableFrame} from './tea-table'
export type ObjectStudy='tea'|'drum'
export type Study=ObjectStudy|'catkin'
export type Brew='water'|'tea'|'froth'
export type ModelViewer={
  phase:(level:number,brew?:Brew)=>void
  table?:(frame:TableFrame|null)=>void
  act:(pour?:boolean)=>void
  aim:(dx:number,dy:number)=>void
  pause:(paused:boolean)=>void
  dispose:()=>void
}
export const isStudy=(id:string|undefined):id is Study=>id==='tea'||id==='drum'||id==='catkin'
export const studyNames={tea:'试一试火候',drum:'击缶记事',catkin:'檐下咏雪'}
export const studied={tea:'已辨二沸',drum:'已记缶声',catkin:'已题新雪'}

/** Simplified excerpts, punctuated here, within each story's pinned primary source. */
export const studyQuotes={
  tea:['第二沸，出水一瓢。','腾波鼓浪，为三沸。','以所出水止之，而育其华也。','凡酌置诸碗，令沫饽均。','沫饽，汤之华也。'],
  drum:['令赵王鼓瑟','秦王为赵王击缶。'],
  catkin:['撒盐空中差可拟。','未若柳絮因风起。']
}
