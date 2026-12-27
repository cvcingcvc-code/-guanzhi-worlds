// Shared by the teaching models. One tinted batch per rigid assembly.
import {BufferAttribute,DoubleSide,Group,Mesh,MeshLambertMaterial} from 'three'
import {Kit} from './kit'

export function part(root:Group,build:(k:Kit)=>void){
  const matt=new MeshLambertMaterial({vertexColors:true,side:DoubleSide})
  const k=new Kit(matt)
  build(k);k.finish()
  for(const m of k.group.children){
    if(!(m instanceof Mesh))continue
    const g=m.geometry,ink=g.getAttribute('ink').array as Uint8Array
    // Palette numbers are display-space. Feed linear RGB into the lit surface.
    const color=new Float32Array(ink.length/4*3)
    for(let i=0,j=0;i<ink.length;i+=4){
      for(let n=0;n<3;n++){
        const v=ink[i+n]/255
        color[j++]=v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)
      }
    }
    g.setAttribute('color',new BufferAttribute(color,3))
    g.deleteAttribute('ink')
  }
  root.add(k.group)
  return {group:k.group,matt}
}
