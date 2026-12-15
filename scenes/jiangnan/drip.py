"""Fit two curved eaves, one gable abutment and a screened window in the original reverse shot."""
import bmesh
from meshkit import bpy,Mesh
from .village import Lot,town_plan


def stop_at_wall():
    # The gable has a stepped parapet at each end. Only the upturned tips
    # extend through the masonry. Keep the three continuous courses of the ridge.
    ob=bpy.data.objects['东6 · 清水脊与飞椽']
    if ob.data.users>1:ob.data=ob.data.copy()
    bm=bmesh.new()
    try:
        bm.from_mesh(ob.data)
        end=[f for f in bm.faces if ob.data.materials[f.material_index].name=='小青瓦 · 玄']
        assert len(end)==2*(3*12+2),len(end)
        vs=set(v for f in end for v in f.verts)
        assert len(vs)==2*12*4
        assert all(all(f in end for f in v.link_faces) for v in vs)
        clusters=[[],[]]
        mid=sum(v.co.x for v in vs)/len(vs)
        for v in vs:clusters[int(v.co.x>mid)].append(v)
        assert [len(c) for c in clusters]==[48,48]
        ends=[[min(v.co.x for v in c),max(v.co.x for v in c)] for c in clusters]
        bmesh.ops.delete(bm,geom=list(vs),context='VERTS')
        bm.to_mesh(ob.data)
        ob.data.update()
    finally:bm.free()
    return dict(object=ob.name,tips=2,ends_local_x=ends)


