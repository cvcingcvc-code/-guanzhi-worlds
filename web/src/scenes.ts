export type SceneId = 'snow'|'river'
export type ShotId = 'axis'|'gallery'|'lantern'|'stern'|'arch'|'tea'
export type Quality = 'auto'|'standard'|'light'
export type Level = Exclude<Quality,'auto'>

export type Pose = {x:number; y:number; z:number}
export type Phase='loading'|'ready'|'fallback'|'destroyed'
export type UiState={
  phase:Phase; scene:SceneId; shot:ShotId; quality:Quality; level:Level
  auto:boolean; paused:boolean; weather:number
}

export const scenes: Record<SceneId,{title:string; shots: ShotId[]}> = {
  snow:{title:'雪落京华',shots:['axis','gallery','lantern']},
  river:{title:'烟雨江南',shots:['stern','arch','tea']}
}
export type Shot={
  scene: SceneId
  name:string
  source:string
  description:string
  /** Maximum horizontal, vertical and axial fractions of the measured envelope. */
  travel:[number,number,number]
  /** Near clip in metres (independent from transfer depth). */
  near:number
  /** Focal scale of the auxiliary lens and geometry it passes through. */
  scale:number
  hidden:string[]
  /** Restore these groups together on a third depth-tested projection at the same focal scale. */
  detail?:string[]
  /** Small environment pass, sharing the wider lens. */
  clouds?:boolean
  /** Linear colour chosen from the sky, used beyond all geometry. */
  sky:number
  weather:number
  /** Original aerial perspective, in world metres. */
  fog:[number,number,number]
}
const canal:Pick<Shot,'scale'|'hidden'|'sky'|'fog'>={
  scale:.8,hidden:['boat','willow','lantern','wares'],sky:0xdad8d2,fog:[5.86,.01854,49.66]
}
export const shots:Record<ShotId,Shot>={
  axis:{
    scene:'snow',name:'万重宫阙',source:'S85',description:'雁群越过宫门，第一束光沿着积雪照上正殿。',
    travel:[.69,.49,.68],near:5,scale:.85,hidden:['geese','winter'],sky:0xc1b7ac,weather:0,
    fog:[453,.00278,146]
  },
  gallery:{
    scene:'snow',name:'风雪长廊',source:'S55',description:'穿过飞雪看向临霄门，屋顶和回廊层层向远处退去。',
    travel:[.51,.47,.64],near:1.1,scale:.8,hidden:['winter','lantern'],sky:0x9eacbc,weather:.86,
    fog:[157,.00478,201]
  },
  lantern:{
    scene:'snow',name:'檐下灯',source:'S82',description:'檐角挑起一盏宫灯。沿着灯穗向上，可以找到覆雪的瓦口。',
    travel:[.48,.44,.54],near:.19,scale:.8,hidden:['lantern','ice','censer','balustrade'],detail:['balustrade'],sky:0xd8cbbb,weather:.13,
    fog:[2.4,.003279,87]
  },
  stern:{
    ...canal,hidden:[...canal.hidden,'arcade','coping','bridge'],detail:['bridge','coping'],clouds:true,scene:'river',name:'东廊听雨',source:'J133',description:'从东岸廊下望出去，灯影在橹后慢慢散开。',
    travel:[.58,.44,.56],near:.12,weather:.36
  },
  arch:{
    ...canal,hidden:[...canal.hidden,'bridge'],detail:['bridge'],clouds:true,scene:'river',name:'桨声过拱',source:'J134',description:'柳梢垂到石拱上，船夫的斗笠在远窗前划出一道剪影。',
    travel:[.64,.55,.63],near:.12,weather:.28
  },
  tea:{
    ...canal,scene:'river',name:'隔水问茶',source:'J83',description:'茶汤尚热，壶上的刻柳和窗外的柳枝彼此相望。',
    travel:[.37,.34,.41],near:.067,hidden:['tea','wares','willow'],weather:.04
  }
}
export function assetStem(id:ShotId){return shots[id].scene+'/'+id}
export function validShot(key:string):key is ShotId{return Object.hasOwn(shots,key)}
export function validScene(key:string):key is SceneId{return Object.hasOwn(scenes,key)}
export function validQuality(key:string):key is Quality{return key==='auto'||key==='light'||key==='standard'}
