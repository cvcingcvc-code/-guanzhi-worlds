"""Mid-distance gables with exposed glazed courses and wind-scoured snow caps."""
from meshkit import bpy, Mesh, group, V, Z, X, Y, TAU, sin, cos, pi
from mathutils import noise
from roof import Pitch
from gatehouse import pieces
from carpentry import BAY, bay
from palette import finish
from joinery import doors
from tablet import tablet
from crest import procession, dragon

def pitch_mesh(g,m,p,salt,upper):
    r=.66
    w,d=p.w,p.d
    h=p.h
    gauge=.285
    cover,pottery=Mesh(),Mesh()
    n=round(p.length/gauge)*2
    ds=p.length*2/n
    side=p.side%2
    def end(s):
        if upper and not side and abs(s)<=p.w-.48*p.d: return p.d
        v=min((.48 if upper else .4)*p.d,p.length-abs(s))
        return max(.04,v+.025)
    # Corners use a triangular layout. A full independent vertical row
    # at either end of the gable keeps the snow out of the bargeboards.
    nc=round(p.d*(4 if upper else 2))
    phase=p.side*12.473+salt
    last=False
    rows=[]
    for j in range(n*5+1):
        s=-p.length+ds*j/5
        high=end(s)
        gate=high>.8*p.d
        if gate!=last and rows:
            cover.strip(rows,m['snow'],smooth=True)
            rows=[]
        last=gate
        crest=(.5+.5*cos(j*TAU/5))**1.64
        edge=max(.039,.064+.114*sin(s*.931+salt)+.178*noise.noise((s*2,4,salt)))
        col=[]
        for k in range(nc+1):
            v=(high+edge)*k/nc-edge
            u=max(0,v/d)
            # Broad lee drifts alternate with small scoured saddles.
            # The threshold works on a wind field, independently of the rib period.
            macro=noise.noise((s*.294,v*.314,phase+11.37))
            grain=noise.noise((s*1.598,v*2.414,phase))
            shelter=.129*sin(s*.972+phase)+.219*macro+.081*grain
            limit=.897+shelter+.126*cos(.514*s-.455*v)
            drift=min(1,max(0,.48+5.8*(limit-u)))
            surface=.144+.037*macro+.029*grain+.012*sin(s*6.12+v*.63)
            surface-=.035*abs(s/p.length)**5
            lip=min(1,((v+edge)*4.718)**.58)
            z=.028+.078*crest+(surface-.066*crest)*lip-.174*(1-drift)
            col.append(p.pt(s,v,z))
        rows.append(col[::-1])
    cover.strip(rows,m['snow'],smooth=True)
    label='歇山' if upper else '腰檐'
    cover.finish(label+' · 风蚀雪层',g)
    for i in range(n+1):
        s=-p.length+i*ds
        v=end(s)
        strips=[]
        for j in range(max(2,round(v/.421))+1):
            t=(v+.159)*j/max(2,round(v/.421))-.159
            strips.append([p.pt(s+dx*ds,t,dz) for dx,dz in [
                (-.51,.016),(-.3,.054),(-.189,.117),(0,.138),(.189,.117),(.3,.054),(.51,.016)]])
        pottery.strip(strips,m['ochre' if i%9 in (1,5) else 'honey'],smooth=True)
        q=p.pt(s,-.157,.042)
        pottery.rod(q-.018*p.out,q+.033*p.out,.088,m['honey'],9)
        pottery.rod(q+.033*p.out,q+.044*p.out,.053,m['topaz'],8)
        if i<n:
            pottery.strip([[p.pt(s+ds*u,t,z) for u,z in [(0,.061),(.5,-.067),(1,.061)]]
                           for t in (-.116,.026)],m['ochre'])
    pottery.finish(label+' · 滴水与琉璃瓦',g)

