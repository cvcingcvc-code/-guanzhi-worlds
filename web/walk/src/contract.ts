import {allPins,findPin,type Land} from './places'
import {themes,getTheme} from './themes'
import {routeId} from './route'
import {recording,heritage,isLens,familyOrders} from './path-memory'
import type {Audience,Lang,Lens} from './guide/signals'

export const ns='guanzhi.walk.v1'
export const contract='guanzhi.walk/1.1'
// A separate, opt-in feature. Do not infer it from the older 1.1 guide.
export const readingProfile='guanzhi.reading/1'
export function readingFeatures(){
  return {profile:readingProfile,languages:[...languages],stories:allPins.map(p=>p.id),practices:['tea','drum']}
}
const scenes=['river','snow'] as const
const audiences=['public','parent','school','guest','curator'] as const satisfies readonly Audience[]
const languages=['zh','en'] as const satisfies readonly Lang[]
const routes=[routeId,recording.id,heritage.id] as const
export type RouteName=typeof routes[number]
export const isRoute=(value:unknown):value is RouteName=>routes.some(k=>k===value)
export const isScene=(value:unknown):value is Land=>scenes.some(k=>k===value)

export type Destination={type:'open';scene:Land}|{type:'walk'|'story'|'theme'|'route';id:string}
type Fields={type?:unknown;scene?:unknown;id?:unknown;offer?:unknown}
export function target(msg:Fields):Destination|undefined{
  const {type,id}=msg
  if(type==='open'&&isScene(msg.scene))return {type,scene:msg.scene}
  if(typeof id!=='string')return
  if((type==='walk'||type==='story')&&findPin(id))return {type,id}
  if(type==='theme'&&getTheme(id))return {type,id}
  if(type==='route'&&isRoute(id))return {type,id}
}

// Only public catalogue keys are exchanged. Never relay a free-text prompt,
// an arbitrary URL, a title, an HTML string, or a profile object.
export type Offer={lang?:Lang;audience?:Audience}&(
  {route:'family';lens?:Lens}|{route:Exclude<RouteName,'family'>}|
  {theme:string}|{story:string}|{stop:string}|{scene:Land}
)
export type Brief={target:Destination;lang:Lang;audience:Audience;lens?:Lens}
export type Invalid='fields'|'one-target'|'destination'|'language'|'audience'|'lens'
export type Check={ok:false;reason:Invalid}|{ok:true;brief:Brief;offer:Offer}
const keys=['scene','stop','story','theme','route'] as const
const allowed=new Set<string>([...keys,'lang','audience','lens'])
const isLang=(v:unknown):v is Lang=>languages.some(k=>k===v)
const isAudience=(v:unknown):v is Audience=>audiences.some(k=>k===v)

export function checkOffer(raw:unknown):Check{
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return {ok:false,reason:'fields'}
  const r=raw as Record<string,unknown>
  if(Object.keys(r).some(k=>!allowed.has(k)))return {ok:false,reason:'fields'}
  const provided=keys.filter(k=>Object.hasOwn(r,k))
  if(provided.length!==1)return {ok:false,reason:'one-target'}
  const key=provided[0],id=r[key]
  const dest=target(key==='scene'?{type:'open',scene:id}:{type:key==='stop'?'walk':key,id})
  if(!dest)return {ok:false,reason:'destination'}
  const lang=Object.hasOwn(r,'lang')?r.lang:'zh'
  const audience=Object.hasOwn(r,'audience')?r.audience:'public'
  if(!isLang(lang))return {ok:false,reason:'language'}
  if(!isAudience(audience))return {ok:false,reason:'audience'}
  const brief:Brief={target:dest,lang,audience}
  if(Object.hasOwn(r,'lens')){
    const lens=r.lens
    if(key!=='route'||id!==heritage.id||!isLens(lens))return {ok:false,reason:'lens'}
    brief.lens=lens
  }
  return {ok:true,brief,offer:{[key]:id,lang,audience,...(brief.lens?{lens:brief.lens}:{})} as Offer}
}

export function featureList(){
  return {
    contract,sameOrigin:true,reportByDefault:false,
    commands:['open','walk','story','theme','route','pause','resume','present'],
    scenes:[...scenes],places:allPins.map(p=>p.id),stories:allPins.map(p=>p.id),
    themes:themes.map(t=>t.id),routes:[...routes],lenses:Object.keys(familyOrders),
    briefLanguages:[...languages],gameLanguages:['zh'],audiences:[...audiences],
    reporting:['off','completion','session']
  }
}
export type Features=ReturnType<typeof featureList>
