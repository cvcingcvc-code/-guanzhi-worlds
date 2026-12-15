/** Site and SDK must read the same camera list and layer selection as the viewer. */
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const input=fileURLToPath(new URL('../src/scenes.ts',import.meta.url))
const {outputFiles}=await build({entryPoints:[input],format:'esm',write:false,bundle:true})
const source=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
export const shots=source.shots
const ordered=Object.values(source.scenes).flatMap(scene=>scene.shots)
assert.deepEqual([...ordered].sort(),Object.keys(shots).sort())
for(const key of ordered)assert.ok(source.scenes[shots[key].scene].shots.includes(key))
export function confirmLayer(shot,key,layer){
  // Image digest alone cannot catch e.g. using the obscured depth map on a clear projection.
  assert.equal(layer.scale,['back','detail','sky'].includes(key)?shot.scale:1,shot.source+' focal ratio')
  // The axis retains its original silhouettes in the main depth pass. The wider
  // auxiliary bake omits the static flock to expose the rooftops behind it.
  const expected=key==='sky'?['*']:key==='back'?shot.hidden:key==='detail'?shot.hidden.filter(m=>!shot.detail.includes(m)):[]
  assert.deepEqual([...layer.omitted].sort(),[...expected].sort(),shot.source+' '+key+' visibility')
}
