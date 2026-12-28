"""Section, ink stroke and weighted mesh tools for the relief and live figure."""
from math import pi, sin, cos
from functools import lru_cache
import bpy
import numpy as np
from mathutils import Vector as V

X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))
TAU = pi * 2


def clamp(t):
    return max(0., min(1., t))


def ramp(t):
    t = clamp(t)
    return t * t * (3. - 2. * t)


def ts(n):
    return [i / n for i in range(n+1)]


def angles(n):
    return [TAU * i / n for i in range(n)]


@lru_cache(maxsize=None)
def color(hexcode):
    if isinstance(hexcode, tuple):
        return hexcode
    def convert(i):
        s = int(hexcode[i:i+2], 16) / 255.
        return ((s+.055)/1.055)**2.4 if s>.04045 else s/12.92
    return tuple(convert(i) for i in (0, 2, 4))


def blend(a, b, t):
    t = clamp(t)
    return tuple(x*(1-t) + y*t for x, y in zip(color(a), color(b)))


def spline(points, steps=5):
    """Cardinal, interpolating the original knots."""
    pts = list(points)
    out = []
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        u = (b-pts[max(i-1, 0)])*.5
        v = (pts[min(i+2, len(pts)-1)]-a)*.5
        for k in range(steps):
            t = k/steps
            out.append(a+(b-a)*ramp(t)+(u*(1.-t)-v*t)*(t*(1.-t)))
    return out+[pts[-1]]


def collection(sc, name):
    g = bpy.data.collections.new(name)
    sc.collection.children.link(g)
    return g


def attach(g, name, data=None):
    ob = bpy.data.objects.new(name, data)
    g.objects.link(ob)
    return ob


def aim(ob, pt):
    ob.rotation_euler = (V(pt)-ob.location).to_track_quat('-Z','Y').to_euler()


def surface(label, rough, metal=0., tissue=0., grain=0.):
    m = bpy.data.materials.new(label)
    m.use_nodes = True
    nt = m.node_tree
    bs = nt.nodes.get('Principled BSDF')
    n = nt.nodes.new('ShaderNodeVertexColor')
    n.layer_name = 'Dye'
    n.location = (-550, 180)
    bs.inputs['Roughness'].default_value = rough
    bs.inputs['Metallic'].default_value = metal
    bs.inputs['Sheen Weight'].default_value = tissue
    bs.inputs['Specular IOR Level'].default_value = .36
    nt.links.new(n.outputs['Color'], bs.inputs['Base Color'])
    if grain:
        noise = nt.nodes.new('ShaderNodeTexNoise')
        noise.location = (-620,-175)
        noise.inputs['Scale'].default_value = 190
        noise.inputs['Detail'].default_value = 2
        relief = nt.nodes.new('ShaderNodeBump')
        relief.location = (-310,-80)
        relief.inputs['Distance'].default_value = .0006
        relief.inputs['Strength'].default_value = grain
        nt.links.new(noise.outputs['Fac'],relief.inputs['Height'])
        nt.links.new(relief.outputs['Normal'],bs.inputs['Normal'])
    if tissue:
        mottled=nt.nodes.new('ShaderNodeTexNoise')
        mottled.location=(-965,480)
        mottled.inputs['Scale'].default_value=69.
        mottled.inputs['Detail'].default_value=3.4
        mottled.inputs['Roughness'].default_value=.69
        stain=nt.nodes.new('ShaderNodeValToRGB')
        stain.location=(-670,685)
        stain.color_ramp.elements[0].position=.251
        stain.color_ramp.elements[0].color=(.29,.16,.09,1.)
        stain.color_ramp.elements[1].position=.601
        stain.color_ramp.elements[1].color=(1.,.98,.89,1.)
        nt.links.new(mottled.outputs['Fac'],stain.inputs[0])
        rub=nt.nodes.new('ShaderNodeMixRGB')
        rub.location=(-350,233)
        rub.blend_type='MULTIPLY'
        rub.inputs[0].default_value=.61
        nt.links.new(n.outputs['Color'],rub.inputs[1])
        nt.links.new(stain.outputs[0],rub.inputs[2])
        nt.links.new(rub.outputs[0],bs.inputs['Base Color'])
    if metal:
        # Broken gold leaf. The bright metal is interrupted by a darker,
        # rougher bole where a minute amount of leaf has abraded.
        spot = nt.nodes.new('ShaderNodeTexNoise')
        spot.location = (-980,-310)
        spot.inputs['Scale'].default_value = 94 if metal>.5 else 55
        spot.inputs['Detail'].default_value = 2.6
        spot.inputs['Roughness'].default_value = .66
        chip = nt.nodes.new('ShaderNodeValToRGB')
        chip.location = (-710,-330)
        ramp = chip.color_ramp
        ramp.elements[0].position = .285
        ramp.elements[0].color = (.26,.135,.077,1.) if metal>.5 else (.21,.45,.33,1.)
        ramp.elements[1].position = .58
        ramp.elements[1].color = (1.,.97,.86,1.)
        nt.links.new(spot.outputs['Fac'],chip.inputs['Fac'])
        fleck = nt.nodes.new('ShaderNodeMixRGB')
        fleck.location = (-270,190)
        fleck.blend_type = 'MULTIPLY'
        fleck.inputs[0].default_value = .86
        nt.links.new(n.outputs['Color'],fleck.inputs[1])
        nt.links.new(chip.outputs[0],fleck.inputs[2])
        nt.links.new(fleck.outputs[0],bs.inputs['Base Color'])
        roughen = nt.nodes.new('ShaderNodeMapRange')
        roughen.location=(-310,-310)
        roughen.inputs['To Min'].default_value=rough+.35
        roughen.inputs['To Max'].default_value=rough-.19
        nt.links.new(spot.outputs['Fac'],roughen.inputs[0])
        nt.links.new(roughen.outputs[0],bs.inputs['Roughness'])
    return m


