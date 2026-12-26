// Reproducible on-foot views. This fixture is bundled in memory for local QA only.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/architecture')
await mkdir(out,{recursive:true})
const scene=process.env.LAND||'snow'
const source=`import {createView} from './renderer'
import {loadModel} from './assets'
import {walkable} from './places'
import {Walker} from './navigation'
const land=${JSON.stringify(scene)},signal=new AbortController().signal
const stage=await createView(document.querySelector('canvas'),land,await loadModel(land,signal),signal,'auto',${JSON.stringify(process.env.LIGHT||'scene')})
window.pose=([x,z,yaw,pitch,eyes=true,mag=1])=>{
 if(!walkable(land,x,z))throw Error('Unreachable '+x+' '+z)
 const w=new Walker(land)
 Object.assign(w,{x,z,yaw,face:yaw,pitch,eyes})
 stage.dolly(0);stage.dolly(mag)
 stage.draw(w,0,true)
}
window.booted=true`
const built=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,write:false,format:'esm'})
const files=new Map([['/rig.js',built.outputFiles[0].contents],['/rig.html','<!doctype html><html lang=zh><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>body{margin:0}canvas{display:block;width:100vw;height:100dvh}</style><canvas id="vista"></canvas><script type=module src="./rig.js"></script></html>']])
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files}),browser=await launch()
const poses=scene==='snow'?{
  frost:[-11.84,13.695,-1.565,.481,true,1.23],ledge:[-13.49,12.215,-2.954,.568,true,1.16],
  glint:[-11.95,15.321,-.846,.357,true,1.285],garden:[11.511,12.447,2.088,.272,true,1.35],
  sprig:[-10.246,9.622,-1.811,-.058,true,1.39],shadows:[-10.767,11.72,-1.124,.182,false],
  mount:[-5.359,-4.57,0,.188,true,1.49],ear:[-5.125,-4.888,-.228,.29,true,1.88],
  cup:[-3.424,-5.961,-1.443,.34,true,1.49],eastern:[5.361,-3.924,.011,.246,true,1.41],
  pines:[-12.023,-13.65,-2.14,-.195,true,1.85], flanks:[-1.28,11.85,1.45,-.36,true,2.17],
  axis:[-1.28,11.85,.041,.22,false],ramp:[.6,-4.92,-.05,.01],bronze:[-4.5,-4.31,-.409,.317,true,1.17],
  rail:[2.57,-9.524,.587,.312],step:[-.95,-8.48,.03,.428],panel:[-.05,-15.3,-.011,.068],
  shoe:[1.15,-17.18,.559,.465,true,1.75],stool:[-2.58,-16.799,.014,.39,true,1.74],
  sill:[.12,-16.49,.529,.287,true,2.11],returning:[-.47,-16.264,-.437,.268,true,1.89],
  architrave:[-1.07,-16.07,.322,-.729],cornice:[-3.27,-13.51,.015,-.713,true,1.49], lintel:[5.71,-15.73,.293,-.538],
  diagonal:[-8.48,-14.34,.66,-.398],sunset:[-14.74,1.43,-1.678,-.729],
  canopy:[6.53,15.83,-3.086,-.587],returns:[12.18,-14.792,1.147,-.701],
  roof:[-.73,-13.99,.132,-.67],corner:[-10.92,-14.05,-.302,-.381],east:[11.51,5.31,1.595,-.213],
  square:[2.8,9.72,0,-.114,true,1.17],lampside:[1.1,9.11,1.102,.068],plinth:[1.41,9.06,1.07,.445],
  lamp:[.943,7.571,2.011,.061,true,1.17],wing:[5.35,3.44,1.51,.065,false],back:[1.215,10.38,-3.085,-.17],
  cheek:[11.19,-10.46,-1.455,.103],head:[3.41,-6.43,.329,-.055],wall:[6.3,-5.37,.115,.17],
  descent:[10.97,-12.347,-3.102,.427],slope:[2.93,-9.25,1.13,.378],
  side:[11.11,-8.37,.067,.23],lower:[-11.53,-12.54,-3.09,.481],
  path:[1.38,9.52,-.05,.535],pillar:[-13.89,.542,-1.56,-.327]
}:{
  canalend:[5.828,-21.58,-.442,-.082,true,1.17],aft:[-6.658,21.505,2.773,-.124,true,1.18],
  cross:[.071,18.911,-3.129,-.17,true,1.36],streetend:[-8.472,-19.951,.126,.014,true,1.09],
  horizon:[-6.045,-20.365,.012,-.263,true,1.63], farbank:[6.051,19.871,-3.107,-.244,true,1.26],
  foot:[-5.96,-2.57,.934,.009],approach:[-4.21,-4.626,1.57,-.176],eastbank:[6.45,-.34,-1.083,.09],
  riverbend:[6.092,-.527,-1.29,-.015],shade:[5.65,.41,-.192,-.115],opposite:[-6.02,4.21,2.196,-.055],
  root:[6.19,-1.02,-1.76,.863],fork:[6.23,-.59,-1.362,-.558],near:[5.643,-1.571,-2.921,-.004],water:[-6.65,-12.55,.763,-.181],
  parapet:[.371,-4.843,-.23,.503],chime:[-.118,-4.54,.743,.033,true,1.54],smaller:[-1.191,19.13,2.02,.486],
  street:[-6.6,.87,.955,.03,true,1.41],mooring:[-6.63,16.864,.882,.086],
  pier:[-6.86,12.9,.444,.22,false],path:[-6.74,11.58,-.1,.47],corner:[-6.69,10.78,-1.492,-.538],
  store:[-6.83,9.81,-1.34,-.15],arch:[-5.824,1.34,.699,-.052],walk:[-2.913,-4.56,1.533,.175],
  rail:[-.51,-4.1,2.624,.584],view:[-1.56,-4.25,2.956,.083],door:[-8.8,4.128,-1.37,-.059],
  tea:[-11.08,3.31,-1.431,.19],tower:[6.62,-8.53,-.82,-.056],story:[6.147,-14.702,1.57,.063]
}
try{
  const [width,height]=(process.env.SIZE||'1060x650').split('x').map(Number)
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<900,isMobile:width<900})
  page.setDefaultTimeout(85000)
  const errors=diagnostics(page)
  await page.goto(server.origin+'/rig.html')
  await page.waitForFunction(()=>window.booted)
  for(const key of process.env.POSES?.split(',')||Object.keys(poses)){
    await page.evaluate(args=>window.pose(args),poses[key])
    await page.screenshot({path:out+'/'+key+'.jpg',quality:94})
    console.log(scene,key)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
