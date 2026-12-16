// Copy next to the temporary node_modules directory, then pass both GLB paths.
import { readFile } from 'node:fs/promises'
import { Box3, REVISION, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

if (process.argv.length !== 4) throw new Error("Expected two GLB paths")
for (const path of process.argv.slice(2)) {
  const bytes = await readFile(path)
  const {scene} = await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer, '')
  const size = new Box3().setFromObject(scene, true).getSize(new Vector3())
  let meshes = 0, triangles = 0
  scene.traverse(obj => {
    if (!obj.isMesh) return
    meshes++
    triangles += (obj.geometry.index ?? obj.geometry.attributes.position).count / 3
  })
  if (size.distanceTo(new Vector3(1.44, 2.16, .12)) > 1e-5 || meshes !== 4 || triangles !== 204)
    throw new Error('Unexpected size, mesh count or triangle count: ' + path)
  console.log(JSON.stringify({path, revision: REVISION, meshes, triangles, size: size.toArray()}))
}
