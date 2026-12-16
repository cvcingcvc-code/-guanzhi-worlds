"""Physical-scale palette, linear RGB. All appearance comes from editable nodes."""
import bpy

def finish(name,col,rough=.46,metal=0,emission=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    m.diffuse_color=(*col,1)
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=m.diffuse_color
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    if emission:
        bs.inputs['Emission Color'].default_value=m.diffuse_color
        bs.inputs['Emission Strength'].default_value=emission
    return m

def palette():
    m={mat.name:mat for mat in bpy.data.materials}
    m.update(
        honey=finish('琥珀釉',(.48,.175,.017),.28),
        ochre=finish('深赭釉',(.302,.086,.008),.31),
        earth=finish('瓦胎',(.119,.045,.016),.73),
        topaz=finish('明黄釉',(.60,.258,.024),.246),
        brass=finish('泥金',(.75,.419,.111),.38,.38),
        lapis=finish('石青',(.018,.070,.152),.58),
        jade=finish('石绿',(.026,.222,.174),.61),
        white=finish('蛤粉',(.69,.639,.454),.64),
        cinnabar=finish('丹砂',(.452,.046,.018),.45),
        shade=finish('黛线',(.004,.018,.026),.65),
        lacquer=finish('朱髹',(.289,.016,.008),.34),
        wine=finish('绛木',(.087,.006,.004),.5),
        paper=finish('窗纱',(.337,.267,.159),.72,.0,.16),
        inlay=finish('鎏金',(.89,.545,.146),.257,.69),
    )
    return m
