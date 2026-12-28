"""Portrait in face-local metres. Original painted clay sections, hair and goldwork."""
from math import pi, sin, cos, sqrt, exp
from .form import (V, X, Y, Z, TAU, ts, angles, Clay, blend, ramp, INK, LIP, SKIN, BLUSH,
                   GOLD, HONEY, LIGHT, JADE, RUBY, RED)
from .pose import FACE_SPACE, DROPS

# Horizontal sections through the head in mm. Front faces -Y. The same
# analytic surface carries the ink strokes and polychrome, including in profile.
PROFILES = [
    (-112,-54,3,-51), (-109,-67,20,-37),(-101,-77,35,-15),
    (-91,-81,47,5),(-78,-83,57,23),(-67,-85,64,38),
    (-50,-85,72,56),(-31,-84,78,80),(-15,-83,81,94),
    (2,-82,80,103),(20,-85,81,108),(39,-85,83,109),
    (61,-82,84,105),(80,-74,80,94),(99,-54,68,80),
    (114,-23,46,55),(121,8,4,14)
]


def section(z):
    j = 0
    while j<len(PROFILES)-2 and PROFILES[j+1][0]<z:
        j += 1
    a,b=PROFILES[j:j+2]
    c,d=PROFILES[max(0,j-1)],PROFILES[min(len(PROFILES)-1,j+2)]
    h = b[0]-a[0]
    t = (z-a[0])/h
    def column(k):
        u = (b[k]-c[k])*h/(b[0]-c[0])
        v = (d[k]-a[k])*h/(d[0]-a[0])
        return a[k]+(b[k]-a[k])*ramp(t)+t*(1-t)*((1-t)*u-t*v)
    return column(1), column(2), column(3)


def detail(x,z):
    x = abs(x)
    def bump(a,b,u,v):
        return exp(-((x-a)/u)**2-((z-b)/v)**2)
    v = -3.7*bump(30,17,22,12)+4.6*bump(33,4,22,12)
    v -= 10.4*bump(0,-10,12.4,31)+13.1*bump(0,-26.2,12.5,11.6)
    v -= 7.25*bump(12.3,-30,7.1,6.7)
    v += 1.8*bump(7,-34,4.5,3.5)+1.12*bump(16,-29,4.,6.3)
    v -= 4.8*bump(45,-21,26,21)+3.9*bump(0,-58,21,12)
    v += 2.6*bump(0,-71,21,7)+1.5*bump(45,33,17,12)
    v -= 2.2*bump(4,-46,4.4,7.5)+3.6*bump(0,-89,25,18)
    v -= 2.7*bump(34,1.6,15,5.4)+.92*bump(31,-6,19,3.5)
    v += 1.35*bump(40,-66,15,19)-1.65*bump(22,-82,14,17)
    return v


def front(x,z,h=0.):
    y0,r,y1=section(z)
    w = sqrt(max(0.,1.-(x/r)**2))
    y = (y0+y1-(y1-y0)*w)*.5+w*detail(x,z)-h
    return V((x,y,z))*.001


def face():
    skull = Clay('Face','body',FACE_SPACE)
    rings,dyes = [],[]
    for t in ts(158):
        z = -112.+233.*t
        a,b,c = section(z)
        ring, tones = [],[]
        for ang in angles(168):
            x = b*sin(ang)
            w = cos(ang)
            y = (a+c-(c-a)*w)*.5+max(0,w)*detail(x,z)
            ring.append(V((x,y,z))*.001)
            cheek = exp(-((abs(x)-47)/22)**2-((z+22)/15)**2)
            eye = exp(-((abs(x)-37)/19)**2-((z-3)/9)**2)
            nose = exp(-(x/15)**2-((z+29)/12)**2)
            tone=blend(SKIN,BLUSH,max(0.,w)*(.77*cheek+.45*eye+.5*nose))
            tones.append(tone)
        rings.append(ring)
        dyes.append(tones)
    skull.sheet(rings,lambda j,i:dyes[j][i],loop=True,caps=True)
    for s in (-1,1):
        skull.oval((s*.079,.002,-.019),(.013,.016,.031),'e89f7e',n=21,k=16)
        skull.oval((s*.085,-.008,-.019),(.005,.005,.016),'c97356',n=14,k=12)
        skull.stroke([(s*.080,-.012,-.030),(s*.087,-.014,-.025),(s*.086,-.013,-.01),(s*.079,-.012,-.009)],
                     [.0005,.0017,.002,.0004],SKIN)
    return skull


