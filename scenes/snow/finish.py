"""Procedural surface library and atmosphere for the court."""
import bpy

def rgb(s):
    return tuple((int(s[i:i+2],16)/255.)**2.2 for i in (0,2,4))+(1,)

def surface(name,base,rough=.55,metal=0,other=None,scale=1,bump=0,grain=55,stretch=None,emit=None):
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=rgb(base)
    mat.use_nodes=True
    tree=mat.node_tree
    nodes=tree.nodes
    link=tree.links.new
    p=nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=rgb(base)
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    if emit:
        p.inputs['Emission Color'].default_value=rgb(emit[0])
        p.inputs['Emission Strength'].default_value=emit[1]
    def add(kind,x,y):
        n=nodes.new('ShaderNode'+kind)
        n.location=x,y
        return n
    if other or bump:
        pos=add('NewGeometry',-1180,120).outputs['Position']
        if stretch:
            vec=add('VectorMath',-965,100)
            vec.operation='MULTIPLY'
            vec.inputs[1].default_value=stretch
            link(pos,vec.inputs[0])
            pos=vec.outputs[0]
        def noise(size,y,detail):
            n=add('TexNoise',-730,y)
            n.inputs['Scale'].default_value=size
            n.inputs['Detail'].default_value=detail
            n.inputs['Roughness'].default_value=.63
            link(pos,n.inputs['Vector'])
            return n.outputs[0]
        if other:
            ramp=add('ValToRGB',-430,290)
            for el,c,t in zip(ramp.color_ramp.elements,[base,other],[.27,.71]):
                el.position=t
                el.color=rgb(c)
            link(noise(scale,310,4),ramp.inputs[0])
            link(ramp.outputs[0],p.inputs['Base Color'])
        if bump:
            b=add('Bump',-360,-130)
            b.inputs['Strength'].default_value=.44
            b.inputs['Distance'].default_value=bump
            link(noise(grain,-80,2),b.inputs['Height'])
            link(b.outputs['Normal'],p.inputs['Normal'])
    return mat

def palette():
    return dict(
        red=surface('朱漆 · 柱','751814',.34,0,'ce4025',2.9,.003,20,(3,3,.34)),
        door=surface('髹漆 · 门板','550d0e',.39,0,'ac2617',2.2,.004,24,(5,1,.35)),
        wall=surface('朱砂 · 灰泥','781d17',.81,0,'c6412c',.76,.016,34),
        dark=surface('栗黑 · 檐木','241117',.54,0,'582c21',2,.005,16,(.26,2,3)),
        wood=surface('木红 · 梁','4c0f0b',.48,0,'922418',3,.005,25,(.24,3,3)),
        green=surface('石绿 · 斗栱','16423c',.54,.08,'3e8871',4,.003),
        teal=surface('青碧 · 彩枋','0c2232',.44,.12,'1e5461',3.6,.002),
        blue=surface('靛青 · 额','0e1b2a',.48),
        gold=surface('暗金 · 销金边','ce8c32',.33,.57,'fbd67b',11,.0015),
        bronze=surface('鎏金 · 铺首','744420',.36,.72,'daa551',8,.002),
        tile=surface('琉璃 · 赭黄','784215',.28,.18,'de8c2c',3,.003),
        slate=surface('瓦沿 · 阴面','382b25',.46,.05,'775334',5,.003),
        stone=surface('青白石 · 栏','89919a',.67,0,'d2cabb',1.65,.009,43),
        ash=surface('石料 · 台明','4e5155',.72,0,'9c9892',2.1,.013,26),
        paving=surface('湿石 · 御路','323338',.25,0,'77736c',1.45,.009,16),
        paving2=surface('湿石 · 间色','24282d',.32,0,'676967',1.85,.012,18),
        snow=surface('屋雪 · 霜白','dae6f0',.82,0,'fffdfa',3.8,.003,62),
        ice=surface('积雪 · 冻层','9daebf',.62,0,'e3ebf1',2.4,.012,35),
        bark=surface('冬木 · 树皮','190f12',.87,0,'564138',3.4,.024,19,(2,2,.6)),
        far=surface('远木 · 灰紫','403a46',.84),
        silk=surface('绢面 · 朱灯','fa4522',.6,0,emit=('ff4513',2.9)),
        heart=surface('绢面 · 灯芯','ff8744',.47,0,emit=('ff7a25',5.5)),
        paper=surface('窗纸 · 琥珀光','e89953',.74,0,emit=('ff9849',.72)),
        paper2=surface('窗纸 · 暗格','b45028',.77,0,emit=('ff7827',.32)),
        flake=surface('空中雪 · 散射','ecf7ff',.8,0,emit=('b8d5ff',.32)),
        rope=surface('流苏 · 绛红','9d180f',.52,0,'d93410',8))

