"""Print details at the landing. The existing oar rig drives the new head and wicker."""
from math import sin,cos,exp,sqrt,pi
from random import Random
from meshkit import Mesh,bpy,V,X,Y,Z,TAU
from palette import finish
from .ferryman import CAP
from .scull import shape


def accompany(mesh,name):
    # Reuse the live action, rather than fixing a second face at the printed pose.
    source=bpy.data.objects['舟子 · 箬笠']
    ob=mesh.finish('舟子 · '+name,source.users_collection[0])
    ob.parent=source.parent
    ob.shape_key_add(name='静止',from_mix=False)
    for s in (-1,1):shape(ob,s)
    anim=source.data.shape_keys.animation_data
    motion=ob.data.shape_keys.animation_data_create()
    motion.action=anim.action
    motion.action_slot=anim.action_slot
    return ob.name


def mask_parts(ob,drop):
    # Select whole original islands in rest space. Leave the editable source mesh intact.
    neighbours=[set() for _ in ob.data.vertices]
    for edge in ob.data.edges:
        a,b=edge.vertices
        neighbours[a].add(b)
        neighbours[b].add(a)
    left=set(range(len(neighbours)))
    removed=[]
    while left:
        todo=[left.pop()]
        for i in todo:
            add=neighbours[i]&left
            left.difference_update(add)
            todo.extend(add)
        points=[ob.data.vertices[i].co+ob.location for i in todo]
        if drop(points):removed+=todo
    if not removed or len(removed)==len(neighbours):raise ValueError((ob.name,len(removed)))
    group=ob.vertex_groups.new(name='保留原稿 · 新件替代')
    group.add(removed,1.,'REPLACE')
    modifier=ob.modifiers.new('仅以新件显示','MASK')
    modifier.vertex_group=group.name
    modifier.invert_vertex_group=True
    return len(removed)


def apply(sc,rev):
    record={}
    if rev>=140:record['head']=sculpt(sc,rev)
    if rev>=145:record["bridge"]=lotus(sc,rev)
    if rev>=147:record["wicker"]=wicker(sc,rev)
    if rev>=149:record["palm"]=palms(sc,rev)
    return record


# Horizontal sections through the head, relative to the centre of the hat.
# Height, front, width radius, back. Values are in mm for shaping the eyelids.
PROFILES=[(-231,-44,2,-42),(-225,-75,34,-11),(-210,-92,52,19),(-193,-94,63,39),
          (-173,-94,71,64),(-143,-95,80,88),(-121,-96,86,103),(-101,-97,86,111),
          (-82,-99,85,119),(-60,-98,88,122),(-20,-94,85,115),(12,-71,71,96),
          (32,-45,51,68),(45,0,2,4)]


def parameters(z):
    i=0
    while i<len(PROFILES)-2 and PROFILES[i+1][0]<z:i+=1
    a,b=PROFILES[i:i+2]
    c=PROFILES[max(0,i-1)]
    d=PROFILES[min(len(PROFILES)-1,i+2)]
    r=b[0]-a[0]
    t=(z-a[0])/r
    def derive(j):
        u=(b[j]-c[j])/(b[0]-c[0])*r
        v=(d[j]-a[j])/(d[0]-a[0])*r
        return (1+2*t)*(1-t)**2*a[j]+t*(1-t)**2*u+t*t*(3-2*t)*b[j]-(1-t)*t*t*v
    return [derive(i) for i in (1,2,3)]


def form(y,z):
    # Larger positive depth moves towards the back of the head.
    yy=abs(y)
    def oval(u,v,w,h):
        return exp(-((yy-u)/w)**2-((z-v)/h)**2)
    d=5.8*oval(32,-100,24,12)-7*oval(29,-85,23,10)-2*oval(0,-87,9,12)
    d-=18*oval(0,-115,10,27)+19*oval(0,-131,12,11)+14*oval(14,-134,8,7)
    d-=5.3*oval(44,-120,28,15)+3*oval(14,-153,27,13)+5*oval(0,-199,27,16)
    d+=4*oval(56,-158,15,22)+3*oval(37,-112,20,3.9)
    d+=3*oval(23-.41*(z+139),-155,2.7,19)
    d-=2.1*oval(0,-169,26,6)
    return d


