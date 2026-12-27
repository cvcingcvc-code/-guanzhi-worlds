/** All coordinates are in metres. North is -Z. The river and palace are invented stages. */
export type Land = 'river' | 'snow'
export type Point = { x: number; z: number }
export type Camp = { land: Land; label: string; spawn: Point; yaw: number; span: number; sub: string }
export const lands: Record<Land, Camp> = {
  river: { land:'river', label:'烟雨江南', spawn:{x:-6.86,z:12.9}, yaw:0.444, span:25, sub:'听雨桥' },
  snow: { land:'snow', label:'雪落京华', spawn:{x:-1.28,z:11.85}, yaw:.041, span:23, sub:'承霁殿' }
}
export const bridges = [-4.5, 19]
export const bank = 0.68
export const court = 0.25
export const ramp = 1.68
export const terraceWalls=[[4.557,9.16],[13.629,17.269]] as const
export const parapets=[4.39,9.33,13.46] as const
export const firstPost=-8.15,lastPost=-12.64
export const TAU = Math.PI * 2
export const clamp = (n:number,a:number,b:number) => Math.max(a,Math.min(n,b))
export const distance = (a:Point,b:Point) => Math.hypot(a.x-b.x,a.z-b.z)
export const heading = (a:Point,b:Point) => Math.atan2(b.x-a.x,a.z-b.z)
export const wrap = (a:number) => Math.atan2(Math.sin(a),Math.cos(a))
export const blend = (n:number,t:number,rate:number,dt:number) => n+(t-n)*(1-Math.exp(-rate*dt))
export const bridgeHeight = (x:number) => bank+2.7*Math.cos(Math.min(Math.abs(x)/5.4,1)*Math.PI*.5)
export const stoneHeight = (z:number) => court+ramp*clamp((-z-8)/4.8,0,1)
export function floor(land:Land,x:number,z:number) {
  if(land==='snow') return stoneHeight(z)
  return bridges.some(b=>Math.abs(z-b)<=1.65) ? bridgeHeight(x) : bank
}

export type Landmark = {
  id:string; land:Land; name:string; token:string; pos:Point; marker:Point;
  height:number; reach:number; hint:string
}
function pin(id:string,land:Land,name:string,token:string,x:number,z:number,mx:number,mz:number,
  height:number,reach:number,hint:string):Landmark {
  return {id,land,name,token,pos:{x,z},marker:{x:mx,z:mz},height,reach,hint}
}
export const landmarks:Record<Land,Landmark[]> = {
  river:[
    pin('boat','river','乌篷渡','舟', -6.2,10.1, -3.66,9.3,2.14,3.6,'西岸 · 登舟看雪'),
    pin('tea','river','临水茶寮','茗', -11.08,3.31, -12.98,3.15,1.74,3.6,'西岸 · 煮水试火候'),
    pin('bell','river','听雨桥','钟', -.55,-4.5, .84,-6.03,1.97,3.3,'石拱桥 · 听钟补诗'),
    pin('canal','river','水驿碑','渠', 7.26,-14.3, 8.93,-14.7,2.46,3.45,'东岸北端 · 柳下石碑'),
    pin('rice','river','浣纱埠','粟', 6.78,8.3, 5.32,7.4,1.13,3.25,'东岸 · 石阶边的竹篮')
  ],
  snow:[
    pin('law','snow','御道','衡', -.5,9.1, -2.8,8.25,2.22,3.65,'南门内 · 御道望柱旁'),
    pin('drum','snow','东廊陶缶','音', 11.76,4.3, 13.85,3.9,1.93,3.4,'东廊 · 击缶记事'),
    pin('terrace','snow','承霁殿','度', 0,-14.76, 0,-17.29,2.93,3.36,'北面正殿 · 从石阶登台'),
    pin('letter','snow','西廊书案','简', -11.93,-5.18, -14.06,-5.45,1.51,3.36,'西廊 · 读缇萦上书'),
    pin('catkin','snow','照雪梅','絮', -10.6,9.8, -12.85,10.27,2.55,3.6,'西南角 · 寻一枝红梅')
  ]
}
export const allPins=[...landmarks.river,...landmarks.snow]
export function findPin(id:string) {return allPins.find(p=>p.id===id)}
// Obstacles shared between construction, traversal, automatic routing and the map.
export type Prop = {kind:'tree'|'lamp'|'basket'|'plum'|'table'|'stele'|'pillar'|'vessel'|'lion'|'rock'|'bamboo'; x:number; z:number; r:number}
const object=(kind:Prop['kind'],x:number,z:number,r:number):Prop=>({kind,x,z,r})
export const props: Record<Land,Prop[]> = {
  river:[
    ...[[-5.42,-13.6],[-5.16,4.9],[5.38,14.4],[5.39,-.8],[5.37,-18.6],[-5.7,21.3]].map(([x,z])=>object('tree',x,z,.45)),
    object('stele',8.93,-14.7,.86),object('basket',5.32,7.4,.59),
    object('table',-13.06,3.12,1.05),object('bamboo',-9.277,7.102,.361),object('bamboo',-9.256,-.633,.361),
    ...[[-5.39,15.84],[-5.41,-7.81],[5.36,-8.4],[5.39,4.55],[-5.4,.02],[5.32,16.58]].map(([x,z])=>object('lamp',x,z,.28)),
    ...[[-9.9,.43],[-9.9,6.37],[-13.95,.43],[-13.95,6.37]].map(([x,z])=>object('pillar',x,z,.22))
  ],
  snow:[
    object('vessel',13.85,3.9,.96), object('table',-14.06,-5.45,1.01),
    object('plum',-12.85,10.27,1.1), object('plum',13.72,-4.89,.69),
    ...[-1,1].flatMap(sign=>[
      object('lion',sign*5.36,-6.2,.94),object('lamp',sign*2.8,8.25,.46),
      object('lamp',sign*8.16,1.15,.46),object('lamp',sign*6.7,-14.37,.4),
      object('plum',sign*14.2,15.94,.77),object('rock',sign*13.77,13.7,.91),
      ...[-16.3,-7.2,-.65,6.2,12.6,18.65].map(z=>object('pillar',sign*16,z,.37))
    ])
  ]
}
export function onRamp(x:number){
  return Math.abs(x)<3.93 || Math.abs(Math.abs(x)-11.4)<1.59
}
export function surface(land:Land,x:number,z:number){
  const ax=Math.abs(x)
  if(land==='snow'){
    return ax<=15.56 && z>=-17.38 && z<=18.65 && (z>=-7.7||z<=-13.1||onRamp(x))
  }
  if(Math.abs(z)>21.9)return false
  if(x< -9.55 && x>=-13.61 && z>=.91 && z<=5.85){
    // Benches and shelves project into the tea room on both sides.
    return x> -10.62||z>=1.57&&z<=5.19
  }
  if(ax>=5.52&&ax<=9.55)return true
  return ax<5.52 && bridges.some(b=>Math.abs(z-b)<=1.22)
}
export function walkable(land:Land,x:number,z:number) {
  return Number.isFinite(x)&&Number.isFinite(z)&&surface(land,x,z)&&
    !props[land].some(o=>(o.x-x)**2+(o.z-z)**2<(o.r+.29)**2)
}
export function nearPin(land:Land,p:Point){
  return landmarks[land].find(s=>distance(p,s.pos)<=s.reach&&
    !(s.id==='bell'&&Math.abs(p.z+4.5)>1.6)&&
    !(s.id==='tea'&&(p.z<.81||p.z>5.93)))
}
