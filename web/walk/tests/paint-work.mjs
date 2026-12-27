// Experimental fragments for cost attribution only. Replace each texture
// expression independently; do not silently skip a renamed source term.
export const checks=['control','fibre','sunDepth','room','tracking','air','pigment','contact']
function call(source,token,expression){
  let text=source
  if(!text.includes(token))throw new Error('missing GLSL expression '+token)
  for(let start=text.indexOf(token);start>=0;start=text.indexOf(token)){
    let depth=0,end=start
    for(;end<text.length;end++){
      if(text[end]==='(')depth++
      if(text[end]===')'&&!--depth)break
    }
    if(end===text.length)throw new Error('unterminated '+token)
    text=text.slice(0,start)+expression+text.slice(end+1)
  }
  return text
}
function swap(source,from,to){
  if(!source.includes(from))throw new Error('unmatched '+from)
  return source.replaceAll(from,to)
}
export function fragment(source,kind){
  if(kind==='control')return source
  if(kind==='fibre')return call(source,'texture2D(grain,','vec4(.5)')
  if(kind==='sunDepth')return call(source,'texture(shade,','1.')
  if(kind==='room')return call(source,'texture2D(field,','vec4(0.)')
  if(kind==='tracking')return call(source,'texture2D(snowMask,','vec4(128./255.)')
  if(kind==='air')return swap(source,'air(dist)','0.')
  if(kind==='pigment'){
    // Keep the same near-leaf discard and visit all the same triangles.
    const match='float mat=floor(surface+.5);'
    return swap(swap(source,'if(mat==4.&&dist','if(floor(surface+.5)==4.&&dist'),match,'float mat=0.;')
  }
  if(kind==='contact'){
    let text=swap(source,'float actor=1.-','float actor=0.*')
    text=swap(text,'float self=(1.-','float self=0.*(1.-')
    text=swap(text,'float foot=1.-','float foot=1.-0.*')
    const begin=text.indexOf('float under=exp(')
    const end=text.indexOf('vec2 point=wp.xz-ferry.xy;')
    if(begin<0||end<=begin)throw new Error('unexpected contact block')
    return text.slice(0,begin)+'float contact=occlusion;\n'+text.slice(end)
  }
  throw new Error('unknown diagnostic '+kind)
}