def point(x,y,z):
    return CAP+V((x,y,z))*.001


def front(y,z):
    a,b,c=parameters(z)
    w=sqrt(max(0,1-(y/b)**2))
    return .5*(a+c-w*(c-a))+form(y,z)*w


def sculpt(sc,rev):
    body=sc.objects['舟子 · 头巾与布靴']
    beard=sc.objects['舟子 · 短须与眉骨']
    replaced=mask_parts(body,lambda v:len(v) in (368,96) and min(p.z for p in v)>1.70)
    if replaced!=464:raise ValueError(('Unexpected head islands',replaced))
    if rev>=142:
        beard.hide_render=True
        beard.hide_set(True)
        old=len(beard.data.vertices)
    else:old=mask_parts(beard,lambda vs:max(p.z-CAP.z for p in vs)>-.124)
    skin=bpy.data.materials['舟子 · 肤色']
    hair=bpy.data.materials['舟子 · 须发']
    def complexion(label,color,rough):
        if rev==140:return finish(label,color,rough)
        # The compositor consumes both AOVs. Copy a non-emissive local surface
        # instead of filling missing foreground weights with the distant sky.
        mat=skin.copy()
        mat.name=label
        outputs={n.aov_name for n in mat.node_tree.nodes if n.type=='OUTPUT_AOV'}
        if outputs!={'AirWeight','AirSurface'}:raise ValueError(outputs)
        bs=mat.node_tree.nodes.get('Principled BSDF')
        mat.diffuse_color=(*color,1)
        bs.inputs['Base Color'].default_value=mat.diffuse_color
        bs.inputs['Roughness'].default_value=rough
        return mat
    lid=complexion('舟子 · 眼睑',(.198,.064,.032),.58)
    soft=complexion('舟子 · 赭褐',(.116,.041,.022),.63)
    dark=complexion('舟子 · 墨棕',(.025,.014,.009),.39)
    iris=complexion('舟子 · 眸',(.012,.007,.004),.22)
    wet=complexion('舟子 · 眼白',(.52,.366,.247),.319)
    tone=complexion('舟子 · 颞白',(.093,.066,.042),.712)
    skull=Mesh()
    rows=[]
    for j in range(128):
        z=45-276*j/127
        a,b,c=parameters(z)
        row=[]
        for k in range(160):
            t=k*TAU/160
            w=cos(t)
            y=b*sin(t)
            x=.5*(a+c-w*(c-a))+form(y,z)*max(w,0)
            row.append(point(x,y,z))
        rows.append(row)
    skull.strip(rows,skin,True,True)
    eyes=Mesh()
    # Eyelids meet on the socket at both corners. The iris is bounded by that opening.
    for s in (-1,1):
        def lidpoint(t,h):
            y=(17+31*t)*s
            middle=-104+2*t-1.1*sin(t*pi)-.5*s
            rim=sin(pi*t)**.76
            z=middle+rim*(h*7.-2.7)
            return y,z,point(front(y,z)-1.1-3*rim,y,z)
        grid=[[lidpoint(i/42,j/14)[2] for i in range(43)] for j in range(15)]
        for j in range(14):
            for i in range(42):
                y,z,_=lidpoint((i+.5)/42,(j+.5)/14)
                d=sqrt((abs(y)-30.6-1.9*s)**2+(z+104.4)**2)
                m=iris if d<3.4 else dark if d<6.35 else wet
                pts=[grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]]
                # Local forward is -X.
                eyes.strip([pts[:2],pts[3:1:-1]] if s<0 else [pts[3:1:-1],pts[:2]],m,False,True)
        for h in (0,1):
            row=grid[-1 if h else 0]
            eyes.tube(row,[.00042+(.00197 if h else .00134)*sin(pi*i/42)**.55 for i in range(43)],
                      lid if h else skin,8)
            if h:eyes.tube([p-X*.001-Z*.00095 for p in row],.00068,dark,7)
        for a,b,c in [(16,-87,4),(39,-85,2),(44,-109,-1),(45,-111,-3)]:
            stops=[]
            for j in range(17):
                t=j/16
                y=s*(a+17*t)
                z=b+c*t+.47*sin(t*pi)
                stops.append(point(front(y,z)-.08,y,z))
            eyes.tube(stops,[.00009+.00049*sin(pi*i/16) for i in range(17)],soft,5)
        for j in range(14):
            path=[]
            for i in range(24):
                t=i/23
                y=s*(12+.57*j+(42+.32*j)*t)
                z=-91+8.55*sin(t*pi*.89)-1.4*t-.54*j+1.3*sin(5*t+j*.52)+s
                path.append(point(front(y,z)-.84-.5*sin(j),y,z))
            eyes.tube(path,[.00015+.00089*sin(pi*i/23)**.62 for i in range(24)],
                      tone if j in [3,9] else hair,6)
        for yy,z,w in [(9,-138,4)]:
            eyes.ball(point(front(s*yy,z)-1.13,s*yy,z),(.002,w/1000,.0022),soft,14,9)
        # Auricle, tragus and helix are separate from the hat cord.
        centre=point(4,s*87,-115)
        skull.ball(centre,(.019,.013,.034),skin,23,16)
        skull.ball(centre+Y*(s*.011),(.010,.0037,.020),lid,21,14)
        path=[centre+V((.015*cos(a)+.003*sin(a),s*.011,.027*sin(a))) for a in [k*TAU/32 for k in range(33)]]
        skull.tube(path,.0037,skin,8)
        skull.ball(centre+V((-.01,s*.014,-.004)),(.004,.005,.009),skin,11,8)
    parts=[accompany(skull,'颅面与耳廓'),accompany(eyes,'眉弓与眼睑')]
    if rev>=142:parts+=whiskers(complexion,hair,tone,rev)
    return dict(old_head_count=replaced,old_face_count=old,parts=parts)


