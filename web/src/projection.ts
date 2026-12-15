import * as T from 'three'

/** A projector in the original camera space. Only surfaces visible to that lens receive its colours. */
export function projectBake(gpu:T.WebGLRenderer, scene:T.Scene, camera:T.PerspectiveCamera, texture:T.Texture, width:number) {
  const h=width*9/16
  const rt=new T.WebGLRenderTarget(width,h,{
    depthTexture:new T.DepthTexture(width,h,T.UnsignedIntType),
    minFilter:T.NearestFilter,magFilter:T.NearestFilter
  })
  const mat=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false})
  const previous=scene.overrideMaterial, target=gpu.getRenderTarget()
  try{
    scene.overrideMaterial=mat
    gpu.setRenderTarget(rt)
    gpu.render(scene,camera)
  } finally {
    gpu.setRenderTarget(target)
    scene.overrideMaterial=previous
    mat.dispose()
  }
  texture.colorSpace=T.SRGBColorSpace
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  return {
    uniforms:{
      uPlate:{value:texture}, uZ:{value:rt.depthTexture},
      uVP:{value:new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)},
      uNear:{value:camera.near},uFar:{value:camera.far}
    },
    dispose(){ rt.dispose(); texture.dispose() }
  }
}