def lift(plot):
    # Front slopes of the two near houses only. Keep both parapets and all
    # the rear slopes. Check the original 8 stamped cross sections in place.
    b=Lot(1,plot)
    ob=bpy.data.objects[b.prefix+'屋瓦与长脊']
    if ob.data.users>1:ob.data=ob.data.copy()
    half=b.depth*.5
    run=half+.79+b.gallery*.61+b.jetty
    left=-b.w*.5-.252
    right=b.w*.5+(-.036 if 1 in b.wings else .252)
    base=bpy.data.materials['黛瓦']
    bm=bmesh.new()
    try:
        bm.from_mesh(ob.data)
        bm.verts.ensure_lookup_table()
        remove=[bm.verts[i] for i in range(64)]
        for i,v in enumerate(remove):
            world=ob.matrix_world@v.co
            q=(i//8+int(i%4 in (1,2)))*run/8
            expected=b.point(left if i%8<4 else right,half-q,b.height(q)-(.16 if i%4>=2 else 0.))
            assert (world-expected).length<.00003,(plot,i,world,expected)
            assert all(ob.data.materials[f.material_index]==base for f in v.link_faces)
        bmesh.ops.delete(bm,geom=remove,context='VERTS')
        bm.to_mesh(ob.data)
        ob.data.update()
    finally:bm.free()
    deck=Mesh()
    # Quadratic roll-off shared with the local pans. Shorten the leading
    # edge to let water clear the timber. One continuous closed soffit.
    def cross(x):
        stations=[run*k/24 for k in range(24)]+[run-.049]
        top=[(x,half-q,b.height(q,x)+.009) for q in stations]
        return top+[(x,y,z-.153) for x,y,z in reversed(top)]
    loft=[cross(left+(right-left)*i/48) for i in range(49)]
    deck.strip(loft,base,True)
    n=len(loft[0])
    # Cap the barge boards with strips. Avoid a concave n-gon on the curve.
    for start in (0,n*(len(loft)-1)):
        for k in range(n//2-1):
            verts=(start+k,start+k+1,start+n-k-2,start+n-k-1)
            deck.face(verts if start else verts[::-1],base)
    raised=b.fit(deck,'南望 · 翘檐望板',ob.users_collection[0])
    return dict(plot=plot,board=raised.name,front=run-half,overhang_m=.049,
                lift_m=[b.height(run,x)-b.height(run) for x in [left,right]])


def fascia(plot):
    # Rebate cut into the leading face, horizontal old-beam grain. The lower
    # drip is set back from the tiles, with the rafter ends still visible.
    b=Lot(1,plot)
    half=b.depth*.5
    run=half+.79+b.gallery*.61+b.jetty
    left=-b.w*.5-.252
    right=b.w*.5+(-.036 if 1 in b.wings else .252)
    m=bpy.data.materials
    profile=[(.024,.003),(.017,-.006),(.017,-.025),(.022,-.032),
             (.035,-.036),(.035,-.045),(.029,-.049),(.029,-.114),
             (.036,-.119),(.036,-.126),(.018,-.132),(.015,-.147),
             (.023,-.157),(.068,-.157),(.068,.003)]
    member=Mesh()
    def at(x,y,z):
        return (x,half-run+y,b.height(run-.044,x)+z)
    xs=[left+(right-left)*i/64. for i in range(65)]
    rows=[[at(x,y,z) for y,z in profile] for x in xs]
    wood=m['水阁 · 旧梁']
    member.strip(rows,wood,True)
    n=len(profile)
    member.face(tuple(reversed(range(n))),wood)
    member.face(tuple(range(n*64,n*65)),wood)
    count=round((right-left)/.211)
    for j in range(1,count,3):
        x=left+(right-left)*j/count
        member.rod(at(x,.023,-.08),at(x,.042,-.08),.010,m['桩头 · 锻铁'],8)
    name=b.fit(member,'南望 · 滴水封檐板',bpy.data.collections['52 · 南埠']).name
    return dict(object=name,grain=wood.name,drop_m=.157)


def casement():
    # Eight small infill leaves touch the two sides of each radial ring.
    # A low lamp behind a single sheet of silk lights only part of the screen.
    from math import cos,sin,tau
    from meshkit import V,X,Y,Z
    lot=Lot(1,6)
    trim=bpy.data.objects[lot.prefix+'南望 · 八瓣花窗']
    old=bpy.data.materials['纱格 · 1']
    index=trim.data.materials.find(old.name)
    assert index>=0 and trim.data.users==1
    silk=old.copy()
    silk.name='南望 · 里灯纱'
    tree=silk.node_tree
    bs=tree.nodes.get('Principled BSDF')
    bs.inputs['Emission Color'].default_value=(1.,.445,.126,1.)
    def node(name,x):
        n=tree.nodes.new('ShaderNode'+name)
        n.location=(x,-300)
        return n
    p=node('TexCoord',-1280)
    d=node('VectorMath',-1010)
    d.operation='DISTANCE'
    d.inputs[1].default_value=(.27,.074,-.243)
    tree.links.new(p.outputs['Object'],d.inputs[0])
    fall=node('MapRange',-735)
    fall.interpolation_type='SMOOTHSTEP'
    for sock,value in zip(('From Min','From Max','To Min','To Max'),(.12,.742,.203,.009)):
        fall.inputs[sock].default_value=value
    tree.links.new(d.outputs['Value'],fall.inputs[0])
    tree.links.new(fall.outputs[0],bs.inputs['Emission Strength'])
    trim.data.materials[index]=silk
    c=V((-.5*lot.w,lot.depth*.5+.018-1.235,5.643))
    r=.524
    k=Mesh()
    for i in range(8):
        a=i*tau/8
        v=Y*cos(a)+Z*sin(a)
        t=Y*sin(a)-Z*cos(a)
        hub=c-X*.084+v*(r*.622)
        # Two interlocking arcs with half-width moulding.
        for side in (-1,1):
            path=[hub+v*(.118*(2*j/12-1))+t*(side*.042*sin(tau*j/24)) for j in range(13)]
            k.tube(path,.009,bpy.data.materials['老榉 · 棂'],7)
    added=lot.fit(k,'南望 · 梭形小棂',bpy.data.collections['52 · 南埠'])
    return dict(object=added.name,screen=trim.name,material=silk.name)


def apply(sc,rev):
    info={}
    if rev>=135:info['abutment']=stop_at_wall()
    if rev>=136:
        town_plan()
        info['soffits']=[lift(i) for i in ([8,7] if rev>=137 else [8])]
    if rev>=138:info['fascia']=[fascia(i) for i in (8,7)]
    if rev>=139:info['screen']=casement()
    return info