def whiskers(tint,hair,tone,rev):
    # The chin is narrower than the cheekbones. Beard roots start on that surface.
    whiskers=Mesh()
    accent=Mesh()
    rng=Random(2265)
    salt=tint('舟子 · 霜须',(.217,.168,.131),.65)
    ash=tint('舟子 · 青须',(.063,.053,.043),.716)
    warm=tint('舟子 · 褐须',(.048,.022,.009),.739)
    lip=tint('舟子 · 唇',(.217,.061,.039),.513)
    lipline=tint('舟子 · 唇线',(.042,.011,.008),.684)
    def curls(mesh,path,radii,shade,sides):
        if rev<144:
            mesh.tube(path,radii,shade,sides)
            return
        # Draw a Bezier curve through each cluster of control points, rather than
        # joining all fibres along a single straight seam below the jaw.
        from math import comb
        n=len(path)-1
        loop=[]
        widths=[]
        for j in range(11):
            t=j/10
            weights=[comb(n,i)*(1-t)**(n-i)*t**i for i in range(n+1)]
            loop.append(sum((v*w for v,w in zip(path,weights)),V()))
            widths.append(sum(r*w for r,w in zip(radii,weights)))
        mesh.tube(loop,widths,shade,sides)
    def color():
        if rev>=143:return rng.choices([hair,ash,warm,tone,salt],weights=(53,26,13,5,3))[0]
        return rng.choices([hair,ash,warm,tone,salt],weights=(44,18,20,10,8))[0]
    # Narrow lower lip sits just forward of the mouth.
    for rise,r,m in [(-.9,1.14,lipline),(-3.4,2.03,lip)]:
        row=[]
        radii=[]
        for j in range(36):
            y=-23+46*j/35
            z=-165+rise-3*(y/24)**2
            row.append(point(front(y,z)-.84,y,z))
            radii.append(.00049+.001*r*sin(j/35*pi))
        accent.tube(row,radii,m,7)
    for s in (-1,1):
        # Tapered locks follow the transitions between cheek, jaw and sideburn.
        for i in range(169):
            t=(i+rng.uniform(0,.97))/169.
            y=74*t
            z=-179+15*sin(2.3*t)**2+39*t**8+rng.uniform(-4.,3.)
            if rev>=143:z-=8.*t+4.*sin(5*t)
            length=1-.64*t**1.82+rng.uniform(-.18,.072)
            x=front(y,z)
            restx=front(y*.87,max(-201,z-17))
            u=length*(1+.115*sin(y*.29))
            end=point(-124+69*t*t+rng.uniform(-5,4),s*y*(.62+.11*t),z-112*u)
            middle=point(-111+58*t*t-5*u,s*y*.88,z-65*u)
            near=point(min(restx-4,x-1),s*y*.954,z-21*u)
            if rev>=143:
                end=point(-111+70*t*t+rng.uniform(-7,8),s*y*(.82+.08*t),z-96*u)
                middle=point(-115+60*t*t-4*u,s*y*.939,z-58*u)
            if rev>=144:
                near+=V((-.003,rng.uniform(-.001,.001),rng.uniform(-.008,.008)))
                middle+=V((rng.uniform(-.009,.004),s*.004,rng.uniform(-.009,.008)))
                end+=V((rng.uniform(-.011,.003),s*.003,rng.uniform(-.007,.007)))
            row=[point(x+1.1,y*s,z),near,middle,end]
            curls(whiskers,row,[.00062,.00291,.00281,.00025],color(),6)
            row=[q-X*.002+Y*rng.uniform(-.002,.002) for q in row]
            row[0]+=X*.002
            row[-1]+=Z*rng.uniform(-.007,.001)
            curls(accent,row,[.00022,.00085,.00107,.00008],color(),5)
        for i in range(39):
            y0=rng.uniform(1.,24.)
            y1=y0*.64+rng.uniform(18.,23.)
            y2=rng.uniform(33,46)
            z=-145+rng.uniform(-9.,1)
            path=[point(front(y0,z)+1,s*y0,z),
                  point(-111+rng.uniform(-3.,1.5),s*(9+.48*y0),z-5),
                  point(-106+rng.uniform(-1.,2.5),s*y1,z-7),
                  point(-95+rng.uniform(-3.,1.),s*y2,z-19),
                  point(-88+rng.uniform(-4.,1.),s*(y2+9),z-rng.uniform(31.,49.))]
            if rev>=143:
                path[-1]+=Z*.009+X*.012
                path=[r for a,b in zip(path,path[1:]) for r in (a.lerp(b,.25),a.lerp(b,.75))]
            curls(accent,path,[.00035,.0014,.002,.0022,.002,.0015,.00081,.0001] if rev>=143 else [.0009,.0021,.0026,.002,.00011],color(),6)
        if rev>=143:
            # The upper end tucks under the black kerchief next to the ear.
            for i in range(90):
                y0=rng.uniform(74,83)
                y1=rng.uniform(66,79)
                y2=y1-rng.uniform(6,15)
                z=rng.uniform(-146,-119)
                y3=y2-rng.uniform(2,12)
                z3=z-rng.uniform(22,39)
                start=point(10,s*83,rng.uniform(-104,-75))
                path=[start,point(front(y0,-120)-1,s*y0,-120),
                      point(front(y1,-133)-2,s*y1,-133),
                      point(front(y2,z-12)-1,s*y2,z-12),
                      point(front(y3,z3)-.8,s*y3,z3)]
                if rev>=144:
                    # Sparse, offset roots, with the tips following the zygoma.
                    high=rng.uniform(-118,-95)
                    y0=rng.uniform(72,81)
                    y1=rng.uniform(60,80)
                    y2=rng.uniform(53,69)
                    z2=rng.uniform(-135,-119)
                    y3=y2-rng.uniform(6,19)
                    z3=z2-rng.uniform(29,49)
                    path=[point(front(y0,high)+2,s*y0,high),
                          point(front(y1,-130)-4,s*y1,-130),
                          point(front(y2,z2)-6,s*y2,z2),
                          point(front(y3,z3)-2,s*y3,z3)]
                    curls(accent,path,[.00036,.00154,.00122,.00008],color(),6)
                else:accent.tube(path,[.0003,.00125,.0015,.0014,.0001],color(),6)
            continue
        for i in range(38):
            y=rng.uniform(58,82)
            z=rng.uniform(-97,-74)
            path=[point(front(y,z)+2,s*y,z),
                  point(front(y,-121)-2,s*y,-121),
                  point(front(.88*y,-141)-1,s*y*.88,-141),
                  point(front(.81*y,-156)-4,s*y*.81,rng.uniform(-178,-158))]
            whiskers.tube(path,[.0009,.0027,.002,.00019],color(),6)
    return [accompany(whiskers,'鬓角与颏须'),accompany(accent,'髭须与唇形')]


