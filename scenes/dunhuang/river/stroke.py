"""Mineral colours, uneven contour strokes and bands pressed into hand-shaped ridges."""
from math import pi, sin
import bpy
from scenes.snow.meshkit import Mesh, V, X, Y, Z, TAU


def rgb(hexcode):
    def linear(c):
        c = c/255.
        return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
    return tuple(linear(int(hexcode[j:j+2],16)) for j in (0,2,4))


def blend(a,b,u):
    return tuple(x+(y-x)*u for x,y in zip(a,b))


class Ink:
    """Flat emission leaves the pattern on the mesh visible at every angle."""
    def __init__(self,sc):
        self.group=bpy.data.collections.new('画中山河')
        sc.collection.children.link(self.group)
        self.materials={}

    def __call__(self,code,haze=0.):
        key=(code,haze)
        if key not in self.materials:
            value=blend(rgb(code),rgb('d7d5b0'),haze**1.57)
            m=bpy.data.materials.new('水墨 · '+code+' · '+str(haze))
            m.diffuse_color=(*value,1.)
            m['dh_color']=value
            m.use_nodes=True
            m.cycles.emission_sampling='NONE'
            g=m.node_tree
            g.nodes.clear()
            e=g.nodes.new('ShaderNodeEmission')
            e.inputs[0].default_value=m.diffuse_color
            # A slight wash within each large colour patch. Still no dependence on lamps.
            noise=g.nodes.new('ShaderNodeTexNoise')
            noise.location=(-512,0)
            noise.inputs['Scale'].default_value=2.56
            noise.inputs['Detail'].default_value=3.4
            noise.inputs['Roughness'].default_value=.683
            origin=g.nodes.new('ShaderNodeTexCoord')
            origin.location=(-764,0)
            variation=g.nodes.new('ShaderNodeMapRange')
            variation.location=(-231,0)
            variation.inputs['To Min'].default_value=.627
            variation.inputs['To Max'].default_value=1.327
            g.links.new(origin.outputs['Object'],noise.inputs[0])
            g.links.new(noise.outputs[0],variation.inputs[0])
            g.links.new(variation.outputs[0],e.inputs[1])
            target=g.nodes.new('ShaderNodeOutputMaterial')
            target.location=(240.,0.)
            g.links.new(e.outputs[0],target.inputs['Surface'])
            self.materials[key]=m
        return self.materials[key]

    def put(self,k,title,moving=False):
        ob=k.finish(title,self.group,center=False)
        if ob and moving:
            ob['dh_motion']=1
        return ob


def steps(n):
    return [i/n for i in range(n+1)]


def bands(k,rows,colours):
    """Joined strips. A single seam separates two neighbouring fields of pigment."""
    assert len(rows)==len(colours)+1
    last=None
    for i,row in enumerate(rows):
        start=len(k.v)
        k.v.extend(tuple(p) for p in row)
        if last is not None:
            assert start-last==len(row)
            for j in range(len(row)-1):
                k.face((last+j,last+j+1,start+j+1,start+j),colours[i-1])
        last=start


def line(k,pts,weight,col,phase=0.,end=.13,n=5):
    """A tapered ridge of colour. Vary pressure along the drawn line."""
    path=list(pts)
    pressure=[]
    for t in steps(len(path)-1):
        q=end+(1.-end)*sin(pi*t)**.43
        pressure.append(weight*q*(1.+.17*sin(19.*t+phase)+.11*sin(57.*t+3.*phase)))
    k.tube(path,pressure,col,n=n)


def flat(k,pts,width,across,col,phase=0.):
    rows=[]
    for p,u in zip(pts,steps(len(pts)-1)):
        r=across*(width*(.056+.972*sin(pi*u)**.62)*(1.+.12*sin(14.*u+phase)))
        rows.append((p-r,p+r))
    k.strip(rows,col)
