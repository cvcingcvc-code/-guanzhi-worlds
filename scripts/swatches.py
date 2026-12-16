"""Sample embedded material node trees with a common, physically lit relief. Metres."""
import argparse, json, sys, time
from math import cos, sin, pi
from pathlib import Path
from studio import bpy, attach, group, aim, sha, capture
from meshkit import lamp, Mesh, V, TAU
from palette import finish
from cinema import save

RIVER=['石灰白垩','小青瓦 · 黛','浸润石 · 2','旧杉 · 扇梃',
       '乌篷 · 油篾2','蓝印花布 · 靛青','提梁 · 紫砂','茶罐 · 影青']

SNOW=['朱髹','石绿','琥珀釉','炉铜 · 雀斑绿','金砖 · 黛','青白石','初凝 · 河冰','snow']


def blanks(centre, backing, rim, material, g, index, variant):
    # From the pole of a convex test face to a lip, reeded edge and the underside.
    # The shallow petals are continuous relief, not a texture or floating trim.
    n=192
    def turned(shape,m):
        part=Mesh()
        rows=[]
        for r,depth,wave in shape:
            ring=[]
            for j in range(n):
                a=j*TAU/n
                d=depth+wave*(.5+.5*cos(16*a))**1.45
                ring.append(centre+V((r*cos(a),-d,-r*sin(a))))
            rows.append(ring)
        part.strip(rows,m,True,True)
        part.face(tuple(reversed(range(n))),m)
        end=len(part.v)
        part.face(tuple(range(end-n,end)),m)
        return part
    base=[(.114,.031,0),(.213,.031,0),(.217,.03,0),(.219,.024,0),(.219,.004,0),(.215,0,0)]
    pad=turned(base,backing)
    pad.finish('承台 %02d'%index,g)
    band=turned([(.211,.031,0),(.214,.0326,0),(.216,.0331,0),(.218,.032,0),
                 (.218,.029,0),(.217,.028,0),(.212,.028,0)],rim)
    band.finish('嵌圈 %02d'%index,g)
    section=[(.155*sin(t),.071+.081*cos(t),0) for t in [pi/2*(i/36) for i in range(1,37)]]
    section.extend([(.156,.065,0),(.16,.063,0),(.164,.063,0),(.167,.065,.002),
                    (.172,.067,.006),(.181,.069,.009),(.186,.071,.006),(.188,.071,.002),
                    (.19,.068,0),(.192,.068,0),(.193,.074,0),(.196,.077,0),
                    (.2,.077,0),(.204,.074,0),(.205,.068,0),(.205,.035,0),(.203,.031,0)])
    if variant>=2:
        # Lower the central surface. Wide flat shoulder, V-cut and sixteen rounded petals.
        section=[(.139*sin(t),.072+.074*cos(t),0) for t in [pi/2*i/36 for i in range(1,37)]]
        section.extend([(.14,.068,0),(.142,.067,0),(.145,.071,0),(.147,.073,0),(.151,.072,0),
            (.153,.067,0),(.155,.054,0),(.158,.053,0),(.162,.055,.006),
            (.168,.056,.017),(.174,.057,.022),(.181,.059,.017),(.185,.06,.004),
            (.187,.061,0),(.189,.067,0),(.191,.068,0),(.193,.068,0),(.195,.066,0),
            (.197,.066,0),(.201,.069,0),(.204,.066,0),(.205,.064,0),(.205,.035,0),(.202,.031,0)])
    body=turned(section,material)
    ob=body.finish('样件 %02d · '%index+material.name,g)
    ob['palette_key']=material.name
    return ob


