"""Fuse hand, foot and adjoining limb before assigning continuous bend weights."""
import bpy
import numpy as np
from scipy.spatial import cKDTree

from .form import color, SKIN, TEAL


def profile(x):
    t=np.clip(x,0,1)
    return t*t*(3.-2.*t)


def sculpt(clay,g,name,materials,rig,root,joints,names,voxel=.0014):
    """Voxel union prevents seams between the individual tapered finger lofts.

    A modest surface relaxation removes the webbing step at each knuckle.
    The articulated load is shared across a band around each joint rather
    than being inherited from the nearest point of the implicit surface.
    """
    ob=clay.finish(g,name,materials,root=root)
    mesh=ob.data
    mesh.remesh_voxel_size=voxel
    mesh.remesh_voxel_adaptivity=.089
    mesh.use_remesh_preserve_attributes=False
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    bpy.ops.object.voxel_remesh()
    ob.select_set(False)
    mesh=ob.data
    count=len(mesh.vertices)
    coord=np.empty((count,3),dtype='f')
    mesh.vertices.foreach_get('co',coord.ravel())
    mesh.polygons.foreach_set('use_smooth', np.ones(len(mesh.polygons),dtype='?'))
    # Apply restrained relaxation with a counterstep for volume.
    edges=np.empty((len(mesh.edges),2),dtype='i')
    mesh.edges.foreach_get('vertices',edges.ravel())
    i,j=edges.ravel(),edges[:,::-1].ravel()
    weights=np.bincount(i,minlength=count).clip(1)
    for amount in (.40,.39,-.31,.23,.44,.47,-.46):
        goal=np.column_stack([np.bincount(i,weights=coord[j,k],minlength=count)/weights for k in range(3)])
        coord+=amount*(goal-coord)
    mesh.vertices.foreach_set('co',coord.ravel())
    mesh.update()

    # Parametrise a centre line by travelled distance, then map every vertex
    # back to the closest sample. The elbow and wrist each have a separate blend radius.
    chain=np.array(joints)
    lengths=np.r_[0,np.cumsum(np.linalg.norm(np.diff(chain,axis=0),axis=1))]
    path=np.linspace(0,lengths[-1],768)
    line=np.column_stack([np.interp(path,lengths,k) for k in chain.T])
    arclen=path[cKDTree(line).query(coord)[1]]
    arm=names[0].startswith('Upper.')
    first=profile(.5+(arclen-lengths[1])/(.109 if arm else .134))
    last=profile(.5+(arclen-lengths[2])/(.072 if arm else .065))
    for blend in (first,last):
        for _ in range(5):
            blend[:]=.4*blend+.6*np.bincount(i,weights=blend[j],minlength=count)/weights
    for bone,values in zip(names,(1.-first,first-last,last)):
        group=ob.vertex_groups.new(name=bone)
        quant=np.rint(values*100).astype(int)
        for q in np.unique(quant):
            if q>0:
                group.add(np.flatnonzero(quant==q).tolist(),q*.01,'REPLACE')
    mod=ob.modifiers.new('随骨 · 双四元数','ARMATURE')
    mod.object=rig
    mod.use_deform_preserve_volume=True
    tone=np.clip(np.exp(-((arclen-lengths[1])/.033)**2)*.32+
                 np.exp(-((arclen-lengths[2])/.022)**2)*.17+
                 profile((arclen-lengths[2]-.055)/.097)*.36,0,1)
    rgb=np.array(color(SKIN))+(np.array(color('d57960'))-np.array(color(SKIN)))*tone[:,None]
    if not arm:
        pant=profile((arclen-lengths[1]-.093)/.009)
        rgb=np.array(color(TEAL))*(1.-pant[:,None])+rgb*pant[:,None]
    dye=mesh.color_attributes.new(name='Dye',type='FLOAT_COLOR',domain='POINT')
    dye.data.foreach_set('color',np.column_stack([rgb,np.ones(count)]).astype('f').ravel())
    mesh.update()
    return ob
