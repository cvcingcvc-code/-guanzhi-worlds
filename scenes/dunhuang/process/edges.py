"""Ink selected edges of evaluated, unmodified meshes. No triangle diagonals."""
from collections import defaultdict
from hashlib import sha256

import bpy
import numpy as np


# The authored sheets have one ring per row. Steps below select whole original
# edge rows and columns. The facial rings stop where the ear geometry starts.
SHEETS = {
    '画壁 · 设色': (205, 138, 5, 5),
    '持莲 · 脸': (168, 159, 12, 8),
    '持莲 · 双环髻': (108, 33, 4, 6),
    '持莲 · 十四褶长裙': (112, 74, 2, 2),
    '持莲 · 斜襟': (72, 61, 3, 3),
    '持莲 · 颈': (42, 37, 4, 3),
    '持莲 · 短袖 R': (60, 23, 3, 3),
    '持莲 · 短袖 L': (60, 23, 3, 3),
    **{'披帛 · '+name:(15, 148, 3, 3) for name in ('碧烟','檀金','绯霞')}
}


def read(items, field, width, dtype=np.int32):
    a = np.empty((len(items),width),dtype)
    items.foreach_get(field,a.ravel())
    return a


def selection(mesh, xyz, edges, pitch, sheet):
    """Across fused skin, retain edges between neighbouring groups of faces."""
    loops = mesh.loops
    count = read(mesh.polygons,'loop_total',1).ravel()
    starts = read(mesh.polygons,'loop_start',1).ravel()
    ids = read(loops,'vertex_index',1).ravel()
    eid = read(loops,'edge_index',1).ravel()
    centre = np.add.reduceat(xyz[ids],starts,axis=0)/count[:,None]
    cells = np.floor(centre/pitch).astype(np.int32)
    # Keep face boundaries, never draw a new cross-section on the surface.
    marks = np.bincount(eid,minlength=len(edges))==1
    for column in cells.T:
        side = np.repeat(column,count)
        low = np.full(len(edges),2**31-1,np.int32)
        high = np.full(len(edges),-2**31,np.int32)
        np.minimum.at(low,eid,side)
        np.maximum.at(high,eid,side)
        marks |= low<high
    if sheet:
        cols,rows,rs,cs = sheet
        inside = edges.max(axis=1)<cols*rows
        y,x = np.divmod(edges[inside],cols)
        same_row = (y[:,0]==y[:,1]) & ((y[:,0]%rs==0) | (y[:,0]==rows-1))
        same_col = (x[:,0]==x[:,1]) & ((x[:,0]%cs==0) | (x[:,0]==cols-1))
        marks[inside] = same_row | same_col
    return marks


def bevel(group, strokes, rgb, radius, name):
    """A four-sided pen along each retained edge, centred on both endpoints."""
    points = np.concatenate(strokes)
    start,end = points[:,0],points[:,1]
    line = end-start
    mid = (start+end)*.5
    side = np.cross(line,mid)
    rear = np.cross(line,side)
    def normal(q):
        return q/np.linalg.norm(q,axis=1,keepdims=True).clip(min=1e-10)
    size = np.abs(mid[:,2:3])*radius
    u,v = size*normal(side),size*normal(rear)
    border = np.stack((u,v,-u,-v),axis=1)
    vertices = (points[:,:,None,:]+border[:,None,:,:]).reshape(-1,3)
    quad = np.array([[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],np.int32)
    faces = (quad[None,:,:]+8*np.arange(len(points),dtype=np.int32)[:,None,None]).reshape(-1,4)
    mesh = bpy.data.meshes.new(name)
    mesh.vertices.add(len(vertices))
    mesh.vertices.foreach_set('co',vertices.astype('f').ravel())
    mesh.loops.add(faces.size)
    mesh.loops.foreach_set('vertex_index',faces.ravel())
    mesh.polygons.add(len(faces))
    mesh.polygons.foreach_set('loop_start',np.arange(len(faces),dtype=np.int32)*4)
    mesh.update()
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.cycles.emission_sampling = 'NONE'
    nt = mat.node_tree
    pen = nt.nodes.new('ShaderNodeEmission')
    pen.inputs['Color'].default_value = (*rgb,1.)
    nt.links.new(pen.outputs[0],nt.get_output_node('CYCLES').inputs['Surface'])
    mesh.materials.append(mat)
    ob = bpy.data.objects.new(name,mesh)
    group.objects.link(ob)
    return ob


def outline(sc):
    graph = bpy.context.evaluated_depsgraph_get()
    eye = sc.camera.matrix_world.copy()
    inv = eye.inverted()
    # Radius follows depth. The geometric centre always coincides with the mesh edge.
    width = sc.render.resolution_x
    step = sc.camera.data.sensor_width/sc.camera.data.lens/width
    radius = step*.572*max(1.,width/640.)**.33
    styles = {'地仗':((.012,.031,.044),.61),'经纬':((.782,.497,.176),.83),
              '轮廓':((.212,.63,.566),.82)}
    lines = defaultdict(list)
    report = {}
    for obj in sc.objects:
        if obj.type!='MESH' or obj.hide_render or not obj.visible_camera:
            continue
        ev = obj.evaluated_get(graph)
        mesh = ev.data
        if not len(mesh.polygons):
            continue
        v = read(mesh.vertices,'co',3,np.float32)
        world = np.asarray(ev.matrix_world)
        xyz = v@world[:3,:3].T+world[:3,3]
        camera = np.asarray(inv)
        local = xyz@camera[:3,:3].T+camera[:3,3]
        edges = read(mesh.edges,'vertices',2)
        pitch = max(1e-5,np.abs(np.median(local[:,2]))*step*max(width,640.)*.011)
        keep = selection(mesh,xyz,edges,pitch,SHEETS.get(obj.name))
        chosen = edges[keep]
        if len(chosen):
            kind = '地仗' if obj.name=='画壁 · 设色' else (
                '经纬' if obj.name.startswith('披帛 · ') or '长裙' in obj.name else '轮廓')
            lines[kind].append(local[chosen])
        report[obj.name] = dict(source=len(edges),selected=len(chosen),
                                edge_sha256=sha256(chosen.tobytes()).hexdigest(),pitch_m=pitch)
    added = set()
    for kind,strokes in lines.items():
        rgb,weight = styles[kind]
        ob = bevel(sc.collection,strokes,rgb,radius*weight,'勾边 · '+kind)
        ob.matrix_world = eye
        added.add(ob)
    return added,report
