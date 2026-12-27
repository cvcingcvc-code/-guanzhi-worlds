import {type Land} from './places'
import {type Skiff} from './boat'
import type {Reach} from './echo-bank'

type Timbre='bell'|'drum'
/** Locally synthesised ambience. No permission prompt, download or microphone. */
export class CourtyardSound {
  private ctx?:AudioContext
  private mix?:GainNode
  private air?:GainNode
  private bed?:BiquadFilterNode
  private noise?:AudioBuffer
  private wake=0
  private lastStep=0
  private lastStroke=0
  private nextStroke=0
  private lastBell=-10
  private silentTimer=0
  active=false
  land:Land='river'
  private async unlock(){
    if(!this.ctx){
      const ctx=this.ctx=new AudioContext()
      const gain=this.mix=ctx.createGain()
      const limiter=ctx.createDynamicsCompressor()
      limiter.threshold.value=-12;limiter.ratio.value=5
      gain.gain.value=.35;gain.connect(limiter);limiter.connect(ctx.destination)
      const buffer=this.noise=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate),data=buffer.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
      const noise=ctx.createBufferSource(),f=this.bed=ctx.createBiquadFilter()
      f.type='lowpass';f.frequency.value=530;f.Q.value=.37
      const volume=this.air=ctx.createGain();volume.gain.value=0
      noise.buffer=buffer;noise.loop=true;noise.connect(f);f.connect(volume);volume.connect(gain)
      const wave=ctx.createOscillator(),sway=ctx.createGain()
      wave.frequency.value=.113;sway.gain.value=175;wave.connect(sway);sway.connect(f.frequency)
      wave.start();noise.start()
    }
    await this.ctx.resume()
    if(this.ctx.state!=='running')throw Error('Audio blocked')
  }
  async set(value:boolean){
    clearTimeout(this.silentTimer)
    if(!value){
      this.active=false
      if(this.air)this.air.gain.value=0
      await this.pause(true)
      return
    }
    await this.unlock()
    this.air!.gain.value=.298
    this.active=true
    this.chime('open')
  }
  async pause(p:boolean){
    if(!this.ctx)return
    if(p)await this.ctx.suspend()
    else if(this.active)await this.ctx.resume()
  }
  private note(pitch:number,length:number,level:number,wait=0,attack=.006,bus?:AudioNode){
    if(!this.ctx||!this.mix)return
    const ctx=this.ctx,s=ctx.currentTime+wait
    const o=ctx.createOscillator(),v=ctx.createGain()
    o.frequency.setValueAtTime(pitch,s);o.frequency.exponentialRampToValueAtTime(pitch*.994,s+length)
    v.gain.setValueAtTime(.00001,s)
    v.gain.exponentialRampToValueAtTime(level,s+attack)
    v.gain.exponentialRampToValueAtTime(.00001,s+length)
    o.connect(v);v.connect(bus||this.mix);o.start(s);o.stop(s+length+.04)
    o.onended=()=>{o.disconnect();v.disconnect()}
  }
  private strike(what:Timbre,wait=0,bus?:AudioNode){
    if(what==='drum'){
      // One stroke, with inharmonic partials and a short clay-like attack.
      this.note(173,.59,.44,wait);this.note(281,.33,.26,wait);this.note(562,.14,.175,wait)
      this.note(972,.063,.081,wait);this.note(1612,.05,.06,wait)
      return
    }
    this.lastBell=this.ctx!.currentTime
    for(const v of [136,204.9,272.9,327.5,493.2,704.6]){
      this.note(v,v<300?6:4.8,v<300?.217:.079,wait,.006,bus)
      this.note(v*1.003,4.3,.043,.052+wait,.02,bus)
    }
  }
  private auditionId=0
  private audition?:GainNode
  private restAfter(ms:number){
    clearTimeout(this.silentTimer)
    if(!this.active)this.silentTimer=window.setTimeout(()=>{
      if(!this.active)void this.pause(true).catch(()=>{})
    },ms)
  }
  hush(){
    this.auditionId++
    if(!this.audition)return
    const gain=this.audition
    this.audition=undefined
    gain.gain.setTargetAtTime(0,gain.context.currentTime,.018)
    setTimeout(()=>gain.disconnect(),110)
  }
  // The same isolated strike is damped and placed to match the three
  // marks. No global opt-in and no microphone. Superseded taps cannot
  // start a bell after the sheet has closed.
  async listenAt(site:Reach,balance:number){
    this.hush()
    const token=this.auditionId
    await this.unlock()
    this.restAfter(6250)
    if(token!==this.auditionId)return
    const ctx=this.ctx!,voice=ctx.createBiquadFilter(),gain=this.audition=ctx.createGain()
    const [volume,hz]=site==='far'?[.46,258]:site==='crossing'?[.68,471]:[.96,1600]
    gain.gain.value=volume
    voice.type='lowpass';voice.frequency.value=hz;voice.Q.value=-3
    if(typeof ctx.createStereoPanner==='function'){
      const pan=ctx.createStereoPanner()
      pan.pan.value=Math.min(.48,Math.max(-.48,balance))
      voice.connect(pan);pan.connect(gain)
    }else voice.connect(gain)
    gain.connect(this.mix!)
    this.strike('bell',0,voice)
  }
  // A deliberate one-shot from a story never opts the player into background audio.
  async listen(what:Timbre,delay=0){
    const impact=performance.now()+delay*1000
    if(what==='bell')this.hush()
    const token=this.auditionId
    await this.unlock()
    this.restAfter(what==='bell'?6250:980+delay*1000)
    if(what==='bell'){
      if(token!==this.auditionId)return
      const bus=this.audition=this.ctx!.createGain()
      bus.connect(this.mix!)
      this.strike(what,Math.max(0,(impact-performance.now())*.001),bus)
    }else this.strike(what,Math.max(0,(impact-performance.now())*.001))
  }
  chime(what:'open'|'stamp'|Timbre|'arrive'){
    if(!this.active||!this.ctx)return
    if(what==='drum'){this.strike(what);return}
    if(what==='bell'){
      if(this.ctx.currentTime-this.lastBell>3)this.strike(what)
      return
    }
    const tune=what==='stamp'?[392,587.33,784]:what==='arrive'?[523,659]:[349.2,523.25]
    tune.forEach((v,i)=>{this.note(v,1.9,.235,i*.164);this.note(v*2.006,.7,.065,i*.164)})
  }
  metalTap(force:number,gap=0){
    if(!this.active||!this.ctx)return
    const amount=Math.min(1,Math.max(0,force))
    this.note(139,.189,.32*amount,gap,.01)
    this.note(324,.105,.25*amount,gap,.003)
    this.note(1138,.21,.053*amount*amount,gap,.008)
  }
  knock(){
    for(const gap of [.18,.7,1.22])this.metalTap(1,gap)
  }
  private stroke(now:number,v:Skiff){
    const side=Math.sign(Math.cos(v.phase))
    const previous=this.lastStroke
    this.lastStroke=side
    if(v.power<.12||side===previous||now<this.nextStroke)return
    this.nextStroke=now+.46
    const ctx=this.ctx!,source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain()
    source.buffer=this.noise!
    filter.type='bandpass';filter.Q.value=.59
    filter.frequency.setValueAtTime(420,now)
    filter.frequency.exponentialRampToValueAtTime(1340,now+.155)
    filter.frequency.exponentialRampToValueAtTime(321,now+.74)
    amp.gain.setValueAtTime(.0001,now)
    amp.gain.exponentialRampToValueAtTime(v.power*.252,now+.133)
    amp.gain.exponentialRampToValueAtTime(.0001,now+.868)
    source.connect(filter);filter.connect(amp);amp.connect(this.mix!)
    source.start(now,Math.random()*4,.88)
    source.onended=()=>{source.disconnect();filter.disconnect();amp.disconnect()}
    this.note(side>0?173:154,.15,.043*v.power,.019,.013)
  }
  update(steps:number,v?:Skiff){
    if(!this.active||!this.ctx)return
    const now=this.ctx.currentTime
    if(v)this.stroke(now,v)
    if(now>this.wake){
      const tones=this.land==='river'?[293.66,329.63,392,440,587.33]:[220,261.63,329.63,392,440]
      const pitch=tones[Math.floor(Math.random()*tones.length)]
      this.note(pitch,3.85,.116,0,.073);this.note(pitch*1.502,3.51,.061,.29,.061)
      this.note(pitch*.5,5.2,.121,0,.31)
      this.bed?.frequency.setTargetAtTime(this.land==='river'?831:446,now,.5)
      this.wake=now+3.7+Math.random()*3.4
    }
    if(steps>this.lastStep+.717){
      this.note((this.land==='river'?113:86)+Math.random()*12,.148,.122)
      this.note(177,.079,.064)
      this.lastStep=steps
    }else if(steps<this.lastStep)this.lastStep=steps
  }
}