def expression():
    marks = Clay('Face','ink',FACE_SPACE)
    for s in (-1,1):
        # Ink lies on the sculpted lid. Tiny negative space between strokes.
        p = ts(48)
        line = [front(s*(14+40*t), -1+4.9*t-(4.6+.24*s)*sin(t*pi),.77) for t in p]
        marks.pipe(line,[.00031+.00148*sin(t*pi)**.67 for t in p],INK,n=10)
        marks.pipe([front(s*(16+34*t),1.2+5.3*t+.17*sin(t*pi),.4) for t in p],
                   [.00006+.00049*sin(t*pi)**.71 for t in p],'bb6a50',n=8)
        for j in range(4):
            x = 47+j*1.55
            z = .21+j*.87
            marks.stroke([front(x*s,z,.84), front((x+1.9)*s,z+.46,1.3),
                        front((x+3.3)*s,z+1.5+j*.53,.92)], [.00076,.00052,.00011],INK,n=6)
        brow = [front(s*(12+47*t),17.7+9.1*sin(pi*t**1.18)-2.2*t+s*.71*t,.86) for t in p]
        marks.pipe(brow,[(.00029+.00293*sin(pi*t)**.62*(1.45-t),.00094) for t in p],
                   '3e2120',n=12,axis=Z)
        marks.pipe([front(s*(4.3+9.6*t),-35.7+1.53*t+1.8*sin(t*pi),.49) for t in p],
                   [.0001+.00072*sin(pi*t) for t in p],'aa5e4a',n=7)
    # Bow-shaped vermilion lips and a thinner, continuous shadow along the mouth.
    rows = []
    for j,v in enumerate(ts(14)):
        row = []
        for t in ts(64):
            x = 40*t-20
            q = sin(t*pi)**.68
            line = -58+3.6*(x/20)**2
            lower = -6.*q
            upper = q*(4.+2.*exp(-((abs(x)-6)/4.8)**2))
            z = line + (2*v-1)*(upper if v>.5 else -lower)
            h = (.12+q*(.35+1.77*abs(sin(2*pi*v))**.7))
            row.append(front(x,z,h))
        rows.append(row)
    marks.sheet(rows,lambda j,i:blend('d84230','8a171e',j/14))
    marks.pipe([front(40*t-20,-58+3.6*(2*t-1)**2,.65) for t in ts(64)],
               [.00016+.00062*sin(pi*t)**.78 for t in ts(64)],'661120')
    # Three painted petals on the brow and two gilt seed dots.
    for s in (-1,0,1):
        marks.stroke([front(0,28,.55),front(5*s,35+2*(s==0),.82),front(7*s,38+7*(s==0),.54)],
                     [.0006,.002-.00035*abs(s),.00011],LIP)
    for s in (-1,1):
        marks.oval(front(s*9,31,1),.00111,LIGHT,'gold')
    return marks


def coiffure():
    hair = Clay('Face','ink',FACE_SPACE)
    # Feathered widow's peak, curved temples and swept-back ridges.
    def lock(a,t,height=0.):
        shape = abs(sin(a*.5))
        z = 57.+10*sin(4*a)**2-123.*ramp((shape-.34)/.51)
        if cos(a)<-.4:
            z += 10.*sin(4*a)
        z += (120.-z)*t
        a += (.17*sin(a)+.044*sin(6*a)+.06)*sin(1.6*pi*t)
        u,r,v = section(z)
        d = 2.4+(12.+4.*cos(a*3.))*sin(t*pi)**.57+height
        x = (r+d)*sin(a)
        y = (u+v)*.5-((v-u)*.5+d)*cos(a)
        return V((x,y,z+13*t))*.001
    rings = [[lock(a,t) for a in angles(108)] for t in ts(32)]
    hair.sheet(rings,lambda j,i:blend('160f1c','3f2931',.34+.24*sin(27*TAU*i/108)),loop=True)
    for j,a in enumerate(angles(103)):
        a += .013*sin(j*15.2)
        start = .027+.022*cos(j*5.3)
        path = [lock(a,start+(1.-start)*t,.59) for t in ts(24)]
        hair.pipe(path,[.000065+(.00041+.00025*sin(j*3.7))*sin(t*pi)**.61 for t in ts(24)],
                  '503132' if j%4==0 else '2a1920',n=5)
    for s in (-1,1):
        hair.stroke([(.049*s,-.073,.060),(.078*s,-.042,.033),(.08*s,-.032,.001),
                     (.076*s,-.038,-.016),(.071*s,-.039,-.012)],
                    [.004,.008,.004,.002,.00021],'20151b')
        hair.stroke([(.075*s,.013,.029),(.078*s,.036,-.051),(.09*s,.069,-.087),
                     (.098*s,.088,-.127),(.080*s,.098,-.155)],
                    [.009,.009,.005,.0025,.00024],INK)
    # Coils wrap a tall double loop, following the updo instead of a sphere stack.
    hair.oval((0,.035,.147),(.058,.046,.083),'25151d',n=36,k=30)
    for j in range(22):
        a = TAU*j/22
        path = []
        for t in ts(33):
            r = .027+.024*sin(pi*t)**.87-.005*cos(2*pi*t)
            phi = a+t*2.1
            path.append(V((r*cos(phi),.009+.045*t+r*.75*sin(phi),.101+.112*t)))
        hair.pipe(path,[.008+.003*sin(pi*t) for t in ts(33)],
                  '342129' if j%4==0 else '1e131d',n=8)
    for s in (-1,1):
        for j in range(4):
            pts = []
            for t in ts(22):
                a = pi*(.13+1.6*t)
                pts.append(V((s*(.031+.031*cos(a)),.014+j*.008+.013*cos(a),
                              .16+.056*sin(a)+.006*j)))
            hair.pipe(pts,.010-.0007*j,'271722',n=10)
    return hair


