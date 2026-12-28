/** Test compressed GLBs in Three.js in Chromium, with analytical world points from Blender. */
import {local, launch, diagnostics} from '../tests/serve.mjs'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {readFile, writeFile} from 'node:fs/promises'
import {join, resolve} from 'node:path'

const root = resolve(process.argv[2])
const targets = Object.values(JSON.parse(await readFile(join(root, 'targets.json'))))
const js = await build({bundle:true, format:'esm', write:false, stdin:{resolveDir:resolve('web/dunhuang'),
  contents:"export * as T from 'three'; export {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';export {MeshoptDecoder} from 'meshoptimizer/decoder'"}})
const files = new Map([
  ['/index.html','<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><style>body{margin:0;width:960px;display:grid;grid-template-columns:1fr 1fr}img,canvas{display:block}</style><img src="./rule.png"><canvas></canvas><img src="./study.png"><canvas></canvas>'],
  ['/scene.js',js.outputFiles[0].contents]
])
const server = await local({directory:root, files})
const client = await launch()
try {
  const page = await client.newPage({viewport:{width:960,height:540}})
  const errors = diagnostics(page)
  await page.goto(server.origin+'/index.html')
  const proof = await page.evaluate(async points => {
    const {T, GLTFLoader, MeshoptDecoder} = await import('./scene.js')
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const records = []
    for (const [i, file] of ['rule', 'study'].entries()) {
      const {scene, cameras} = await loader.loadAsync('./'+file+'.glb')
      const camera = cameras[0]
      const canvas = document.querySelectorAll('canvas')[i]
      const renderer = new T.WebGLRenderer({canvas, antialias:true})
      renderer.setSize(480, 270)
      const world = new T.Scene()
      const sun = new T.DirectionalLight(0xfffbf4, scene.userData.sun.energy)
      sun.position.fromArray(scene.userData.sun.direction).multiplyScalar(10)
      sun.castShadow = true
      Object.assign(sun.shadow.camera, {left:-3, right:3, top:3, bottom:-3, near:2, far:20})
      sun.shadow.camera.updateProjectionMatrix()
      sun.shadow.mapSize.set(1024, 1024)
      sun.shadow.normalBias = .005
      sun.shadow.bias = -.0002
      sun.shadow.radius = 4
      scene.traverse(o=>{if (o.isMesh) o.castShadow = o.receiveShadow = true})
      renderer.shadowMap.enabled = true
      renderer.toneMapping = T.AgXToneMapping
      renderer.toneMappingExposure = 1.2
      world.add(scene, sun, new T.HemisphereLight(0xdce7f5, 0xffe5bf, 2.3))
      world.background = new T.Color(0xa7b3bd)
      renderer.render(world, camera)
      const projected = points.map(({blender:[x,y,z], pixel}) => {
        const q = new T.Vector3(x,z,-y).project(camera)
        const result = [(q.x+1)*240,(1-q.y)*135]
        return {blender:[x,y,z], pixel, three:result, error:Math.hypot(result[0]-pixel[0],result[1]-pixel[1])}
      })
      const materials = {}
      scene.traverse(obj => {
        if (!obj.isMesh) return
        const mat = obj.material
        const box = new T.Box3().setFromObject(obj)
        materials[mat.name] = {low:box.min.toArray(), high:box.max.toArray(), rgb:mat.color.toArray(),
          roughness:mat.roughness, metal:mat.metalness}
      })
      const layers = scene.children.filter(o=>Number.isInteger(o.userData.dh_layer)).map(o=>o.userData.dh_layer)
      records.push({file, layers, eye:camera.position.toArray(), fov:camera.fov, triangles:renderer.info.render.triangles,
                    ...(i===0 ? {projected, materials} : {})})
    }
    return records
  }, targets)
  assert.deepEqual(errors, [])
  const [rule, study] = proof
  assert.deepEqual(rule.layers, [0])
  assert.deepEqual(study.layers, [0, 1, 2, 3, 4])
  assert.ok(rule.projected.every(p=>p.error < .001))
  const close = (observed, expected) => assert.ok(expected.every((x,i)=>Math.abs(x-observed[i])<1e-5), JSON.stringify({observed,expected}))
  close(rule.eye, [3.2, 2.8, 4.7])
  for (const [name, axis, low, high, rgb, roughness, metal] of [
    ['丹砂', 0, 0, 1, [.45,.051,.022], .65, 0],
    ['石青', 2, -1, 0, [.045,.235,.244], .65, 0],
    ['铜', 1, .2, 1.2, [.76,.42,.12], .31, .58],
  ]) {
    const mat = rule.materials[name]
    close([mat.low[axis], mat.high[axis]], [low, high])
    close([...mat.rgb, mat.roughness, mat.metal], [...rgb, roughness, metal])
  }
  await page.screenshot({path:join(root, 'axes.png')})
  const result = {browser:client.version(), render:'Chromium WebGL2 / ANGLE SwiftShader', proof, requests:server.requests}
  await writeFile(join(root,'axes.json'), JSON.stringify(result, null, 2)+'\n', {flag:'wx'})
  console.log('Verified three one-metre axes, camera, PBR, 5 layers. Max pixel error:', Math.max(...rule.projected.map(p=>p.error)))
} finally {await client.close(); server.close()}