def lotus(sc,rev):
    from .moon import SPAN
    original=sc.objects['听雨桥 · 合拢石题额']
    removed=mask_parts(original,lambda vs:len(vs)==114)
    if removed!=912:raise ValueError(('Crown course changed',removed))
    with bpy.context.temp_override(object=original,active_object=original):
        bpy.ops.object.modifier_move_to_index(modifier=original.modifiers[-1].name,index=0)
    if original.modifiers[0].type!='MASK':raise ValueError('Mask must precede bevel')
    g=original.users_collection[0]
    stone,border,dark,dry=[bpy.data.materials['桥石 · '+label] for label in ('鱼肚','浅黛','潮青','霜白')]
    mesh=Mesh()
    for s in (-1,1):
        out=Y*s
        for j in (-1,1):
            # Local x runs from the title to the end, z upwards. The old spiral
            # lay entirely proud of the plane. Bed the leaves in the stone.
            p=V((.916*j,SPAN+(1.445-.04+.116)*s,3.738))
            def at(x,z,r):return p+X*(j*x*.001)+Z*(z*.001)+out*(r*.001)
            def leaf(x,z,end,h,bend,width,high,mat):
                length=sqrt(end**2+h**2)
                u,w=end/length,h/length
                rows=[]
                for i in range(21):
                    t=i/20
                    v=sin(pi*t)**.8
                    row=[]
                    for k in range(13):
                        q=k/6-1
                        a=bend*sin(pi*t)+q*width*v*(.74+.56*t)
                        depth=-1+(high+1)*v*(1-.95*abs(q)**1.4)
                        row.append(at(x+t*end-a*w,z+t*h+a*u,depth))
                    rows.append(row)
                mesh.strip(rows[::s*j],mat,False,True)
            for k in (-1,1):
                leaf(0,-42,k*96,86,k*12,25,14,stone)
                leaf(0,-44,k*122,38,-k*12,20,12,stone)
                leaf(0,-50,k*123,2,-k*5,13,8,dry)
            leaf(0,-40,0,125,0,30,19,dry)
            for k in (-1,1):
                leaf(0,-54,k*62,74,0,16,18,dry)
                q=[at(k*(142+(.39+.61*i/48)*65*cos(i*TAU/48)),
                       -10+(26+.64*i)*sin(i*TAU/48),3) for i in range(49)]
                mesh.tube(q,[.004+.005*i/48 for i in range(49)],stone,8)
                leaf(k*223,-7,-k*88,68,-k*18,14,9,stone)
                if rev>=146:
                    # Roll the tendril ends into stone buds and bring a second
                    # return under each outer petal to tie the relief to its seat.
                    mesh.ball(q[0],(.011,.007,.009),stone,16,10)
                    mesh.ball(q[-1],(.009,.009,.009),stone,16,10)
                    leaf(k*152,-48,-k*133,-20,-k*11,8,8,stone)
                    leaf(k*125,69,-k*63,-24,-k*13,10,11,stone)
            if rev>=146:
                # Double quirk with a shallow horizontal hollow. Keep it below
                # the bead on the title, without clipping the original bevel.
                for rx,rz,d,r,mat in [(229,117,1,5,dark),(222,108,2,4,stone)]:
                    ring=[]
                    for a,b,o in [(1,1,0),(-1,1,pi/2),(-1,-1,pi),(1,-1,pi*1.5)]:
                        for i in range(9):
                            t=o+i*pi/16
                            ring.append(at((rx-37)*a+37*cos(t),(rz-37)*b+37*sin(t),d))
                    mesh.tube(ring+[ring[0]],r*.001,mat,8)
            mesh.ball(at(0,-54,3),(.024,.013,.017),border,18,10)
    ob=mesh.finish('听雨桥 · 合拢石莲纹',g)
    return dict(masked=removed,object=ob.name)