def paints():
    return {
        'body': surface('飞天 · 彩塑细泥', .61,grain=.19),
        'silk': surface('飞天 · 平纹绫', .59,tissue=.13,grain=.38),
        'gold': surface('飞天 · 泥金', .32,.69),
        'stone': surface('飞天 · 松石', .24,.13),
        'ink': surface('飞天 · 螺黛', .41),
        'paint': surface('飞天 · 石色', .81,grain=.35),
    }


class Clay:
    """One articulated assembly. Weight names use the live armature rest pose."""
    def __init__(self, bone=None, mat='body', space=None):
        self.points = []
        self.colors = []
        self.faces = []
        self.surfaces = []
        self.bone = bone
        self.weights = {}
        self.mat = mat
        self.space = space

    def vertex(self, v, tint, bone=None):
        i = len(self.points)
        self.points.append(tuple(v if self.space is None else self.space @ V(v)))
        self.colors.append((*color(tint), 1.))
        b = self.bone if bone is None else bone
        if b:
            pairs = [(b, 1.)] if isinstance(b, str) else b
            for name, w in pairs:
                if w > 1e-5:
                    self.weights.setdefault((name, round(w,5)), []).append(i)
        return i

    def face(self, vertices, mat=None):
        self.faces.append(vertices)
        self.surfaces.append(mat or self.mat)

    def sheet(self, rows, tint, mat=None, bones=None, loop=False, caps=False):
        previous = None
        for j, row in enumerate(rows):
            new = []
            b = bones[j] if bones is not None else None
            for i, p in enumerate(row):
                new.append(self.vertex(p, tint(j,i) if callable(tint) else tint, b))
            if previous is not None:
                for i in range(len(new) if loop else len(new)-1):
                    k = (i+1)%len(new)
                    self.face((previous[i],previous[k],new[k],new[i]), mat)
            elif caps:
                self.face(tuple(new[::-1]), mat)
            previous = new
        if caps:
            self.face(tuple(previous), mat)

    def oval(self, c, r, tint, mat=None, n=14, k=9, axes=None):
        a,b,h = (r,r,r) if isinstance(r,(float,int)) else r
        u,v,w = axes if axes else (X,Y,Z)
        c = V(c)
        prev = None
        for j in range(k+1):
            ang = pi*(j/k-.5)
            def put(t):
                p = c+(u*(a*cos(t))+v*(b*sin(t)))*cos(ang)+w*(h*sin(ang))
                return self.vertex(p, tint(j,t) if callable(tint) else tint)
            if j in (0,k):
                ring = [put(0)]*n
            else:
                ring = [put(t) for t in angles(n)]
            if j:
                for i in range(n):
                    q = (i+1)%n
                    self.face(tuple(dict.fromkeys((prev[i],prev[q],ring[q],ring[i]))),mat)
            prev = ring

    def pipe(self, pts, r, tint, mat=None, n=9, bones=None, axis=None, caps=True):
        pts = list(map(V,pts))
        rads = r if isinstance(r,list) else [r]*len(pts)
        out = []
        u = axis
        for j,(pt,rad) in enumerate(zip(pts,rads)):
            d = (pts[min(j+1,len(pts)-1)]-pts[max(0,j-1)]).normalized()
            if u is None or abs(u.dot(d))>.995:
                u = Z if abs(d.z)<.9 else Y
            u = (u-d*u.dot(d)).normalized()
            v = d.cross(u)
            a,b = rad if isinstance(rad,tuple) else (rad,rad)
            out.append([pt+u*(a*cos(t))+v*(b*sin(t)) for t in angles(n)])
        self.sheet(out,tint,mat,bones,True,caps)
        return out

    def stroke(self, pts, r, tint, mat=None, n=8, steps=5, **options):
        rad = spline(r,steps) if isinstance(r,list) else r
        return self.pipe(spline(list(map(V,pts)),steps),rad,tint,mat,n,**options)

    def ring(self, c, u, v, radius, tint, mat='gold', sections=42, n=8):
        pts = [V(c)+u*cos(t)+v*sin(t) for t in angles(sections)]
        self.pipe(pts+[pts[0]],radius,tint,mat,n,caps=False)

    def finish(self, group, name, materials, rig=None, root=None):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.points, [], self.faces)
        order = list(dict.fromkeys(self.surfaces))
        for tag in order:
            mesh.materials.append(materials[tag])
        mesh.polygons.foreach_set('material_index', np.array([order.index(tag) for tag in self.surfaces], dtype='i'))
        mesh.polygons.foreach_set('use_smooth', np.ones(len(self.faces),dtype='?'))
        dye = mesh.color_attributes.new(name='Dye',type='FLOAT_COLOR',domain='POINT')
        dye.data.foreach_set('color', np.asarray(self.colors, dtype='f').ravel())
        mesh.update()
        ob = attach(group,name,mesh)
        ob.parent = root
        if rig is not None:
            for (bone,weight), ids in self.weights.items():
                vg = ob.vertex_groups.get(bone) or ob.vertex_groups.new(name=bone)
                vg.add(ids,weight,'REPLACE')
            mod = ob.modifiers.new('随骨 · 双四元数','ARMATURE')
            mod.object = rig
            mod.use_deform_preserve_volume = True
        return ob


# The palette is authored in sRGB. Mesh point attributes hold the linear values.
SKIN, BLUSH, INK, LIP = 'efbc91', 'dd765e', '231621', 'a92625'
GOLD, HONEY, LIGHT = 'ebb452', 'b57932', 'f9dd97'
JADE, TEAL, BLUE, CELADON = '23a88f', '0c6765', '11435a', '84d4b1'
RUBY, RED, CORAL, CREAM = '91211b', 'ce3b20', 'f27e46', 'ffe2b5'
