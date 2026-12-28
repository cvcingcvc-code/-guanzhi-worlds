"""Conservative triangle rejection for camera-path murals, including planar reflections.

The viewer crops its 16:9 gate; it never widens it. Horizontal camera travel can
change both the eye and its direction. Expand the frusta to include both changes,
slerp between authored frames, and the overscan of the reflected eye.
"""
from math import atan, cos, pi, sin, tan

from mathutils import Quaternion
import numpy as np


class ViewBounds:
    def __init__(self,trail,reflection):
        self.trail=trail
        step=6
        planes=[]
        self.record=dict(frames=len(trail),step=step,reflected=reflection,overscan=.9,pan=.016,
                         maxSide=.28,tests=[],rejectedTriangles=0,rejectedVertices=0,
                         rejectedObjects=0,trimmedObjects=0,deformed=[])
        # Use the shortest rotation arc, matching Three. The sum of adjacent
        # angles bounds every interpolated rotation within this block.
        quat=[Quaternion((p[7],*p[4:7])).normalized() for p in trail]
        def angle(i):
            diff=quat[i].rotation_difference(quat[i+1]).angle
            return min(diff,abs(2*pi-diff))
        eyes=np.array([p[1:4] for p in trail])
        for first in range(0,len(trail)-1,step):
            last=min(first+step,len(trail)-1)
            mid=(first+last)//2
            eye=eyes[mid]
            keys=trail[first:last+1]
            pan=max(min(.28,.016*p[9]) for p in keys)
            reach=float(np.linalg.norm(eyes[first:last+1]-eye,axis=1).max())+pan+.001
            arc=max(sum(angle(i) for i in range(first,mid)),sum(angle(i) for i in range(mid,last)))
            extra=arc+atan(.016)+.002
            slope=max(tan(p[8]*.5) for p in keys)/.9
            h,v=atan(slope*16/9)+extra,atan(slope)+extra
            if max(h,v)>=pi/2:
                raise ValueError('Camera changes too quickly for path reduction')
            right,up,back=np.asarray(quat[mid].to_matrix()).T
            normal=np.array([-back*sin(h)+right*cos(h),-back*sin(h)-right*cos(h),
                             -back*sin(v)+up*cos(v),-back*sin(v)-up*cos(v)])
            # For a planar reflection, testing reflected objects against the
            # real camera is equivalent to testing the objects in the mirror eye.
            for flip in ([1,-1] if reflection else [1]):
                axes=normal.T*np.array([1.,flip,1.])[:,None]
                planes.append((np.minimum(axes,0.),np.maximum(axes,0.),reach-normal@eye))
            self.record['tests'].append(dict(start=keys[0][0],end=keys[-1][0],mid=trail[mid][0],
                translationM=reach,angularPad=extra,halfFov=[h,v]))
        self.planes=planes

    def visible(self,lo,hi,room):
        # AABB support against all four side planes. Keep a box unless at least
        # one entire separating half-space exists for every possible viewpoint.
        keep=np.zeros(len(lo),dtype=bool)
        for lower,upper,bias in self.planes:
            missing=np.flatnonzero(~keep)
            if not len(missing):
                break
            test=lo[missing]@lower+hi[missing]@upper+bias+room
            keep[missing]=np.all(test>=0.,axis=1)
        return keep

    def trim(self,part,room=0.):
        triangles=part['indices'].reshape(-1,3)
        points=part['vertices'][:,:3]
        chosen=np.zeros(len(triangles),dtype=bool)
        for i in range(0,len(triangles),32768):
            box=points[triangles[i:i+32768]]
            chosen[i:i+len(box)]=self.visible(box.min(axis=1),box.max(axis=1),room)
        if chosen.all():
            return True
        accepted=triangles[chosen].ravel()
        used=np.zeros(len(points),dtype=bool)
        used[accepted]=True
        self.record['rejectedTriangles']+=len(triangles)-int(chosen.sum())
        self.record['rejectedVertices']+=len(points)-int(used.sum())
        self.record['trimmedObjects']+=1
        if not len(accepted):
            if room:
                raise ValueError('Do not discard animated objects')
            self.record['rejectedObjects']+=1
            return False
        remap=np.cumsum(used,dtype='u4')-1
        part['vertices']=part['vertices'][used]
        part['indices']=remap[accepted]
        if room:
            part['refs']=part['refs'][used]
            part['waterBounds']=dict(name=part['name'],radiusM=room,maxBoundM=0.)
            self.record['deformed'].append(part['waterBounds'])
        return True
