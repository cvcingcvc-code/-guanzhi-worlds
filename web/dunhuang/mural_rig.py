"""Convert bone rotations into a compact set of exact rigid skinning transforms.

The original dancer uses Blender's preserve-volume modifier. A direct translation
to the usual weighted sum of glTF matrices can flatten an elbow. For each *used*
combination of weights we blend dual quaternions in armature space, then attach
those vertices rigidly to one glTF joint. The bind pose is the first sampled pose.
"""
from collections import defaultdict

from mathutils import Matrix, Quaternion, Vector
import numpy as np

from export import UP


def armature(ob):
    rigs = [m for m in ob.modifiers if m.type=='ARMATURE' and m.show_render
            and m.object and m.object.get('dh_motion')]
    if not rigs:
        return None
    if len(rigs)!=1 or not rigs[0].use_deform_preserve_volume:
        raise ValueError('Use one rigid preserve-volume rig on '+ob.name)
    return rigs[0].object


def dual(pose,rest):
    delta = pose.matrix @ rest.inverted()
    pos,q,scale = delta.decompose()
    if any(abs(s-1.)>2e-5 for s in scale):
        raise ValueError('A scaled joint needs full affine skinning')
    qr = q.normalized()
    qd = Quaternion((0.,*pos)) @ qr
    return np.array(qr),np.array(qd)*.5


def combine(weights,pairs):
    real = np.zeros(4)
    dual = np.zeros(4)
    first = pairs[weights[0][0]][0]
    for bone,w in weights:
        q,d = pairs[bone]
        weight = -w if np.dot(first,q)<0 else w
        real += weight*q
        dual += weight*d
    norm = np.linalg.norm(real)
    r = Quaternion(real/norm)
    t = Quaternion(dual/norm) @ r.conjugated()
    return Matrix.LocRotScale(Vector((2*t.x,2*t.y,2*t.z)),r,None)


class Skin:
    def __init__(self,rig):
        self.rig=rig
        self.bind={}
        self.transforms=defaultdict(list)
        self.weights={}
        self.parts=[]
        self.eye=np.eye(4,dtype='f8')

    def attach(self,ob,part,model):
        groups = {g.index:g.name for g in ob.vertex_groups if g.name in self.rig.data.bones}
        joints = np.empty(len(ob.data.vertices),dtype='u2')
        for vertex in ob.data.vertices:
            w = tuple(sorted((groups[g.group],float(g.weight)) for g in vertex.groups
                             if g.group in groups and g.weight>1e-7))
            if not w:
                raise ValueError('Unweighted vertex on '+ob.name)
            if len(self.weights)>=65535:
                raise ValueError('Reduce the number of distinct weight groups')
            joints[vertex.index] = self.weights.setdefault(w,len(self.weights))
        ids = joints[part['refs']]
        grouped = {int(k):np.flatnonzero(ids==k) for k in np.unique(ids)}
        indices = np.zeros((len(ids),4),dtype='<u2')
        indices[:,0] = ids
        values = np.zeros((len(ids),4),dtype='u1')
        values[:,0] = 255
        attrs = part['mesh']['primitives'][0]['attributes']
        attrs['JOINTS_0'] = model.attribute(indices,'JOINTS_0')
        weights = attrs['WEIGHTS_0'] = model.attribute(values,'WEIGHTS_0')
        model.doc['accessors'][weights]['normalized']=True
        self.parts.append(part)
        part.update(jointGroups=grouped,residual=0.,maxMove=0.,shape=bool(ob.data.shape_keys))
        part['basis']=self.eye

    def sample(self,deps):
        rig = self.rig.evaluated_get(deps)
        pairs = {p.name:dual(p,p.bone.matrix_local) for p in rig.pose.bones}
        matrices={}
        for weights,index in self.weights.items():
            world = np.asarray(UP @ rig.matrix_world @ combine(weights,pairs))
            if index not in self.bind:
                self.bind[index] = np.linalg.inv(world)
            pose = world @ self.bind[index]
            pos,rot,scale = Matrix(pose).decompose()
            if any(abs(v-1.)>2e-5 for v in scale):
                raise ValueError('Changing rig scale')
            matrix = np.asarray(Matrix.LocRotScale(pos,rot,None))
            self.transforms[index].append(matrix)
            matrices[index]=matrix
        for part in self.parts:
            obj = part['source'].evaluated_get(deps)
            if len(obj.data.vertices)!=part['verticesCount']:
                raise ValueError('Changing skin topology on '+obj.name)
            coords = np.empty((len(obj.data.vertices),3),dtype='<f4')
            obj.data.vertices.foreach_get('co',coords.ravel())
            m = np.asarray(UP @ obj.matrix_world)
            points = coords[part['refs']] @ m[:3,:3].T + m[:3,3]
            ref = part['vertices'][:,:3]
            part['maxMove'] = max(part['maxMove'],float(np.linalg.norm(points-ref,axis=1).max()))
            # Bring each point back through its own rigid transform. Remaining
            # variation comes from authored shape keys (eyes, hands, fabric).
            for group,where in part['jointGroups'].items():
                transform = matrices[group]
                points[where] = (points[where]-transform[:3,3]) @ transform[:3,:3]
            if part['shape']:
                part['points'].append(points.astype('<f4'))
                part['transform'].append(self.eye)
            else:
                err = float(np.linalg.norm(points-ref,axis=1).max())
                part['residual'] = max(part['residual'],err)

    def finish(self,animation,tolerance):
        model = animation.model
        skin = len(model.doc.setdefault('skins',[]))
        root = len(model.doc['nodes'])
        label = self.rig.name
        nodes=[]
        model.add_node(name=label,children=nodes)
        for i in range(len(self.weights)):
            index = len(model.doc['nodes'])
            nodes.append(index)
            model.doc['nodes'].append(dict(name='关节_'+str(skin)+'_'+str(i)))
            animation.trs(index,self.transforms[i])
        model.doc['skins'].append(dict(name=label,skeleton=root,joints=nodes))
        reports=[]
        for part in self.parts:
            model.doc['nodes'][part['node']]['skin']=skin
            err = part['residual']
            if err>tolerance:
                raise ValueError('Skin mismatch on %s at %.6f metres' % (part['name'],err))
            report = dict(name=part['name'],node=part['node'],vertices=len(part['refs']),keys=len(animation.frames),
                          method='skin',joints=len(part['jointGroups']),maxSampleErrorM=err)
            if part['shape']:
                shape=animation.add(part,tolerance)
                if shape['method']!='static':
                    report.update(shape)
                    report['method']='skin+'+shape['method']
            report['peakM']=part['maxMove']
            reports.append(report)
        return reports,dict(rig=label,bones=len(self.rig.pose.bones),joints=len(nodes),meshes=len(self.parts))
