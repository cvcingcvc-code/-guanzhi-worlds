"""Rain-softened surfaces along the towpath. Material coordinates use metres."""
from pigments import Surface,scale
import bpy


def tint(a,input_,rgb,points,x,y,label):
    return a.ramp(input_,[(u,scale(rgb,gain)) for u,gain in points],x,y,label)


def remap(a,source,r0,r1,trough,peak,x,y):
    node=a.create('MapRange',x,y)
    for i,value in enumerate([source,r0,r1,trough,peak]):a.feed(node,i,value)
    node.interpolation_type='SMOOTHERSTEP'
    node.clamp=True
    return node.outputs[0]


def pavement():
    for mat in list(bpy.data.materials):
        if not mat.name.startswith(('浸润石 ·','铺地 ·','驳岸石 ·','阶条 ·','水巷 ·')):continue
        rgb=mat.diffuse_color[:3]
        flat=mat.name.startswith(('铺地','阶条'))
        submerged=mat.name.startswith('浸润石')
        a=Surface(mat)
        pooled=a.field(1.237,1170,5,(1.137,.721,1.641),.369)
        erosion=a.field(3.643,633,5,(.951,1.042,.569),.354)
        flecks=a.field(41.72,221,4,(1.561,.94,2.211),.33)
        grit=a.field(168.6,-251,3)
        z=a.create('SeparateXYZ',-1127,-734)
        a.feed(z,0,a.pt)
        mix=a.mix(erosion,flecks,.23,-895,482)
        veins=tint(a,mix,rgb,[(.299,.263),(.422,.554),(.542,.862),(.718,1.226)],-488,568,'片石')
        chips=tint(a,grit,rgb,[(.321,.208),(.692,1.44)],-552,64,'砂眼')
        plain=a.mix(veins,chips,.276,-184,731)
        if flat:
            moisture=remap(a,pooled,.371,.529,1.,0.,-791,943)
            wet=(.091,.426)
        else:
            level=a.math('ADD',z.outputs[2],a.math('MULTIPLY',erosion,.617,-835,-372),-594,-568)
            if submerged:
                moisture=remap(a,level,.358,.876,1.,.352,-165,1115)
                wet=(.137,.536)
            else:
                moisture=remap(a,level,.618,1.552,.914,.143,-165,1115)
                wet=(.141,.541)
        stain=a.mix(plain,(.377,.437,.462,1),moisture,256,911,'MULTIPLY')
        rough=remap(a,moisture,.109,.972,wet[1],wet[0],272,233)
        height=a.mix(flecks,grit,.354,-313,-252)
        height=a.mix(height,erosion,.283,-148,-132)
        a.complete(stain,height,pooled,.418,.0059,.346)
        a.feed(a.bs,'Roughness',rough)
        a.feed(a.bs,'Coat Weight',a.math('MULTIPLY',moisture,.288,468,523))
        a.feed(a.bs,'Coat Roughness',.133)
        a.feed(a.bs,'Coat IOR',1.333)


