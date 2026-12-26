import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const js=await build({entryPoints:[fileURLToPath(new URL('../src/quality.ts',import.meta.url))],bundle:true,write:false,format:'esm'})
const {motionPixels,pixelLimit}=await import('data:text/javascript;base64,'+Buffer.from(js.outputFiles[0].contents).toString('base64'))
let n=0
for(const [w,h] of [[1920,1080],[1440,900],[1280,800],[768,1024],[430,932],[393,852],[390,844],[375,812],[360,740],[844,390],[3840,2160],[568,320]]){
  for(const dpr of [1,1.25,2,3])for(const mode of ['auto','smooth','fine']){
    const small=Math.min(w,h)<800
    const scale=mode==='smooth'?.5:mode==='auto'?.575:1
    const full=pixelLimit(mode,small,w,h,dpr)
    assert.equal(motionPixels(mode,small,w,h,dpr,1,false),Math.max(.42,full))
    const steady=motionPixels(mode,small,w,h,dpr,scale,false)
    assert.equal(steady,Math.max(.42,full*scale))
    const pressure=motionPixels(mode,small,w,h,dpr,scale,true)
    assert.equal(pressure,motionPixels(mode,small,h,w,dpr,scale,true))
    assert(pressure<=steady)
    if(mode==='auto'&&dpr===1&&w<=1440&&!small)assert.equal(pressure,steady)
    if(mode==='auto'&&(w===1920||small&&w===390&&dpr>1.9))assert(pressure<steady*.9)
    if(mode==='fine')assert.equal(pressure,steady)
    else{
      const target=mode==='smooth'?(small?127000:201000):(small?190000:450000)
      const floor=small?194:282
      assert(Math.min(w,h)*pressure>=Math.min(floor,Math.min(w,h)*steady)-1e-6)
      assert(w*h*pressure*pressure<=target+1||Math.min(w,h)*pressure<=floor+.01)
    }
    n++
  }
}
console.log('OK viewport scale bounds, fine quality, rotations and full rest',n)
