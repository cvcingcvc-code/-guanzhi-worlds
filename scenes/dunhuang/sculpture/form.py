"""Section-built clay, drawn edges and the polychrome palette of the seven figures."""
from math import pi, sin, cos
import bpy
from mathutils import Euler
import numpy as np
from scipy.interpolate import PchipInterpolator

from scenes.snow.meshkit import Mesh, V, X, Y, Z, TAU
from scenes.dunhuang import stage


COLOUR = {
    '粉壁': (.757,.569,.389), '粉颊': (.624,.324,.218), '胭脂': (.292,.076,.039),
    '朱唇': (.446,.031,.012), '唇影': (.151,.012,.008),
    '青墨': (.013,.018,.028), '绀青': (.023,.06,.123), '靛': (.011,.028,.064),
    '瞳': (.022,.012,.008), '眼': (.621,.501,.338),
    '深衣': (.172,.024,.017), '朱砂': (.548,.061,.024), '赭': (.388,.118,.042),
    '藤黄': (.677,.354,.095), '土黄': (.512,.245,.089), '堆金': (.731,.386,.089),
    '石青': (.023,.147,.263), '石绿': (.029,.219,.166), '孔雀': (.017,.09,.072),
    '石灰': (.619,.528,.356), '粉绿': (.253,.373,.242), '绿土': (.118,.17,.097),
    '褐': (.134,.058,.022), '露泥': (.324,.196,.114), '绛': (.294,.03,.019),
}


def colour(name, rgb):
    metal = name=='堆金'
    detail = name in {'瞳','青墨','朱唇','眼','唇影','堆金'}
    flesh = name in {'粉壁','粉颊','胭脂'}
    mat = stage.paint('彩塑 · '+name, rgb, .435 if metal else .806, .482 if metal else 0.)
    if detail:
        return mat
    graph = mat.node_tree
    shader = graph.nodes['Principled BSDF']
    shader.inputs['Specular IOR Level'].default_value = .292
    def node(kind,x,y):
        n = graph.nodes.new('ShaderNode'+kind)
        n.location=x,y
        return n
    wire = graph.links.new
    point = node('NewGeometry',-1330,0).outputs['Position']
    patches = node('TexNoise',-1070,318)
    patches.inputs['Scale'].default_value = 7.6
    patches.inputs['Detail'].default_value = 5.62
    patches.inputs['Roughness'].default_value = .724
    patches.inputs['Distortion'].default_value = .158
    wire(point,patches.inputs[0])
    grains = node('TexNoise',-1070,-62)
    grains.inputs['Scale'].default_value = 112.
    grains.inputs['Detail'].default_value = 2.
    wire(point,grains.inputs[0])
    fine = node('MixRGB',-823,349)
    fine.inputs[0].default_value = .169
    wire(patches.outputs[0],fine.inputs[1])
    wire(grains.outputs[0],fine.inputs[2])
    tone = node('ValToRGB',-599,351)
    wire(fine.outputs[0],tone.inputs[0])
    ramp = tone.color_ramp
    ramp.elements.remove(ramp.elements[1])
    lo,hi = ((.278,.712) if flesh else (.368,.631))
    for i,(pos,colour) in enumerate([(0.,(.137,.071,.037)),(lo-.018,(.264,.128,.062)),
            (lo+.004,tuple(a*.65 for a in rgb)),(.474,rgb),
            (hi-.012,tuple(a*1.19 for a in rgb)),(hi,(.514,.326,.17)),(.88,(.663,.501,.34))]):
        e = ramp.elements.new(pos) if i else ramp.elements[0]
        e.position = pos
        e.color = (*colour,1.)
    wire(tone.outputs[0],shader.inputs['Base Color'])
    bump = node('Bump',-414,-24)
    bump.inputs['Strength'].default_value = .285 if not flesh else .19
    bump.inputs['Distance'].default_value = .0029
    wire(grains.outputs[0],bump.inputs['Height'])
    wire(bump.outputs[0],shader.inputs['Normal'])
    return mat


class Workshop:
    """Only append objects under a dedicated collection in the given scene."""
    def __init__(self,scene,preview):
        self.group = bpy.data.collections.new('西壁 · 七身彩塑')
        scene.collection.children.link(self.group)
        self.preview = preview
        self.materials = {}

    def __getitem__(self,key):
        if key not in self.materials:
            self.materials[key] = colour(key,COLOUR[key])
        return self.materials[key]


class Figure:
    def __init__(self,shop,label,origin,angle=0.,lod=1,factor=1.):
        self.shop = shop
        self.label = label
        self.level = lod
        self.factor = factor
        self.origin = V(origin)
        self.turn = Euler((0.,0.,angle)).to_matrix()
        self.g = bpy.data.collections.new(label)
        shop.group.children.link(self.g)
        self.items = []

    def place(self,k,title,at=(0.,0.,0.),turn=(0.,0.,0.),scale=1.):
        matrix = self.turn @ Euler(turn,'XYZ').to_matrix()
        offset = self.origin + self.turn @ (V(at)*self.factor)
        ob = k.finish(self.label+' · '+title,self.g,center=False)
        if ob is None:
            return
        ob.location = offset
        ob.rotation_euler = matrix.to_euler()
        ob.scale = (scale*self.factor,)*3
        ob['dh_sculpture'] = self.label
        ob['dh_section'] = title
        self.items.append(ob)
        return ob


def sample(count):
    return [i/count for i in range(count+1)]


def angles(n):
    return [TAU*i/n for i in range(n)]


def wrap(k,rows,mat,*,smooth=True):
    start = len(k.v)
    n = len(rows[0])
    k.strip(rows, mat, closed=True, smooth=smooth)
    k.face(tuple(reversed(range(start,start+n))),mat)
    k.face(tuple(range(len(k.v)-n,len(k.v))),mat)


def solid(k,profiles,mat,n=32,shape=None):
    """Rows are z, x radius, y radius, x centre and y centre, bottom to top."""
    rows = []
    for i,(z,w,d,x,y) in enumerate(profiles):
        row = []
        for a in angles(n):
            p = V((x+w*sin(a),y-d*cos(a),z))
            row.append(p if shape is None else shape(p,i,a))
        rows.append(row)
    wrap(k,rows,mat)


def sections(points, count):
    data = np.asarray(points)
    zs = np.linspace(data[0,0],data[-1,0],count)
    f = PchipInterpolator(data[:,0],data[:,1:])
    return np.column_stack((zs,f(zs)))


def bead(k,p,w,d,h,mat,n=12):
    p = V(p)
    solid(k,[(p.z+h*sin(a),w*cos(a),d*cos(a),p.x,p.y)
             for a in np.linspace(-1.565,1.565,max(5,n//2+1))], mat, n)


def ribbon(k, points, width, mat, side=Z):
    """Painted stroke with pressure-varying width, sampled on a local surface."""
    pts = [V(p) for p in points]
    pairs = []
    for i,p in enumerate(pts):
        w = width[i] if isinstance(width,(list,tuple)) else width
        off = side*w
        pairs.append([p-off,p+off])
    k.strip(pairs,mat,smooth=True)