def ornament():
    gems = Clay('Face','gold',FACE_SPACE)
    # Curved lotus comb, coral seed on a chased surround.
    def band(t,z):
        a = t*1.36
        return V((.092*sin(a),.004-.101*cos(a),z+.023*t*t))
    for j in range(3):
        gems.pipe([band(2*t-1,.070+j*.003) for t in ts(48)],
                  .0018 if j!=1 else .002,GOLD if j!=1 else RUBY)
    for j in range(19):
        gems.oval(band(j/9-1,.067),.00197,LIGHT,'stone',n=8,k=6)
    for j in range(-3,4):
        t = j/3.
        cen = band(t,.076)
        u = V((cos(t*1.36),sin(t*1.36),0))
        d = V((sin(t*1.36),-cos(t*1.36),0))
        for k in (-1,0,1):
            p = []
            for v in ts(14):
                rad = (.012 if k==0 else .0075)*sin(pi*v)**.85
                h = (.047 if k==0 else .029)*v*(1.-.37*t*t)
                q = cen + Z*h+u*(k*v*.018+t*.011*v)+d*(.006*sin(pi*v)-.015*v*v+.004)
                p.append([q+u*(rad*(2*s-1))+d*(.003*sin(s*pi)*sin(v*pi)) for s in ts(6)])
            gems.sheet(p, JADE if k or j%2 else RED,'stone')
            for idx in (0,-1):
                gems.pipe([row[idx] for row in p],.00115,GOLD,n=6)
            gems.oval(p[-1][3],.0019,LIGHT,n=9,k=6)
    for s in (-1,1):
        gems.bone='Face'
        side='R' if s<0 else 'L'
        gems.stroke([(.036*s,.003,.137),(.088*s,.019,.148),(.142*s,.026,.163)],
                    [.003,.002,.0018],GOLD)
        for j in range(6):
            a = TAU*j/6
            gems.oval((s*(.111+.011*cos(a)),.014,.156+.011*sin(a)),
                      (.0063,.0045,.0068),LIGHT,n=12,k=9)
        gems.oval((.111*s,.009,.156),.0067,RED,'stone')
        for j in (0,1):
            gems.bone=('CombOuter.' if j==0 else 'CombInner.')+side
            anchor=DROPS[gems.bone]
            cx=anchor.x
            gems.pipe([anchor,(cx,.018,.146),(cx,.018,.156-(9-3*j)*.0063)],.00105,HONEY,n=6)
            for i in range(9-3*j):
                gems.oval((cx,.018,.155-i*.0063),.00235,HONEY if i%2==0 else LIGHT,n=7,k=5)
            gems.oval((cx,.018,.156-(9-3*j)*.0063),(.004,.004,.008),JADE,'stone')
        gems.bone='Face'
        ear = DROPS['Ear.'+side]
        gems.oval(ear,.006,GOLD)
        gems.oval(ear-.005*Y,.004,RED,'stone')
        gems.bone='Ear.'+side
        gems.ring(ear+V((s*.005,.0,-.022)),.011*X-.007*s*Y,.019*Z,.0016,GOLD,sections=26)
        gems.pipe([ear+V((s*.005,0,-.040)), ear+V((s*.015,0,-.066))],.00115,HONEY,n=6)
        for j in range(4):
            gems.oval(ear+V((s*(.006+.002*j),0,-.043-j*.005)),.0025,LIGHT,n=8,k=6)
        gems.oval(ear+V((s*.014,.0,-.065)),(.0045,.0045,.008),JADE,'stone')
    gems.bone='Face'
    for j in range(3):
        gems.ring((0,.019,.113+j*.004),.064*X,.055*Y,.0025,GOLD if j!=1 else RUBY,sections=54)
    return gems


def portrait(group, materials, rig, root):
    for name, builder in (('脸',face),('眉眼与唇',expression),('双环髻',coiffure),('花钿与耳坠',ornament)):
        builder().finish(group,'持莲 · '+name,materials,rig,root)