def wicker(sc,rev):
    rng=Random(43248)
    mats=[bpy.data.materials[m] for m in ('箍篾 · 老竹','箍篾 · 淡竹','竹篾','箬笠 · 箬叶')]
    def pt(a,t):
        r=.003+.372*t
        z=.191-.185*t**.894+.008*sin(3*a+1.1)*t*t+.009*t*sin(a*2)
        return CAP+V((r*cos(a),r*sin(a),z+.286*r*cos(a)-.053*r*sin(a)))
    # Same 72 seating points as the original rim. Interpolate on each chord.
    def seat(a,t):
        k=a*72/TAU
        i=int(k)
        return pt(TAU*i/72,t).lerp(pt(TAU*(i+1)/72,t),k-i)
    mesh=Mesh()
    # Narrow splints cross the outer basket ribs and then disappear under the rim.
    for i in range(144):
        a=i*TAU/144
        if i%4:
            t0=.32 if i%2 else .17
            ts=[t0+(1-t0)*k/42 for k in range(43)]
            path=[seat(a,t)+Z*(.0009+.00069*sin((t*22-4)*pi/3+i*pi)) for t in ts]
            mesh.tube(path,rng.uniform(.00075,.00145),rng.choices(mats,[2,1,4,2])[0],5)
    for j in range(8,43):
        t=(j+.3)/44
        row=[]
        for i in range(289):
            a=i*TAU/288
            h=.00132+.00127*cos(i*pi*.5+j*pi)+.00021*sin(5*a+j)
            row.append(seat(a,t)+Z*h)
        mesh.tube(row,rng.uniform(.00071,.00112),rng.choices(mats,[3,1,2,3])[0],5)
    # Compact lashing around each junction of the 36 bamboo ribs with the band.
    # Slightly darker wet lashings use the original foreground AOV setup.
    if rev>=148:
        wet=mats[0].copy()
        wet.name='箬笠 · 湿竹'
        bs=wet.node_tree.nodes.get('Principled BSDF')
        bs.inputs['Base Color'].default_value=(.061,.025,.009,1)
        bs.inputs['Roughness'].default_value=.247
        sheen=mats[2].copy()
        sheen.name='箬笠 · 雨珠'
        bs=sheen.node_tree.nodes.get('Principled BSDF')
        bs.inputs['Base Color'].default_value=(.068,.045,.024,1)
        bs.inputs['Coat Weight'].default_value=.76
        bs.inputs['Coat Roughness'].default_value=.104
        bs.inputs['Roughness'].default_value=.122
    for i in range(36):
        a=i*TAU/36
        x=(seat(a+.006,1)-seat(a-.006,1)).normalized()
        y=x.cross(Z).normalized()
        z=y.cross(x)
        if rev>=148:
            count=rng.choices([2,3,4,5],[2,10,4,1])[0]
            dye=rng.choices([mats[0],mats[2],wet],[6,4,3])[0]
            slope=rng.uniform(-.004,.004)
            width=rng.uniform(.00142,.00195)
            for j in range(count):
                c=seat(a,1)+x*(2*width*(j-.5*count)+rng.uniform(-.00064,.00064))
                points=[c+(x*slope+z*.0116)*cos(k*TAU/16)+y*.0121*sin(k*TAU/16) for k in range(17)]
                mesh.tube(points,width,dye,7)
            if rng.random()<.64:
                u=rng.random()
                p=seat(a+u*TAU/36,1)
                r=rng.uniform(.0014,.0044)
                mesh.ball(p-Z*(.0084+r),(r,r,r*1.39),sheen,12,8)
            continue
        for j in range(4):
            c=seat(a,1)+x*(.0048*(j-1.5))
            points=[c+(x*.0019+z*.012)*cos(k*TAU/16)+y*.0124*sin(k*TAU/16) for k in range(17)]
            mesh.tube(points,.00222,mats[2 if j!=1 else 0],7)
    return accompany(mesh,'纳篾与扎线')