def canopy(g,m,a,b,height,base,salt):
    ratio=height/26.92
    ridge,beasts,barge=Mesh(),Mesh(),Mesh()
    for upper in (True,False):
        w=a*.5+(.875 if upper else 3.82)*ratio
        d=b*.5+(.875 if upper else 3.82)*ratio
        h=base+(16.22 if upper else 10.03)*ratio
        rise=ratio*(9.38 if upper else 12.43)
        wing=min(2.04,rise*.235)
        for side in range(4):
            p=Pitch(w,d,h,rise,side,wing=wing)
            pitch_mesh(g,m,p,salt+(.7 if upper else 0),upper)
            if side%2==0: continue
            for s in (-1,1):
                def diag(v):
                    return p.pt(s*(d-v),v,.151+.314*max(0,1-v/1.34)**2)
                pts=[diag((d*(.48 if upper else .4)+.124)*i/19-.124) for i in range(20)]
                for rad,z,mat in [(.183,-.039,'ochre'),(.105,.138,'honey'),(.061,.224,'snow')]:
                    ridge.tube([q+Z*z for q in pts],rad,m[mat],7)
                for i in range(5):
                    u=.291+.366*i
                    procession(beasts,m,diag(u)+Z*.216,(p.out+p.along*s).normalized(),i,.821 if i==0 else .655)
                if upper:
                    top=[p.pt(s*max(.0,d-v),.48*d,rise*((v/d)**1.61-.48**1.61)+.11) for v in
                         [(.48+.52*j/15)*d for j in range(16)]]
                    ridge.tube(top,.146,m['honey'],7)
                    ridge.tube([c+Z*.112 for c in top],.067,m['snow'],7)
                    for i in range(9):
                        a1=i*.52*d/9
                        bottom=p.pt(s*a1,.48*d)
                        end=bottom+Z*max(0,rise*((1-a1/d)**1.61-.48**1.61))
                        if (end-bottom).length>.05:
                            barge.rod(bottom,end,.071,m['jade'],6)
                            barge.rod(bottom+Z*.106,end-Z*.037,.041,m['gold'],6)
            if upper:
                pos=V(((w-.48*d)*(1 if side==1 else -1),0,h+rise))
                # Scale the original finial down independently from the slope.
                tmp=Mesh()
                dragon(tmp,m,V((0,0,0)),1 if side==1 else -1)
                tmp.v=[tuple(pos+V(v)*.566) for v in tmp.v]
                tmp.finish('行龙 · 门楼',g)
        if upper:
            mid=w-.48*d
            ridge.block((0,0,h+rise+.154),(2*mid,.415,.49),m['ochre'])
            ridge.rod((-mid,0,h+rise+.424),(mid,0,h+rise+.424),.141,m['honey'],10)
            ridge.rod((-mid,0,h+rise+.527),(mid,0,h+rise+.527),.081,m['snow'],9)
    ridge.finish('歇山 · 垂脊分带',g)
    beasts.finish('歇山 · 脊兽',g)
    barge.finish('博风板与山花',g)

def towers(m):
    g=group('18 · 雁翼与两阙')
    for title,X0,Y0,a,b,height,base,N,inscription in [
        ('阙门',0,-156,38,15,15.15,8.68,7,None),
        ('雁翼楼',67,-156,18,14,14.3,8.85,5,'雁翼樓'),
        ('前阙',66,-204,16,14,15.2,8.5,5,'棲雲閣')]:
        centers=[(x,Y0,0) for x in ([-X0,X0] if X0 else [0])]
        for o in list(bpy.context.scene.objects):
            if not o.name.startswith(title+' · '): continue
            if any(key in o.name for key in ['瓦当与椽端','脊线与吻兽','匾额留位']):
                o.hide_render=o.hide_viewport=True
            if '屋坡' in o.name: o.data.materials[0]=m['earth']
        pieces(g,lambda:canopy(g,m,a,b,height,base,.031*Y0+1.45*X0),centers,(1,1,1))
        ratio=height/26.92
        for upper in (False,True):
            if not upper and not X0: continue
            width=a-(6.15*ratio if upper else 0)
            span=width/N
            y=Y0-b/2+(3.075*ratio if upper else 0)-.148
            z=base+(16.22 if upper else 10.03)*ratio
            places=[(x+(j-(N-1)/2)*span,y,z) for x,_,_ in centers for j in range(N)]
            pieces(g,lambda:bay(g,m,y=0,z=0,tag=title+'彩梁',right=False,detail=False),
                   places,(span/BAY,ratio,ratio))
        if not X0: continue
        delta=(a-5*ratio)/N
        local=dict(m,paper=finish('暮纱 · '+title,(.142,.134,.089),.76))
        positions=[(x+(j-(N-1)/2)*delta,Y0-b*.5+2.5*ratio-.316+15.81*ratio,base-8.1*ratio)
                   for x,_,_ in centers for j in range(N)]
        pieces(g,lambda:doors(g,local,window=True,detail=False,tag=title+'扇'),positions,(delta/BAY,ratio,ratio))
        for x,_,_ in centers:
            tablet(g,m,inscription,x,Y0-b*.5+ratio*1.732,base+13.22*ratio,.513)

def distant_snow(m):
    nodes=m['powder'].node_tree.nodes
    # Only the S05 background libraries still use powder. Bring the
    # distant glaze values closer to the real tile sample, restrain contrast.
    nodes['Math.010'].inputs[1].default_value=.054
    nodes['Math.008'].inputs[0].default_value=.321
    nodes['Noise Texture'].inputs['Scale'].default_value=.164
    stops=nodes['Color Ramp'].color_ramp.elements
    stops[0].position=.403
    stops[1].position=.582
    nodes['Mix (Legacy)'].inputs[1].default_value=(.206,.077,.016,1)
    nodes['Mix (Legacy)'].inputs[2].default_value=(.39,.162,.037,1)
    nodes['Bump'].inputs['Strength'].default_value=.327
    # Vary the snow in the S05 distance instances via world coordinates.
    for mat in ['topaz','honey','ochre']:
        bs=m[mat].node_tree.nodes.get('Principled BSDF')
        base=bs.inputs['Base Color'].default_value
        base[0]*=.776
        base[1]*=.819
        base[2]*=1.152
