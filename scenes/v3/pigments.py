"""Weathered painted timber, mineral plaster and glaze in metre units.
Coordinates are world-fixed on static structures, object-local for moving props.
"""
import bpy

class Surface:
    def __init__(self,mat,extend=False):
        self.mat=mat
        tree=mat.node_tree
        self.tree=tree
        self.nodes=tree.nodes
        self.link=tree.links.new
        if extend:
            self.bs=next(n for n in self.nodes if n.type=='BSDF_PRINCIPLED')
            self.geo=next(n for n in self.nodes if n.type=='NEW_GEOMETRY')
            self.pt=self.geo.outputs['Position']
            return
        self.nodes.clear()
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
        gloss=key in ('朱髹','丹砂','wood')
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
    colors=a.ramp(stain,[(.242,(.162,.013,.010)),(.736,(.367,.052,.027)),(.494,(.285,.032,.02))],
                  -531,573,'朱砂灰泥')
    wall=a.mix(colors,shadow,1,-30,386,'MULTIPLY')
    grit=a.mix(plaster,sand,.47,-327,-774)
    a.complete(wall,grit,runoff,.791,.0142,.493)

def mineral():
    # Vitrified glaze contains small variations in the firing. Warm ridges
    # stay brighter, but the specular lobe is dielectric rather than metallic.
    for key,rgb in [('琥珀釉',(.393,.144,.021)),('深赭釉',(.233,.074,.009)),
                    ('明黄釉',(.544,.261,.038)),('tile',(.312,.115,.017))]:
        m=bpy.data.materials[key]
        m.diffuse_color=(*rgb,1)
        a=Surface(m)
        firing=a.field(1.87,566,4,(1,1,.74))
        flaws=a.field(16.147,186,6,(1,1,1),.271)
        pits=a.field(114.7,-246,2)
        specks=a.ramp(flaws,[(.606,(.0,)*3),(.732,(.71,)*3)],-710,173)
        col=a.ramp(firing,[(.292,scale(rgb,.52)),(.7,scale(rgb,1.37))],-722,578)
        col=a.mix(col,(.135,.048,.012,1),specks,-184,484)
        h=a.mix(flaws,pits,.622,-269,-307)
        a.complete(col,h,flaws,.277,.0031,.289,.361)
    for key,color,metal,patina in [
        ('鎏金',(.798,.469,.102),.798,(.171,.049,.012)),
        ('泥金',(.632,.362,.082),.548,(.165,.068,.023)),
        ('gold',(.557,.278,.059),.732,(.079,.048,.018)),
        ('bronze',(.124,.073,.031),.703,(.024,.098,.079))]:
        m=bpy.data.materials[key]
        a=Surface(m)
        tarnish=a.field(8.3,581,5,(1.27,1.27,.875),.381)
        scuff=a.field(53.4,117,4,(1,1,.317))
        grain=a.field(252,-267,2)
        stain=a.mix(tarnish,scuff,.262,-721,512)
        col=a.ramp(stain,[(.384,scale(color,1.166)),(.662,patina),(.538,color)],-377,521,'金属氧化')
        height=a.mix(scuff,grain,.563,-402,-241)
        a.complete(col,height,stain,.38 if key!='鎏金' else .269,.00251,.315,.043,metal)
    # Soft, uneven backing in a few shades, independent of the wooden grid.
    for m in list(bpy.data.materials):
        if not any(k in m.name for k in ('窗纱','茶绢','青纱','素纱','门楼 · ','暮纱 · ')): continue
        rgb=list(m.diffuse_color)[:3]
        a=Surface(m)
        fibres=a.field(27.6,9,3,(1.27,.63,.46))
        shade=a.field(.746,544,3,(1.4,.7,.6))
        col=a.ramp(shade,[(.291,scale(rgb,.542)),(.697,scale(rgb,1.114))],-721,536)
        a.complete(col,fibres,shade,.761,.0017,.187)
        a.feed(a.bs,'Emission Color',col)
        a.feed(a.bs,'Emission Strength',.129)

