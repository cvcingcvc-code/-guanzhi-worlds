import {byCode,type Entry} from '../archive/knowledge'
import {findPin,walkable,nearPin,distance,type Landmark,type Point} from '../places'
import {direct} from '../navigation'

// Only data crosses the desk / player boundary. No imported markup, selectors,
// commands, scripts, asset paths or locations outside a known walkable stage.
export const format='wenjing.local-curation/1'
export const maxSize=512*1024
export const maxStops=10
export const states={draft:'起草中',return:'退回修改',check:'自查完成 · 待审'} as const
export const groups={general:'公众',school:'中学研学',family:'亲子共读',visitor:'入境导览'} as const
export const mechanics={open:'两种立场',first:'辨据 · 甲符合',second:'辨据 · 乙符合',order:'排次 · 先甲后乙',reverse:'排次 · 先乙后甲'} as const
export type Language='zh'|'en'
export type Copy={
  title:string;voice:string;look:string;question:string
  a:string;b:string;replyA:string;replyB:string;reflect:string
}
export type Citation={code:string;title:string;edition:string;quote:string;links:string[];kind:string;limit:string;rights:string}
export type Index={people:string;place:string;theme:string;period:string;event:string;objects:string;relation:string}
export type Spot={pin:string;pos:Point;marker:Point;height:number;reach:number}
export type Stop={source:Citation;index:Index;spot:Spot;task:keyof typeof mechanics;zh:Copy;en:Copy}
export type Sheet={
  title:string;english:string;goal:string;objective:string;group:keyof typeof groups
  state:keyof typeof states;note:string;stops:Stop[]
}
export class Invalid extends Error{}
function fail(msg:string):never{throw new Invalid(msg)}
export function citation(k:Entry):Citation{
  const {title,edition,quote,links}=k.source
  return {code:k.id,title,edition,quote,links:[...links],kind:k.kind,limit:k.limit,rights:k.rights}
}
export function anchor(pin:string):Spot{
  const p=findPin(pin)??fail('请指定已有场景中的地点')
  return {pin,pos:{...p.pos},marker:{...p.marker},height:p.height,reach:1.2}
}
export function target(spot:Spot):Landmark{
  const p=findPin(spot.pin)??fail('无此地点')
  return {...p,pos:{...spot.pos},marker:{...spot.marker},height:spot.height,reach:spot.reach}
}
export function placementIssue(s:Spot){
  const p=findPin(s.pin)
  if(!p)return '请选择现有地点'
  const {x,z}=s.pos
  if(distance(p.pos,s.pos)>2.100001)return '请在原站位 2.1 米内选点'
  if(!walkable(p.land,x,z)||!direct(p.land,p.pos,s.pos)||nearPin(p.land,s.pos)?.id!==p.id)return '这里无法安全到达，请改选通路'
  if(distance(p.marker,s.marker)>1.800001||Math.abs(s.height-p.height)>1.000001)return '标记应在原物件周围 1.8 米内，上下不超过 1 米'
  if(s.reach<.6||s.reach>1.8)return '触发半径应在 0.6 到 1.8 米'
  return ''
}
function obj(x:unknown,fields:string){
  if(!x||typeof x!=='object'||Array.isArray(x)||Object.getPrototypeOf(x)!==Object.prototype)fail('结构不符')
  const keys=fields.split(' ')
  if(Object.keys(x).length!==keys.length||keys.some(key=>!Object.hasOwn(x,key)))fail('字段缺失或有多余内容')
  return x as Record<string,unknown>
}
function line(x:unknown,label:string,n:number,optional=false){
  if(typeof x!=='string'||(!optional&&!x.trim()))fail('请填写'+label)
  if(x.length>n)fail(label+'超过 '+n+' 字符')
  if(/[<>\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/u.test(x)||/[\ud800-\udfff]/u.test(x))fail(label+'含标签、控制符或无效字符')
  return x.trim()
}
function oneOf<T extends Record<string,string>>(x:unknown,allowed:T):keyof T{
  if(typeof x!=='string'||!Object.hasOwn(allowed,x))fail('未知选项')
  return x
}
function number(x:unknown){
  if(typeof x!=='number'||!Number.isFinite(x)||Math.abs(x)>40||Math.abs(x*100-Math.round(x*100))>1e-8)fail('坐标应在场景内，最多两位小数')
  return Math.round(x*100)/100
}
function list(x:unknown,n:number){
  if(!Array.isArray(x)||x.length<1||x.length>n||Object.keys(x).length!==x.length)fail('条目数量不符')
  return Array.from(x) as unknown[]
}
function link(x:unknown){
  const s=line(x,'出处地址',550)
  let u:URL
  try{u=new URL(s)}catch{fail('请填写完整的 HTTPS 出处地址')}
  if(!/^https:\/\/[^\s\\]+$/i.test(s)||!u.hostname.includes('.')||u.username||u.password)fail('出处仅支持无账号密码的 HTTPS 地址')
  return s
}
function source(x:unknown):Citation{
  const d=obj(x,'code title edition quote links kind limit rights')
  const s={code:line(d.code,'出处编号',40),title:line(d.title,'书名篇卷',200),edition:line(d.edition,'版本行次',200),
    quote:line(d.quote,'引文',600),links:list(d.links,4).map(link),kind:line(d.kind,'类别',50),limit:line(d.limit,'解读边界',510),rights:line(d.rights,'权属',240)}
  if(s.code==='local')return s
  const k=byCode(s.code)
  if(!k||JSON.stringify(s)!==JSON.stringify(citation(k)))fail('内置引文、出处或版本不符，请重新选录资料')
  return s
}
function index(x:unknown):Index{
  const d=obj(x,'people place theme period event objects relation')
  return {people:line(d.people,'人物',140),place:line(d.place,'文本地点',140),theme:line(d.theme,'主题',180),
    period:line(d.period,'时期',100),event:line(d.event,'事件',180),objects:line(d.objects,'物件',120),relation:line(d.relation,'关系说明',280)}
}
function point(x:unknown){
  const d=obj(x,'x z')
  return {x:number(d.x),z:number(d.z)}
}
export function position(x:unknown):Spot{
  const d=obj(x,'pin pos marker height reach')
  const s={pin:line(d.pin,'地点',24),pos:point(d.pos),marker:point(d.marker),height:number(d.height),reach:number(d.reach)}
  const issue=placementIssue(s)
  if(issue)fail(issue)
  return s
}
function copy(x:unknown):Copy{
  const d=obj(x,'title voice look question a b replyA replyB reflect')
  const c={title:line(d.title,'篇名',96),voice:line(d.voice,'讲解',960),look:line(d.look,'观察',420),
    question:line(d.question,'问题',300),a:line(d.a,'甲项',130),b:line(d.b,'乙项',130),
    replyA:line(d.replyA,'甲反馈',420),replyB:line(d.replyB,'乙反馈',420),reflect:line(d.reflect,'思考',320)}
  if(c.a===c.b)fail('甲乙两项应有区别')
  return c
}
function stop(x:unknown,i:number):Stop{
  try{
    const d=obj(x,'source index spot task zh en')
    const shared={source:source(d.source),index:index(d.index),spot:position(d.spot),task:oneOf(d.task,mechanics)}
    const zh=copy(d.zh)
    try{return {...shared,zh,en:copy(d.en)}}
    catch(e){if(e instanceof Invalid)fail('英文 · '+e.message);throw e}
  }catch(e){if(e instanceof Invalid)fail('第 '+(i+1)+' 站 · '+e.message);throw e}
}
export function sheet(x:unknown):Sheet{
  const d=obj(x,'title english goal objective group state note stops')
  const state=oneOf(d.state,states)
  return {title:line(d.title,'路线名',68),english:line(d.english,'英文路线名',128),goal:line(d.goal,'学习目标',500),
    objective:line(d.objective,'英文目标',640),group:oneOf(d.group,groups),state,note:line(d.note,'自查或退回说明',480,state==='draft'),
    stops:list(d.stops,maxStops).map(stop)}
}
export function pack(d:Sheet){return JSON.stringify({format,sheet:sheet(d)},null,2)}
export function unpack(text:string):Sheet{
  if(new TextEncoder().encode(text).length>maxSize)fail('资料超过 512 KiB')
  let data:unknown
  try{data=JSON.parse(text)}catch{fail('无法解析，请选取本工作台导出的 JSON 备份')}
  const d=obj(data,'format sheet')
  if(d.format!==format)fail('无法识别的备份版本')
  const page=sheet(d.sheet)
  // Restored work is always a separate draft, never a review certificate.
  return {...page,state:'draft'}
}
