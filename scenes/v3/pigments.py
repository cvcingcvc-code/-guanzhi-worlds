"""Weathered painted timber, mineral plaster and glaze in metre units.
Coordinates are world-fixed on static structures, object-local for moving props.
"""
import bpy

class Surface:
    def __init__(self,mat):
        self.mat=mat
        tree=mat.node_tree
        self.tree=tree
        self.nodes=tree.nodes
        self.nodes.clear()
        self.link=tree.links.new
        out=self.create('OutputMaterial',1200,40)
        self.bs=self.create('BsdfPrincipled',870,40)
        self.link(self.bs.outputs[0],out.inputs['Surface'])
        self.geo=self.create('NewGeometry',-1760,20)
        self.pt=self.geo.outputs['Position']

    def create(self,key,x,y):
        node=self.nodes.new('ShaderNode'+key)
        node.location=(x,y)
        return node

    def feed(self,node,socket,arg):
        if isinstance(arg,(tuple,float,int,list)):
            node.inputs[socket].default_value=arg
        else:
            self.link(arg,node.inputs[socket])

    def math(self,op,a,b,x,y):
        node=self.create('Math',x,y)
        node.operation=op
        self.feed(node,0,a)
        self.feed(node,1,b)
        return node.outputs[0]

    def ramp(self,fac,stops,x,y,label=''):
        color=self.create('ValToRGB',x,y)
        color.label=label
        ramp=color.color_ramp
        for i,(spot,col) in enumerate(stops):
            el=ramp.elements[i] if i<2 else ramp.elements.new(spot)
            el.position=spot
            el.color=(*col,1)
        self.link(fac,color.inputs[0])
        return color.outputs[0]

    def field(self,scale,y,detail=4,stretch=(1,1,1),distort=.0):
        vec=self.pt
        if stretch!=(1,1,1):
            mult=self.create('VectorMath',-1500,y)
            mult.operation='MULTIPLY'
            self.feed(mult,0,vec)
            self.feed(mult,1,stretch)
            vec=mult.outputs[0]
        node=self.create('TexNoise',-1270,y)
        self.feed(node,'Vector',vec)
        node.inputs['Scale'].default_value=scale
        node.inputs['Detail'].default_value=detail
        node.inputs['Roughness'].default_value=.668
        node.inputs['Distortion'].default_value=distort
        return node.outputs[0]

    def mix(self,a,b,fac,x,y,mode='MIX'):
        node=self.create('MixRGB',x,y)
        node.blend_type=mode
        self.feed(node,1,a)
        self.feed(node,2,b)
        self.feed(node,0,fac)
        return node.outputs[0]

    def complete(self,col,height,grain,rough,distance,strength,coat=0,metal=0):
        self.feed(self.bs,'Base Color',col)
        self.feed(self.bs,'Metallic',metal)
        self.feed(self.bs,'Coat Weight',coat)
        self.feed(self.bs,'Coat Roughness',.31)
        var=self.math('MULTIPLY',grain,.38,262,-122)
        self.feed(self.bs,'Roughness',self.math('ADD',var,rough-.19,472,-122))
        node=self.create('Bump',544,-459)
        node.inputs['Distance'].default_value=distance
        node.inputs['Strength'].default_value=strength
        self.feed(node,'Height',height)
        self.feed(self.bs,'Normal',node.outputs[0])

def scale(rgb,multiplier):
    return tuple(k*multiplier for k in rgb)

def timber():
    # Characteristic widths: grain a few cm, long rain staining 0.2–1 m.
    paints={
        '朱髹':(.236,.018,.011),'绛木':(.075,.009,.005),'丹砂':(.392,.045,.014),
        'wood':(.216,.023,.012),'door':(.12,.011,.008),
        '石青':(.014,.053,.096),'石绿':(.023,.143,.102),'lapis':(.022,.063,.104),
        'green':(.019,.087,.074),'teal':(.023,.071,.075),'soffit':(.041,.018,.012),
    }
    for key,rgb in paints.items():
        mat=bpy.data.materials.get(key)
        if mat is None: continue
        a=Surface(mat)
        gloss=key in ('朱髹','丹砂','door','wood')
        vertical=key in ('朱髹','door','绛木','wood')
        mat.diffuse_color=(*rgb,1)
        stain=a.field(.78,738,5,(1.61,1.61,.632),.195)
        rub=a.field(4.1,343,5,(.714,1,1.614),.36)
        fibre=a.field(28,-68,3,(1,1,.062) if vertical else (.077,1,1),.346)
        pore=a.field(145,-522,2)
        base=a.ramp(stain,[(.239,scale(rgb,.426)),(.779,scale(rgb,1.6)),(.515,rgb)],-914,712,'矿物颜料色差')
        grain=a.ramp(fibre,[(.24,(.35,.241,.18)),(.721,(.957,.881,.756))],-935,-97,'木纹')
        worn=a.ramp(rub,[(.611,(.0,)*3),(.819,(.463,)*3)],-895,279,'磨蚀')
        wood=a.mix(base,grain,.293,-478,581,'MULTIPLY')
        faded=a.mix(wood,(.262,.112,.038,1),worn,-204,477)
        height=a.mix(fibre,pore,.479,-253,-313)
        a.complete(faded,height,rub,.434 if gloss else .572,.0042,.328,.189 if gloss else .052)

    mat=bpy.data.materials['red']
    a=Surface(mat)
    wash=a.field(.327,684,6,(1.43,1.43,.877),.145)
    runoff=a.field(2.671,294,5,(1,1,.165),.265)
    plaster=a.field(28,-138,4,(1,1,1),.14)
    sand=a.field(148,-584,3)
    normal=a.create('SeparateXYZ',-795,-451)
    a.feed(normal,0,a.pt)
    fade=a.math('MULTIPLY',runoff,1.068,-737,-223)
    exposure=a.math('SUBTRACT',normal.outputs[2],fade,-493,-324)
    shadow=a.ramp(exposure,[(.014,(.442,.453,.526)),(.928,(1,1,1))],-219,-247,'墙脚潮痕')
    stain=a.mix(wash,runoff,.312,-834,622)
    colors=a.ramp(stain,[(.242,(.112,.009,.007)),(.736,(.436,.063,.032)),(.494,(.285,.032,.02))],
                  -531,573,'朱砂灰泥')
    wall=a.mix(colors,shadow,1,-30,386,'MULTIPLY')
    grit=a.mix(plaster,sand,.47,-327,-774)
    a.complete(wall,grit,runoff,.791,.0142,.493)
