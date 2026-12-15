import * as T from 'three'

export type Fill = { texture:T.Texture, scale:number, omitted:string[], detail?:{names:string[];texture:T.Texture} }
type Maps = {texture:T.Texture,rt:T.WebGLRenderTarget}

/** Render the actual reduced GLB from an offline lens so the two depth tests agree. */
function layer(gpu:T.WebGLRenderer, scene:T.Scene, lens:T.PerspectiveCamera, texture:T.Texture, width:number, omitted:string[]):Maps {
  const h=width*9/16
  const rt=new T.WebGLRenderTarget(width,h,{
    depthTexture:new T.DepthTexture(width,h,T.UnsignedIntType),
    minFilter:T.NearestFilter,magFilter:T.NearestFilter
  })
  const mat=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false})
  const previous=scene.overrideMaterial, target=gpu.getRenderTarget()
  const hide:T.Object3D[]=[]
  try{
    scene.traverseVisible(o=>{if(o instanceof T.Mesh && omitted.includes(o.name))hide.push(o)})
    hide.forEach(m=>m.visible=false)
    scene.overrideMaterial=mat
    gpu.setRenderTarget(rt)
    gpu.render(scene,lens)
  } catch(error) {
    rt.dispose()
    throw error
  } finally {
    hide.forEach(m=>m.visible=true)
    gpu.setRenderTarget(target)
    scene.overrideMaterial=previous
    mat.dispose()
  }
  texture.colorSpace=T.SRGBColorSpace
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  return {texture,rt}
}

export function projectBake(gpu:T.WebGLRenderer, scene:T.Scene, camera:T.PerspectiveCamera,
                            texture:T.Texture, width:number, fill?:Fill) {
  const maps:Maps[]=[]
  let active=true
  function dispose(){
    if(!active)return
    active=false
    for(const {rt} of maps)rt.dispose()
    maps.length=0
    texture.dispose()
    fill?.texture.dispose()
    fill?.detail?.texture.dispose()
  }
  try{
    const ref=camera.clone()
    ref.updateMatrixWorld(true)
    const first=layer(gpu,scene,ref,texture,width,[])
    maps.push(first)
    const lens=ref.clone()
    const scale=fill?.scale??1
    lens.zoom*=scale
    lens.updateProjectionMatrix()
    const back=fill?layer(gpu,scene,lens,fill.texture,Math.max(512,Math.floor(width*.67/16)*16),fill.omitted):first
    if(fill)maps.push(back)
    let detail:{names:string[];maps:Maps}|undefined
    if(fill?.detail){
      const {names,texture}=fill.detail
      if(!names.length||new Set(names).size!==names.length||
         names.some(g=>!fill.omitted.includes(g)||!scene.getObjectByName(g)))throw new Error('Missing detail mesh')
      const restored=layer(gpu,scene,lens,texture,back.rt.width,fill.omitted.filter(g=>!names.includes(g)))
      maps.push(restored)
      detail={names,maps:restored}
    }
    return {
      fill:fill?.omitted,detail,
      uniforms:{
        uPlate:{value:texture}, uZ:{value:first.rt.depthTexture},
        uBack:{value:back.texture},uBackZ:{value:back.rt.depthTexture},uBackScale:{value:scale},
        uVP:{value:new T.Matrix4().multiplyMatrices(ref.projectionMatrix,ref.matrixWorldInverse)},
        uNear:{value:ref.near},uFar:{value:ref.far}
      },
      dispose
    }
  } catch(error) {
    dispose()
    throw error
  }
}