def paving():
    from palette import finish
    paving=finish('踏雪乌石',(.203,.201,.193),.481)
    for o in bpy.data.objects:
        if o.name.startswith('桥面与纵缝'):
            for i,material in enumerate(o.data.materials):
                if material.name=='road': o.data.materials[i]=paving
    for key,rgb in [('stone',(.486,.503,.499)),('云石',(.31,.316,.324)),('青白石',(.414,.429,.427)),
                    ('ashlar',(.234,.221,.195)),('踏雪乌石',(.189,.184,.167))]:
        m=bpy.data.materials[key]
        m.diffuse_color=(*rgb,1)
        a=Surface(m)
        marble=key not in ['ashlar','踏雪乌石']
        veins=a.field(.686,721,6,(.997,1,3.84),.583)
        chips=a.field(31.16,278,5)
        pits=a.field(151.3,-170,2)
        water=a.field(.53,-568,5,(1.417,1.52,.412),.38)
        color=a.ramp(veins,[(.171,scale(rgb,.614)),(.844,scale(rgb,1.363)),
                            (.312,scale(rgb,.874)),(.334,scale(rgb,.693)),(.397,scale(rgb,.936))],
                     -756,769,'石英脉与地色')
        body=a.mix(color,chips,.456,-406,529,'MULTIPLY')
        wet=a.ramp(water,[(.403,(0,)*3),(.657,((.21 if marble else .72),)*3)],-655,-722,'吸水')
        patina=a.mix(body,(.061,.047,.027,1),wet,62,482)
        pore=a.ramp(pits,[(.237,(0,)*3),(.393,(.758,)*3),(.688,(.92,)*3)],-772,-104)
        grit=a.mix(chips,pore,.512,-376,-372)
        rough=a.math('SUBTRACT',chips,wet,-36,-163)
        a.complete(patina,grit,rough,.68 if marble else .586,.0096 if marble else .016,.422)
    # Main axis is one continuous face outside the bridges. Use masonry
    # joints here only, with darker damp centres and patchy sheltered edges.
    a=Surface(bpy.data.materials['road'])
    brick=a.create('TexBrick',-775,775)
    a.feed(brick,'Vector',a.pt)
    for name,val in [('Scale',1),('Brick Width',1.682),('Row Height',.947),('Mortar Size',.009),
                     ('Mortar Smooth',.521),('Color1',(.131,.128,.121,1)),('Color2',(.238,.24,.226,1)),
                     ('Mortar',(.096,.092,.089,1))]:
        a.feed(brick,name,val)
    water=a.field(.358,281,6,(1.26,.562,1),.32)
    weather=a.field(4.18,-138,5)
    pore=a.field(79,-557,4)
    dark=a.ramp(water,[(.217,(.797,)*3),(.614,(.008,)*3)],-702,224,'水渍')
    wet=a.mix(brick.outputs[0],(.041,.043,.044,1),dark,-361,686)
    mottled=a.mix(wet,weather,.431,-75,586,'MULTIPLY')
    scratches=a.mix(weather,pore,.561,-660,-355)
    seam=a.math('SUBTRACT',scratches,brick.outputs[1],-226,-347)
    rough=a.math('SUBTRACT',weather,dark,-51,-44)
    a.complete(mottled,seam,rough,.55,.029,.467)

def joints():
    # S09's panel trim ran through the horizontal rails on the very same
    # plane, producing self-shadowing squares. Fit the stiles between them.
    seen=set()
    corrected=0
    for ob in bpy.context.scene.objects:
        if '六扇边梃' not in ob.name or ob.data in seen: continue
        seen.add(ob.data)
        vs=ob.data.vertices
        assert len(vs)%8==0
        for start in range(0,len(vs),8):
            a,b,c,d=vs[start].co,vs[start+1].co,vs[start+2].co,vs[start+4].co
            if abs((b.x-a.x)-.039)>.0001 or abs((c.y-b.y)-.05)>.0001 or d.z-a.z<.102:
                continue
            for i in range(8):
                vs[start+i].co.z+=.0382 if i<4 else -.0382
            corrected+=1
        ob.data.update()
    if not corrected: raise ValueError('No matching door frames')
    bpy.context.scene['panel_joints']=corrected
