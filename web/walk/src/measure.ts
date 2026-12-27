import {qualityLabels,type Quality} from './quality'
import type {Land} from './places'
import type {Device} from './renderer'
import {MotionSizes,capacity} from './motion-sizes'

// Opt-in only. Never read a journal, URL text, UA, graphics model or
// input content. All histories are bounded and live on this page.
const tenth=(n:number)=>Math.round(n*10)/10
const now=()=>performance.now()
class Series{
  private samples:number[]=[]
  count=0
  push(v:number){if(Number.isFinite(v)&&v>=0)this.samples[this.count++%capacity]=v}
  over(limit:number){return this.samples.filter(v=>v>limit).length}
  result(){
    const sorted=this.samples.slice().sort((a,b)=>a-b)
    if(!sorted.length)return null
    const quantile=(p:number)=>tenth(sorted[Math.ceil(sorted.length*p)-1])
    return {total:this.count,n:sorted.length,mean:tenth(sorted.reduce((sum,v)=>sum+v,0)/sorted.length),
      p50:quantile(.5),p95:quantile(.95),max:tenth(sorted.at(-1)!)}
  }
}
function group(scene:Land,quality:Quality){
  return {scene,quality,assisted:0,windows:new MotionSizes(),sizes:new MotionSizes(),frames:new Series(),calls:new Series(),triangles:new Series(),submission:new Series(),gpu:new Series()}
}
type Group=ReturnType<typeof group>
type Timer={TIME_ELAPSED_EXT:number;GPU_DISJOINT_EXT:number}
type Pending={item:WebGLQuery;target:Group}
function gpuClock(gl:WebGL2RenderingContext){
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2') as Timer|null
  if(!ext)return
  const pending:Pending[]=[]
  let cancelled=false
  function collect(){
    if(cancelled||gl.isContextLost())return
    const disjoint=gl.getParameter(ext!.GPU_DISJOINT_EXT)
    while(pending.length&&(disjoint||gl.getQueryParameter(pending[0].item,gl.QUERY_RESULT_AVAILABLE))){
      const pair=pending.shift()!
      if(!disjoint)pair.target.gpu.push(Number(gl.getQueryParameter(pair.item,gl.QUERY_RESULT))/1e6)
      gl.deleteQuery(pair.item)
    }
  }
  function start(){
    if(cancelled||gl.isContextLost()||pending.length>=4||gl.getQuery(ext!.TIME_ELAPSED_EXT,gl.CURRENT_QUERY))return
    const item=gl.createQuery()
    if(item)gl.beginQuery(ext!.TIME_ELAPSED_EXT,item)
    return item
  }
  function end(item:WebGLQuery,target:Group){
    if(gl.isContextLost())return
    gl.endQuery(ext!.TIME_ELAPSED_EXT)
    pending.push({item,target})
  }
  function close(){
    collect()
    cancelled=true
    for(const p of pending)gl.deleteQuery(p.item)
    pending.length=0
  }
  return {collect,start,end,close}
}
function resources(){
  const entries=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')] as PerformanceResourceTiming[]
  // Aggregate totals only. A zero can be a cache hit or a hidden size.
  const net=entries.reduce((s,r)=>s+(r.transferSize||0),0)
  const body=entries.reduce((s,r)=>s+(r.encodedBodySize||0),0)
  const model=entries.filter(r=>/\/(boat|bay)\.bin$/.test(r.name)).reduce((s,r)=>s+(r.encodedBodySize||0),0)
  return {requests:entries.length,transferred:net||null,encodedBodyBytes:body||null,models:model||null}
}
const labels={ios:'iPhone 实机',android:'安卓实机',desktop:'电脑实机',simulation:'浏览器模拟',local:'未注明'}
const heap=()=>{
  const v=(performance as Performance & {memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize
  return v?tenth(v/1048576):null
}
export function measure(choice:string){
  const device=Object.hasOwn(labels,choice)?choice as keyof typeof labels:'local'
  const controller=new AbortController()
  const visits:{scene:Land,mode:'3d'|'map',quality:Quality,readyMs:number,jsMiB:number|null}[]=[]
  let tally=0
  const groups=new Map<string,Group>()
  let prev:Group|undefined,stamp=0
  let timer:ReturnType<typeof gpuClock>
  let begin=0,interrupted=false
  let models:ReturnType<typeof resources>|undefined
  let first:number|undefined,twoFrames:number|undefined
  let live:{geometries:number,textures:number,programs:number|null}|null=null
  function rest(){prev=undefined}
  const delays=new Series(),work=new Series(),paint=new Series()
  const observers:PerformanceObserver[]=[]
  if(typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes?.includes('event')){
    try{
      const observer=new PerformanceObserver(rows=>{
        for(const r of rows.getEntries())if(r.name==='click')paint.push(r.duration)
      })
      observer.observe({type:'event',durationThreshold:16} as PerformanceObserverInit)
      observers.push(observer)
    }catch{/* Event Timing is optional */}
  }
  addEventListener('click',event=>{
    if(!event.isTrusted)return
    const at=now(),delta=at-event.timeStamp
    if(delta>=0&&delta<60000)delays.push(delta)
    queueMicrotask(()=>work.push(now()-at))
  },{capture:true,signal:controller.signal})
  document.addEventListener('visibilitychange',()=>{
    rest();if(document.hidden)interrupted=true
  },{signal:controller.signal})
  function open(){
    rest()
    timer?.close();timer=undefined
    begin=now()
    live=null
  }
  function ready(scene:Land,quality:Quality,stage?:Device){
    const ms=now()
    if(stage){
      try{timer=gpuClock(stage.context)}catch{timer=undefined}
    }
    if(!tally){
      first=Math.round(ms);models=resources()
      requestAnimationFrame(()=>requestAnimationFrame(()=>{twoFrames=Math.round(now())}))
    }
    visits.push({scene,quality,mode:stage?'3d':'map',readyMs:Math.round(tally?ms-begin:ms),jsMiB:heap()})
    tally++
    if(visits.length>64)visits.shift()
  }
  // Count all passes including planar reflections. Restore Three's
  // counter policy even on a graphics error. Never wait for a GL timer.
  function frame(scene:Land,q:Quality,stage:Device,moving:boolean,draw:()=>void,assisted=false){
    if(!moving){rest();draw();return}
    const key=scene+'/'+q
    let bucket=groups.get(key)
    if(!bucket){bucket=group(scene,q);groups.set(key,bucket)}
    const t=now()
    if(prev===bucket)bucket.frames.push(t-stamp)
    prev=bucket;stamp=t
    const info=stage.renderer.info,old=info.autoReset
    info.autoReset=false;info.reset()
    let ticket:WebGLQuery|null|undefined
    try{
      if(bucket.calls.count%5===0){timer?.collect();ticket=timer?.start()}
      const started=now()
      draw()
      bucket.submission.push(now()-started)
      if(assisted)bucket.assisted++
      // Keep the physical buffer count comparable with old reports and
      // record the actual smaller viewports separately.
      if(stage.region.width)bucket.windows.push(stage.region.width,stage.region.height)
      bucket.sizes.push(stage.context.drawingBufferWidth,stage.context.drawingBufferHeight)
      bucket.calls.push(info.render.calls);bucket.triangles.push(info.render.triangles)
      live={geometries:info.memory.geometries,textures:info.memory.textures,programs:info.programs?.length??null}
    }finally{
      if(ticket)timer?.end(ticket,bucket)
      info.autoReset=old
    }
  }
  function report(){
    timer?.collect()
    const paints=performance.getEntriesByName('first-contentful-paint')
    return {
      schema:'guanzhi.device.1',environmentSelfReported:device,
      viewport:[innerWidth,innerHeight],dpr:tenth(devicePixelRatio),pageMs:Math.round(now()),backgrounded:interrupted,
      fcpMs:paints.length?Math.round(paints[0].startTime):null,
      uiReadyMs:first??null,twoRafMs:twoFrames??null,initialNetwork:models??null,network:resources(),jsMiB:heap(),rendererObjects:live,
      visits:tally,lastVisits:visits,clickQueueMs:delays.result(),clickCaptureToMicrotaskMs:work.result(),clickEventTiming16ms:paint.result(),
      motion:[...groups.values()].map(g=>{
        const frame=g.frames.result()
        return {scene:g.scene,quality:g.quality,frameMs:frame,fps:frame?.mean?tenth(1000/frame.mean):null,
          buffer:g.sizes.result(),heldWindows:g.windows.result(),assistedSubmissions:g.assisted,gapsOver100ms:g.frames.over(100),
          cpuSubmitMs:g.submission.result(),gpuMs:g.gpu.result(),draws:g.calls.result(),triangles:g.triangles.result()}
      })
    }
  }
  function html(){
    const r=report()
    const value=(n:number|undefined|null,unit=' ms')=>n!==null&&n!==undefined?n+unit:'未测得'
    const items=r.motion.map(m=>{
      const n=m.frameMs?.n??0,buffer=m.buffer,common=buffer?.common
      const hint=interrupted?'曾切后台，建议重测':n<30?'样本少，请再走一段':m.gapsOver100ms>0?'有较长间隔':''
      return `<section class="report-sample">
        <b>${m.scene==='river'?'江南':'京华'} · ${qualityLabels[m.quality]}</b><strong>${value(m.fps,' FPS')}</strong>
        <small>${n} 次连续间隔，超过 100 ms 的有 ${m.gapsOver100ms} 次</small>
        <small>${common?`常用画布尺寸 ${common.width} × ${common.height}　${common.frames} / ${buffer.n} 帧`:'未取得绘制尺寸'}</small>
        ${hint?`<small class="measure-hint">${hint}</small>`:''}
      </section>`
    }).join('')
    const advanced=r.motion.map(m=>`<small><b>${m.scene==='river'?'江南':'京华'} · ${qualityLabels[m.quality]}</b><br>
      P50 ${value(m.frameMs?.p50)}　P95 ${value(m.frameMs?.p95)}<br>
      CPU 提交中位 ${value(m.cpuSubmitMs?.p50)}　GPU 计时中位 ${value(m.gpuMs?.p50)}<br>
      ${m.assistedSubmissions?`动画回调延后，累计补绘 ${m.assistedSubmissions} 次<br>`:''}${m.heldWindows?.common?`其中 ${m.heldWindows?.n} 次在画布内缩小绘制，常用 ${m.heldWindows.common.width} × ${m.heldWindows.common.height}<br>`:''}平均绘制 ${value(m.draws?.mean,' 次/帧')}　${value(m.triangles?.mean,' 面/帧')}</small>`).join('')
    return `<div class="pad device-report"><div class="prefix">本机测量 · 自述设备 <span>${labels[device]}</span></div><h2 id="heading">游境表现</h2>
    <p><span>可操作 ${value(r.uiReadyMs)}</span>　<span>首次内容绘制 ${value(r.fcpMs)}</span></p>
    <div class="measure-stats">${items||'<p>尚无移动样本。回到三维，持续转身或走动约 20 秒，再来看这里。</p>'}
    <details><summary>帧时、绘制与点击详情</summary>${advanced}
      <p>已进入游境 ${r.visits} 次。最近一次 ${value(r.lastVisits.at(-1)?.readyMs)}。点击到浏览器呈现的中位时间 ${value(r.clickEventTiming16ms?.p50)}。</p>
      <small>仅统计移动时提交的画面。绘制尺寸取主画面缓冲区中出现最多的一档，单位为像素。帧时按连续两次提交间隔计算，含按住时的补绘，屏幕实际显示可能更慢。每项最多保留最近 ${capacity} 次。点击只计浏览器上报的较慢事件，阈值 16 毫秒。${interrupted?'页面曾切到后台，建议复测。':''}</small>
    </details></div>
    <p class="caption">仅导出性能汇总，不含行记。结束后会丢弃本页读数。</p>
    <div class="story-bottom"><button class="primary" data-do="save-measure">保存匿名 JSON</button>
    <button class="secondary" data-do="end-measure">结束测量</button></div>
    <div id="save-result" role="status"></div></div>`
  }
  function download(){
    const url=URL.createObjectURL(new Blob([JSON.stringify(report(),null,2)],{type:'application/json'}))
    const a=document.createElement('a')
    a.href=url;a.download='guanzhi-performance.json'
    document.body.append(a)
    try{a.click()}finally{a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),45000)}
  }
  function stop(){timer?.close();controller.abort();for(const o of observers)o.disconnect()}
  return {frame,ready,rest,open,html,download,stop}
}
export type LocalMeasurement=ReturnType<typeof measure>
