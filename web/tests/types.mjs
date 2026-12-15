/** Resolve the distributed API without access to the project, Three.js or @types/three. */
import ts from 'typescript'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {base} from './serve.mjs'
import assert from 'node:assert/strict'

const dir='/app-without-deps'
const files=new Map()
for(const f of ['index.d.ts','scenes.d.ts'])files.set(dir+'/'+f,readFileSync(join(base,f),'utf8'))
files.set(dir+'/consumer.mts',`
import { initialize, scenes, shots, type Options, type Viewer, type Pose, type ShotId } from './index.js'
const target=document.getElementById('window')!
const settings: Options={shot:'arch',engine:'auto',quality:'light',paused:true}
const ui: Viewer=initialize(target,settings)
const isReady:boolean=await ui.ready
const id:ShotId=scenes.snow.shots[1]
if(isReady){
  await ui.setShot(id)
  const frame: Pose={x:.42,y:.1,z:.19}
  ui.setPose(frame)
  ui.setWeather(.55)
  ui.setAuto(false)
  ui.seek(1.5)
  ui.resume()
  ui.pause()
  await ui.setScene(shots.stern.scene)
  await ui.setQuality('standard')
  console.log(ui.getState().phase,ui.getState().bytes)
  ui.reset()
}
// @ts-expect-error Settings are enumerated.
ui.setQuality('best')
// @ts-expect-error Coordinates must be complete.
ui.setPose({x:1,y:2})
// @ts-expect-error A project identifier is not a public shot.
ui.setShot('J56')
ui.destroy()
`)
const checks=[]
for(const node of [false,true]){
  const options={target:ts.ScriptTarget.ES2022,module:node?ts.ModuleKind.NodeNext:ts.ModuleKind.ESNext,
    moduleResolution:node?ts.ModuleResolutionKind.NodeNext:ts.ModuleResolutionKind.Bundler,
    strict:true,types:[],noEmit:true,skipLibCheck:false,lib:['lib.es2022.d.ts','lib.dom.d.ts']}
  const original=ts.createCompilerHost(options)
  const virtual=f=>files.has(f)
  const host={...original,
    directoryExists:d=>d===dir||(!d.startsWith(dir)&&original.directoryExists(d)),
    fileExists:f=>virtual(f)||(!f.startsWith(dir)&&original.fileExists(f)),
    readFile:f=>virtual(f)?files.get(f):original.readFile(f),
    getSourceFile:(f,t,...rest)=>virtual(f)?ts.createSourceFile(f,files.get(f),t,true):original.getSourceFile(f,t,...rest)
  }
  const program=ts.createProgram([dir+'/consumer.mts'],options,host)
  const messages=ts.getPreEmitDiagnostics(program)
  if(messages.length)throw Error(ts.formatDiagnosticsWithColorAndContext(messages,host))
  assert.ok(program.getSourceFiles().every(f=>virtual(f.fileName)||f.fileName.includes('/typescript/lib/lib.')))
  checks.push(ts.ModuleResolutionKind[options.moduleResolution])
}
console.log('OK',ts.version,checks.join(', '))