def timber():
    names={'旧杉 · 扇梃':True,'旧杉 · 绦环板':False,'老榉 · 棂':True,
           '黑漆 · 门槛':False,'水阁 · 旧梁':False,'临河杉木':True,'乌木船壳':True}
    for name,vertical in names.items():
        mat=bpy.data.materials[name]
        rgb=mat.diffuse_color[:3]
        a=Surface(mat)
        pos=a.pt
        a.pt=a.create('TexCoord',-1861,744).outputs['Object']
        long=(1.89,1.73,.213) if vertical else (.182,1.743,1.78)
        short=(1.92,2.36,.097) if vertical else (.102,2.16,2.491)
        band=a.field(3.14,1174,4,long,.836)
        rings=a.field(23.68,635,5,short,1.437)
        grain=a.field(98.71,192,2,short,.409)
        a.pt=pos
        moisture=a.field(2.124,-241,4,(1.568,1.711,.471),.451)
        z=a.create('SeparateXYZ',-1183,-801)
        a.feed(z,0,pos)
        mix=a.mix(band,rings,.362,-845,1044)
        color=tint(a,mix,rgb,[(.281,.358),(.442,.857),(.59,1.481),(.748,2.061)],-471,949,'早晚材')
        chips=tint(a,rings,rgb,[(.266,.122),(.431,.436),(.773,1.87)],-378,398,'鬃纹')
        colour=a.mix(color,chips,.332,-139,663)
        drips=remap(a,moisture,.268,.724,.683,.058,-381,134)
        foot=a.math('ADD',z.outputs[2],a.math('MULTIPLY',moisture,.454,-819,-491),-561,-563)
        dark=remap(a,foot,1.429,1.958,.912,.0,-167,-491)
        wet=a.math('MAXIMUM',drips,dark,132,-25)
        stain=a.mix(colour,(.416,.469,.514,1),wet,389,877,'MULTIPLY')
        height=a.mix(grain,rings,.424,-279,-123)
        a.complete(stain,height,rings,.417,.00136,.347,.196)
        a.feed(a.bs,'Roughness',remap(a,wet,.123,.9,.481,.211,418,328))
        a.feed(a.bs,'Coat Roughness',.261)


def masonry():
    for mat in list(bpy.data.materials):
        if not mat.name.startswith(('桥石 ·','屋脊 · 灰泥','石缝 ·')):continue
        a=Surface(mat)
        rgb=mat.diffuse_color[:3]
        if mat.name.startswith('桥石 ·'):
            # Bring the colour steps together without erasing individual stone courses.
            rgb=tuple(v*.697+grey*.303 for v,grey in zip(rgb,(.274,.265,.217)))
        stain=a.field(.748,1286,4,(1.067,1.224,.991),.418)
        running=a.field(2.998,836,4,(1.901,1.881,.413),.294)
        erosion=a.field(13.378,376,5,(.611,1.279,1.369),.377)
        grain=a.field(84.31,-27,3,(1.188,1.044,1.682),.438)
        seams=a.field(37.141,-504,4)
        z=a.create('SeparateXYZ',-1427,-851)
        a.feed(z,0,a.pt)
        level=a.math('ADD',z.outputs[2],a.math('MULTIPLY',running,1.637,-992,-626),-723,-811)
        tide=remap(a,level,.99,2.413,.964,0,-495,-658)
        face=a.mix(stain,running,.334,-832,1172)
        mix=a.mix(face,erosion,.347,-616,948)
        plain=tint(a,mix,rgb,[(.281,.247),(.452,.674),(.572,1.072),(.711,1.391)],-314,828,'凿痕与陈灰')
        pits=a.mix(erosion,grain,.526,-885,319)
        rough=tint(a,pits,rgb,[(.302,.23),(.481,.844),(.642,1.311),(.773,1.87)],-443,306,'砂石')
        body=a.mix(plain,rough,.249,-37,827)
        damp=a.mix(body,(.311,.372,.345,1.),tide,174,962,'MULTIPLY')
        mask=remap(a,face,.222,.484,.947,.0,-198,1393)
        moss=a.ramp(erosion,[(.324,(.016,.027,.011)),(.654,(.122,.154,.064))],-466,1697,'青苔底色')
        active=a.math('MULTIPLY',mask,a.math('MAXIMUM',tide,.379,-206,1448),93,1494)
        final=a.mix(damp,moss,active,436,1091)
        wet=a.math('MAXIMUM',tide,remap(a,face,.367,.629,.934,.079,-274,-169),134,-261)
        normal=a.mix(pits,seams,.286,-79,-433)
        a.complete(final,normal,pits,.51,.0071,.463,.083)
        a.feed(a.bs,'Roughness',remap(a,wet,.088,.974,.633,.229,454,237))
        a.feed(a.bs,'Coat Roughness',.186)
