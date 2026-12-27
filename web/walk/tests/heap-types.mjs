// Fresh test profiles only. Never persist heap snapshots, user strings,
// object IDs, external file names or code, just global size/count buckets.
export async function heapTypes(cdp){
  const chunks=[]
  const collect=({chunk})=>chunks.push(chunk)
  cdp.on('HeapProfiler.addHeapSnapshotChunk',collect)
  try{await cdp.send('HeapProfiler.takeHeapSnapshot',{reportProgress:false})}
  finally{cdp.off('HeapProfiler.addHeapSnapshotChunk',collect)}
  const {snapshot,nodes,strings}=JSON.parse(chunks.join(''))
  chunks.length=0
  const {node_fields:f,node_types:types}=snapshot.meta
  const type=f.indexOf('type'),name=f.indexOf('name'),size=f.indexOf('self_size'),detach=f.indexOf('detachedness')
  const tags=new Set(['Array','ArrayBuffer','Number','Map','Set','Object','WeakMap','WeakSet','Promise','AbortController','AbortSignal',
    'Float32Array','Uint32Array','Uint16Array','Uint8Array','ArrayBufferView','HTMLCanvasElement','Text','Function',
    'EventTarget','WeakRef','URL','WebGL2RenderingContext','WebGLTexture','WebGLBuffer','WebGLProgram','WebGLUniformLocation',
    'WebGLVertexArrayObject','WebGLShader','DOMRect','PerformanceResourceTiming','HTMLButtonElement','WebGLFramebuffer',
    'system / Context','system / Map','system / FeedbackVector','system / WeakArrayList','system / DescriptorArray',
    '(object properties)','(object elements)','(code deopt data)','(constant pool)','(source position table)'])
  const buckets=Object.create(null)
  function add(tag,bytes){
    const group=buckets[tag]??={n:0,bytes:0}
    group.n++;group.bytes+=bytes
  }
  for(let i=0;i<nodes.length;i+=f.length){
    const raw=strings[nodes[i+name]]
    const kind=types[type][nodes[i+type]]
    add(kind,nodes[i+size])
    if(tags.has(raw))add(kind+' / '+raw,nodes[i+size])
    if(detach>=0&&nodes[i+detach]===2)add('all detached',nodes[i+size])
  }
  return buckets
}