def make(source,keys,variant):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.name=('烟雨江南' if source.stem.startswith('J') else '雪落京华')+' · 材质小样'
    with bpy.data.libraries.load(str(source),link=False) as (src,dest):
        missing=set(keys).difference(src.materials)
        if missing:raise KeyError(missing)
        dest.materials=keys.copy()
    # Blender stores a weak reference to the donor file on a local append.
    # Make self-contained local copies, without changing the node trees.
    for name in keys:
        original=bpy.data.materials[name]
        local=original.copy()
        def graph(m):
            tree=m.node_tree
            return ([n.type for n in tree.nodes],
                    [(e.from_node.name,e.from_socket.identifier,e.to_node.name,e.to_socket.identifier)
                     for e in tree.links])
        if graph(local)!=graph(original):raise ValueError('Node copy mismatch')
        bpy.data.materials.remove(original)
        local.name=name
        if local.library or local.library_weak_reference:raise ValueError('Linked material')
    g=group('01 · 同模试色')
    backing=finish('绀青底',(.015,.021,.03),.624)
    rim=finish('哑金',(.264,.16,.058),.385,.713)
    bg=finish('灰板',(.026,.031,.036),.886)
    panel=Mesh()
    panel.block((0,.06,0),(4,.12,2),bg)
    panel.finish('面板',g)
    records=[]
    for i,name in enumerate(keys):
        mat=bpy.data.materials[name]
        assert mat.use_nodes
        at=V(((i%4-1.5)*.512,0,(.5-i//4)*.523))
        ob=blanks(at,backing,rim,mat,g,i+1,variant)
        records.append(dict(index=i+1,material=name,position=list(at),asset=ob.name,
                            output=[k.type for k in mat.node_tree.nodes if k.type=='OUTPUT_MATERIAL'],
                            labels=[k.label for k in mat.node_tree.nodes if k.label]))
    lights=group('02 · 柔光棚')
    target=(0,-.05,0)
    def box(name,p,rgb,power,width,height):
        ob=lamp(lights,name,p,rgb,power,width,target)
        ob.data.shape='RECTANGLE'
        ob.data.size_y=height
    box('主光',(-1.95,-1.48,2.641),(1.,.901,.776),262,2.19,1.046)
    box('反光幕',(2.5,-1.59,.47),(.526,.722,1.),118,.6,2.1)
    box('顶灯',(.77,-.084,1.931),(.91,.962,1.),46,2.117,.176)
    if variant==4:
        # Change the studio only. Probe relief under a long, low grazing source.
        sc.objects['主光'].data.energy=197.
        sc.objects['反光幕'].data.energy=73.
        sc.objects['顶灯'].data.energy=29.
        box('侧光',(-1.61,-.287,.548),(1.,.957,.869),91,.226,1.99)
    sc.world=bpy.data.worlds.new('暗棚')
    sc.world.use_nodes=True
    sc.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.113,.14,.193,1.)
    cam=attach('Enamel',bpy.data.cameras.new('Enamel'),lights)
    cam.location=(0,-5.,0)
    aim(cam,target)
    cam.data.type='ORTHO'
    cam.data.ortho_scale=2.132
    sc.camera=cam
    sc.render.engine='CYCLES'
    sc.render.resolution_percentage=100
    sc.render.threads_mode='FIXED'
    sc.render.threads=4
    sc.render.image_settings.file_format='PNG'
    sc.render.image_settings.color_mode='RGB'
    sc.cycles.use_denoising=True
    sc.cycles.denoiser='OPENIMAGEDENOISE'
    sc.cycles.use_adaptive_sampling=False
    sc.cycles.seed=731
    sc.cycles.max_bounces=5
    sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Medium High Contrast'
    sc.view_settings.exposure=(-.365 if variant>=3 else .013)
    return sc,records


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('folder',type=Path)
    p.add_argument('--base',type=Path,default=Path('checkpoints/S68.blend'))
    p.add_argument('--keys',nargs=8)
    p.add_argument('--variant',type=int,choices=[1,2,3,4],default=1)
    p.add_argument('--samples',type=int,default=8)
    p.add_argument('--width',type=int,default=640)
    p.add_argument('--save',action='store_true')
    p.add_argument('--id',default='PaletteS')
    a=p.parse_args()
    start=time.perf_counter()
    src=a.base.resolve()
    sc,records=make(src,a.keys or (RIVER if src.stem.startswith("J") else SNOW),a.variant)
    folder=a.folder.resolve()
    folder.mkdir(parents=True,exist_ok=False)
    sc.render.resolution_x=a.width
    sc.render.resolution_y=round(a.width*9/16)
    sc.cycles.samples=a.samples
    meta=dict(scene=sc.name,args=sys.argv[1:],build_seconds=round(time.perf_counter()-start,3),
              blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),input_sha256=sha(src),
              diameter_m=.41,palette=records)
    if a.save:
        a.shots=[sc.camera.name]
        sc=save(sc,a,meta,folder)
    (folder/'run.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
    with (folder/'frames.jsonl').open('x') as fp:
        capture(sc,folder,sc.camera.name,fp)