def palms(sc,rev):
    """Shape the grip in the plane normal to the oar, lengths below in millimetres."""
    from .ferryman import PIN,GRIPS,staff
    source=sc.objects['摇橹 · 把手']
    pin=source.parent
    skin=bpy.data.materials['舟子 · 肤色']
    flesh=skin.copy()
    flesh.name='舟子 · 手背'
    shader=flesh.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(.243,.095,.049,1)
    shader.inputs['Roughness'].default_value=.553
    hand=Mesh()
    u=(staff(1)-PIN).normalized()
    v=X.cross(u).normalized()
    w=u.cross(v)
    def curve(row):
        # Round each bend, retaining separate PIP and DIP joints.
        for _ in range(2):
            row=[row[0]]+[(a.lerp(b,t),r*(1-t)+h*t) for (a,r),(b,h) in
                           zip(row,row[1:]) for t in (.284,.716)]+[row[-1]]
        path,widths=zip(*row)
        hand.tube(path,widths,flesh,12)
        hand.ball(path[-1],widths[-1],flesh,14,9)
    for sign,t in zip((-1,1),GRIPS):
        centre=staff(t)-PIN
        def local(x,y,z):
            return centre+(x*w-sign*y*u+z*v)*.001
        # Rounded metacarpal section expands towards the wrist.
        rows=[]
        for x,dy,z,ry,rz in [(19,-1,6,23,21),(31,-1,4,39,35),(40,0,4,43,42),
                (49,0,3,42,41),(58,2,1,39,38),(72,4,1,34,32),(83,6,1,32,30)]:
            rows.append([local(x,dy+ry*cos(i*TAU/38),z+rz*sin(i*TAU/38)) for i in range(38)])
        hand.strip(rows[::-sign],flesh,True,True)
        radius=(.036-(t-.411)/.529*.005)*1000
        for j,(y,r,end) in enumerate([(-31,8.2,167),(-12,9.9,196),(9,10.6,209),(30,10,199)]):
            row=[(local(53,y*.85,30),r*.72*.001),(local(39,y*.948,35),r*.001),
                 (local(23,y,40-j*.732),r*.001)]
            for a,dy,rise,f in [(84,0,.5,.96),(102,0,.2,.93),(113,.27,1.5,1.046),
                  (120,.4,.6,.98),(142,.9,.8,.88),(157,1,1.6,.97),(171,1.41,.3,.84),(end,1.8,.2,.79)]:
                if a>end:continue
                d=radius+r*f-1.03+rise
                angle=(a+.75*sin(j))*pi/180
                row.append((local(d*cos(angle),y+dy,d*sin(angle)),.001*r*f))
            curve(row)
            hand.ball(local(30,y*.99,39-j*.87),r*.00103,flesh,15,9)
        curve([(local(x,y,h),r*.001) for x,y,h,r in [
            (63,18,-5,20),(48,34,-19,19),(27,44,-34,15),(3,49,-45,13),
            (-17,48,-41,12),(-31,43,-34,10)]])
    source.name='摇橹 · 原把手'
    source.hide_render=True
    source.hide_set(True)
    ob=hand.finish('摇橹 · 把手',source.users_collection[0],center=False)
    ob.parent=pin
    return dict(source=source.name,object=ob.name,pivot=pin.name)
