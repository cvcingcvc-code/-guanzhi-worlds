import {initialize,shots,scenes} from './index.js'

const params=new URLSearchParams(location.search)
const host=document.getElementById('world')
const read=(key,options)=>options.includes(params.get(key))?params.get(key):undefined
const flag=key=>params.has(key)?params.get(key)==='1':undefined
const shot=read('shot',Object.keys(shots))
const scene=shot?undefined:read('scene',Object.keys(scenes))
const quality=read('quality',['standard','light','auto'])
const engine=read('engine',['auto','webgl','cpu'])
const amount=Number(params.get('weather'))
const viewer=initialize(host,{scene,shot,quality,engine,paused:flag('paused'),auto:flag('auto'),
  controls:flag('controls'),weather:params.has('weather')&&Number.isFinite(amount)?amount:undefined})
// Host must explicitly supply its exact origin. Never accept a wildcard or opaque origin.
function hostOrigin(text){
  try{
    const url=new URL(text)
    if(['https:','http:'].includes(url.protocol)&&text===url.origin)return text
  }catch{}
}
const origin=hostOrigin(params.get('parent'))
if(origin&&window.parent!==window){
  const send=(event,data)=>parent.postMessage({channel:'guanzhi/1',event,...data},origin)
  const height=()=>send('height',{height:Math.ceil(host.getBoundingClientRect().height)})
  const observer=new ResizeObserver(height)
  observer.observe(host)
  window.addEventListener('message',async e=>{
    if(e.origin!==origin||e.source!==parent||e.data?.channel!=='guanzhi/1')return
    const {action,value,requestId}=e.data
    if(!Number.isSafeInteger(requestId))return
    let ok=true
    try{
      switch(action){
        case 'setShot':case 'setScene':case 'setQuality':
          if(typeof value!=='string')throw new TypeError()
          ok=await viewer[action](value)
          break
        case 'setWeather':case 'seek':if(!Number.isFinite(value))throw new TypeError();viewer[action](value);break
        case 'setPose':
          if(!value||![value.x,value.y,value.z].every(Number.isFinite))throw new TypeError()
          viewer.setPose(value)
          break
        case 'setAuto':if(typeof value!=='boolean')throw new TypeError();viewer.setAuto(value);break
        case 'resume':case 'pause':case 'reset':viewer[action]();break
        case 'getState':break
        case 'retry':ok=await viewer.retry();break
        case 'destroy':observer.disconnect();viewer.destroy();break
        default:ok=false
      }
    }catch{ok=false}
    send('result',{requestId,ok,state:viewer.getState()})
  })
  height()
  viewer.ready.then(ok=>send('ready',{ok,state:viewer.getState()}))
}
