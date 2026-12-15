"""Hip support, with fan rafters at the corners of both eaves."""
from meshkit import bpy, Mesh, group, V, Z, X, Y
from roof import Pitch
from carpentry import HALL, ties, bay
from elevation import repeat

def woodwork(m):
    g=group('15 · 昂与翼角')
    support=Mesh()
    for s in (-1,1):
        support.block((s*1.954,-15.58,21.375),(.247,1.64,.646),m['wood'])
        support.block((s*1.954,-16.137,22.311),(.204,.222,1.298),m['lapis'])
    support.finish('匾额 · 托架与吊木',g,.012)
    span=61.85
    w=span/11
    y,z=-14.825,24.32
    ties(g,m,span,y,z)
    bay(g,m,xc=-5*w,w=w,y=y,z=z,tag='上层 · 西端',right=False,detail=False)
    repeat(g,lambda:bay(g,m,w=w,y=y,z=z,tag='上层',right=False,detail=False),[i*w for i in range(-4,5)])
    bay(g,m,xc=5*w,w=w,y=y,z=z,tag='上层 · 东端',detail=False)
    for level,pitch,ext,step in [('上',Pitch(34.875,18.775,24.32,9.38),3.95,61.85/220),
                                 ('下',Pitch(),3.82,68/220)]:
        frame,trim=Mesh(),Mesh()
        for i in range(4):
            p=Pitch(pitch.w,pitch.d,pitch.h,pitch.rise,i)
            if i:
                # Side eaves use simplified ends. Their centres remain visible from the bridge.
                count=round((p.length-ext*1.85)*2/step)
                for k in range(count):
                    u=((k+.5)*2/count-1)*(p.length-ext*1.85)
                    b=p.pt(u,0,-.461)
                    frame.rod(p.pt(u,2.336,-.74),b,.114,m['green'],7)
                    trim.rod(b,b+p.out*.049,.082,m['brass'],9)
            for sign in (-1,1):
                # Half of the fanned field occupies each side of the diagonal.
                origin=p.pt(sign*(p.length-ext),ext,-1.54)
                stop=p.length-ext*1.85
                N=round(ext*1.85/step)
                for j in range(N):
                    s=stop+(p.length-stop)*(j+.5)/N
                    a=origin.lerp(p.pt(sign*stop,ext,-1.286),((N-j)/N)**1.42)
                    b=p.pt(sign*s,.022,-.466)
                    frame.rod(a,b,(.092,.122),m['green'],9)
                    trim.rod(b,b+p.out*.055,.119,m['lapis'],10)
                    trim.rod(b+p.out*.055,b+p.out*.076,.074,m['brass'],10)
                # Carry the collar purlin into the angle.
                beam=[p.pt(sign*(stop+(p.length-1.6-stop)*j/16),1.6,-.783) for j in range(17)]
                frame.tube(beam,.165,m['jade'],9)
                for j in range(7):
                    s=sign*(stop+(p.length-ext-stop)*j/6)
                    q=p.pt(s,ext,-1.327)
                    r=p.pt(s,1.6,-.818)
                    frame.rod(q,r,.163,m['lapis'],4,smooth=False)
                    trim.rod(r,r+p.out*.126,.145,m['cinnabar'],4,smooth=False)
                if i%2: continue
                # Angle timber follows the upsweep. A large bearing at the head of the shaft.
                diagonal=(p.out+p.along*sign).normalized()
                pts=[p.pt(sign*(p.length-v),v,-.761-.117*v) for v in [ext*(1-j/20)-.12 for j in range(21)]]
                frame.tube(pts,[.273-.075*j/20 for j in range(21)],m['wood'],8)
                frame.tube([q-Z*.184 for q in pts],.083,m['jade'],8)
                target=pts[-1]
                trim.rod(target,target+diagonal*.287,(.223,.182),m['honey'],10)
                trim.ball(target+diagonal*.3,(.105,.105,.142),m['brass'])
                q=pts[0]
                frame.block(q-Z*.332,(.876,.876,.652),m['lapis'])
                frame.block(q-Z*.643,(.974,.974,.124),m['brass'])
        frame.finish(level+'檐 · 角梁与扇椽',g)
        trim.finish(level+'檐 · 封头',g)