def sky(s,cfg):
    w=bpy.data.worlds.new('京华 · 雪云')
    s.world=w
    w.use_nodes=True
    nodes=w.node_tree.nodes
    link=w.node_tree.links.new
    bg=nodes['Background']
    bg.inputs[1].default_value=cfg['sky']
    def add(kind,x,y):
        n=nodes.new('ShaderNode'+kind)
        n.location=x,y
        return n
    vec=add('TexCoord',-1200,0).outputs['Normal']
    split=add('SeparateXYZ',-985,80)
    link(vec,split.inputs[0])
    noise=add('TexNoise',-950,-120)
    noise.inputs['Scale'].default_value=4.3
    noise.inputs['Detail'].default_value=5
    link(vec,noise.inputs[0])
    def op(typ,a,b,x,y):
        n=add('Math',x,y)
        n.operation=typ
        for i,val in enumerate((a,b)):
            if isinstance(val,float):
                n.inputs[i].default_value=val
            else:
                link(val,n.inputs[i])
        return n.outputs[0]
    shift=op('MULTIPLY',noise.outputs[0],.27,-700,-90)
    h=op('SUBTRACT',shift,split.outputs[2],-480,110)
    ramp=add('ValToRGB',-260,150)
    cs=ramp.color_ramp.elements
    cs[0].color=rgb('9896a7')
    cs[1].color=rgb('3e5781')
    for t,c in [(.16,'ffd6b4'),(.28,'afbfd9'),(.44,'809cc6'),(.69,'5677a6')]:
        cs.new(t).color=rgb(c)
    link(h,ramp.inputs[0])
    link(ramp.outputs[0],bg.inputs[0])
    w.mist_settings.start=16
    w.mist_settings.depth=52
    w.mist_settings.falloff='QUADRATIC'
    s.view_layers[0].use_pass_mist=True
    s.use_nodes=True
    tree=s.node_tree
    tree.nodes.clear()
    rl=tree.nodes.new('CompositorNodeRLayers')
    mix=tree.nodes.new('CompositorNodeMixRGB')
    mix.inputs[2].default_value=(.30,.405,.57,1)
    mix.location=(270,0)
    out=tree.nodes.new('CompositorNodeComposite')
    out.location=(540,0)
    mask=tree.nodes.new('CompositorNodeMath')
    mask.operation='LESS_THAN'
    mask.inputs[1].default_value=.9999
    mask.location=(-50,-260)
    haze=tree.nodes.new('CompositorNodeMath')
    haze.operation='MULTIPLY'
    haze.location=(80,-170)
    tree.links.new(rl.outputs['Mist'],mask.inputs[0])
    tree.links.new(rl.outputs['Mist'],haze.inputs[0])
    tree.links.new(mask.outputs[0],haze.inputs[1])
    tree.links.new(haze.outputs[0],mix.inputs[0])
    tree.links.new(rl.outputs['Image'],mix.inputs[1])
    tree.links.new(mix.outputs[0],out.inputs[0])
    s.view_settings.view_transform='AgX'
    s.view_settings.look='AgX - Medium High Contrast'
    s.view_settings.exposure=cfg['exposure']
