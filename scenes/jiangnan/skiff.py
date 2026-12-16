"""Timber hull. Local +Y is the bow, Z=0 is calm water. All parts move on one pivot."""
from math import sin,cos,pi,sqrt
from random import Random
from meshkit import Mesh,V,X,Y,Z,TAU,attach
from palette import finish
from .blocks import stamp

HALF=3.06

def plank(t,f,s=1,inset=0):
    """Loft the strakes. The side narrows below water, ends rake toward the sheer."""
    at=abs(t)
    end=1. if t>=0 else .81
    rail=.462+(.398 if t>0 else .284)*at**3.28
    keel=-.316+.276*at**3
    z=keel+(rail-keel)*f
    beam=.902*(1.-.864*at**(2.48*end))**.802
    x=beam*(.583+.39*sqrt(max(f,.0))+.027*f)
    y=t*(HALF-.338*(1-f)*at**3)
    return V((s*(x-inset),y,z))


def row(k,rows,mat,smooth=False):
    i=len(k.v)
    k.strip(rows,mat,True,smooth)
    n=len(rows[0])
    k.face(tuple(range(i+n-1,i-1,-1)),mat)
    k.face(tuple(range(len(k.v)-n,len(k.v))),mat)


def palette(m):
    tones=[(.042,.019,.009),(.076,.032,.015),(.104,.047,.019),(.145,.063,.024)]
    m['plank']=[finish('捻缝 · 杉板'+str(i),c,.396) for i,c in enumerate(tones)]
    m['rail']=finish('桐油 · 亮边',(.318,.123,.037),.284)
    m['rib']=finish('舱骨 · 榆',(.133,.064,.028),.56)
    m['rivet']=finish('钉头 · 熟铜',(.247,.117,.043),.408,.591)
    m['pitch']=finish('沥青水线',(.018,.013,.011),.292)
    m['cleat']=finish('铜绿 · 缆桩',(.108,.149,.109),.311,.668)


def keel(g,m):
    rng=Random(583)
    boards,cap,fasten,deck=Mesh(),Mesh(),Mesh(),Mesh()
    n=56
    stops=[i*2/n-1 for i in range(n+1)]
    heights=[0,.124,.241,.387,.539,.703,.86,1.]
    # Closed ribbons, lapped slightly, a solid transom and lighter rubbing strake.
    for s in (-1,1):
        for j,(f,h) in enumerate(zip(heights,heights[1:])):
            mat=m['pitch'] if j<3 else m['plank'][[0,1,1,2,1,2,0][j]]
            rows=[]
            for t in stops:
                p=plank(t,f,s,-.004)-Z*.0008
                q=plank(t,h,s)
                rows.append([p,q,q-X*s*.046,p-X*s*.046][::s])
            row(boards,rows[::-1],mat)
        rows=[]
        for t in stops:
            p=plank(t,1,s)
            rows.append([p+X*(s*a)+Z*b for a,b in
                         [(.032,-.025),(.026,.035),(-.061,.038),(-.074,-.025)][::s]])
        row(cap,rows[::-1],m['plank'][3])
        for off,z,r,mat in [(.024,.037,.013,m['rail']),(.013,-.119,.018,m['rib']),
                              (.011,-.162,.009,m['rail']),(.006,-.35,.011,m['pitch'])]:
            cap.tube([plank(t,1,s)+X*(s*off)+Z*z for t in stops],r,mat,8)
        for t in stops[1::3]:
            p=plank(t,1,s)
            for dz,dx in ((-.055,0),(-.248,-.042)):
                fasten.ball(p+Z*dz+X*s*dx,(.014,.012,.012),m['rivet'],8,4)
            a=plank(t,.376,s,.059)
            b=p-X*(s*.064)-Z*.02
            cap.rod(a,b,.033,m['rib'],8)
    for side in [-1,1]:
        bands=[[plank(side,h,s) for s in (side,-side)] for h in heights]
        for j in range(len(bands)-1):
            a,b=bands[j:j+2]
            pts=[*a,*b[::-1]]
            stamp(boards,pts,-Y*(side*.043),m['plank'][2 if j%2 else 1])
        a,b=bands[-1]
        cap.block(((a+b)*.5)+Y*(.009*side),((a-b).length+.12,.127,.131),m['plank'][2])
        cap.rod(a+Z*.063+X*.042*side,b+Z*.063-X*.042*side,.023,m['rail'],10)
        for s in (-1,1):
            fasten.tube([plank(side,h,s)+Y*.015*side for h in heights],.024,m['cleat'],10)
    row(boards,[[plank(t,0,-1)-Z*.024,plank(t,0,-1),plank(t,0),plank(t,0)-Z*.024]
                for t in stops],m['pitch'])
    # Floorboards define a footwell. Short lifts at both ends double as rowing benches.
    for i in range(29):
        y0,y1=[-2.667+k*.184 for k in (i,i+1)]
        z=.118 if i in range(4,24) else .422
        w0=plank(y0/HALF,.73 if z>.4 else .56).x-.074
        w1=plank(y1/HALF,.73 if z>.4 else .56).x-.074
        stamp(deck,[(-w0,y0,z),(w0,y0,z),(w1,y1-.003,z),(-w1,y1-.003,z)],Z*.038,rng.choice(m['plank'][1:]))
    for y,z in [(-1.91,.418),(-.89,.329),(.346,.33),(1.742,.416)]:
        width=plank(y/HALF,.87).x
        deck.block((0,y,z),(2*width-.067,.234,.062),m['rib'])
        for s in (-1,1):
            x=s*(width-.14)
            deck.block((x,y,(.138+z)*.5),(.053,.139,z-.138),m['plank'][1])
            fasten.ball((x,y,z+.031),.011,m['rivet'],8,4)
    boards.finish('篷船 · 七列搭接船板',g,.003)
    cap.finish('篷船 · 舷边、首尾板与舱骨',g,.0062)
    deck.finish('篷船 · 脚板与横凳',g,.0047)
    fasten.finish('篷船 · 铆钉与包头',g)


# Start, end, crown above sill, beam inset, black tar colour.
SHELTERS=((-1.742,-.493,1.008,.077,0),(-.548,.361,.935,.138,2),(.298,1.099,1.112,.038,1))


def arch(y,a,rise,inset,p=0):
    t=y/HALF
    sill=plank(t,1)
    radius=sill.x-inset
    return V(((radius+p)*cos(a),y,sill.z+.015+(rise+p)*sin(a)**.954))


def shelter(g,m):
    m['wicker']=finish('篾毡 · 内衬',(.267,.143,.041),.703)
    m['joint']=finish('箍篾 · 淡竹',(.431,.234,.091),.546)
    m['reed']=finish('箍篾 · 老竹',(.149,.062,.014),.437)
    tar=[finish('乌篷 · 油篾'+str(j),c,.468) for j,c in enumerate(
        [(.021,.023,.022),(.031,.032,.028),(.043,.041,.036)])]
    m['tar']=tar
    for no,(a,b,rise,inset,color) in enumerate(SHELTERS):
        k,batten,tie=Mesh(),Mesh(),Mesh()
        for j in range(2):
            y0=a if j==0 else b
            # A bent bamboo hoop with an inset reed lining and dark exterior return.
            def arc(y,offset=0,n=48):
                return [arch(y,pi*i/n,rise,inset,offset) for i in range(n+1)]
            k.strip([arc(y0,-.024),arc(y0)],m['reed'])
            batten.tube(arc(y0,.002),.031,m['reed'],10)
            batten.tube(arc(y0,.029),.006,m['joint'],7)
            batten.tube(arc(y0,-.03),.008,m['joint'],7)
        pickets=[a+(b-a)*i/30 for i in range(31)]
        for offset,mat in [(0,tar[color]),(-.023,m['wicker'])]:
            rows=[arc(y,offset-.0036*sin(pi*i/5)**2) for i,y in enumerate(pickets)]
            k.strip(rows[::-1] if offset==0 else rows,mat,False,True)
        # Narrow lacing runs alongside paired hoops. Raise the leading mat above the middle.
        for j in range(1,4):
            y=a+(b-a)*j/4
            batten.tube(arc(y,.005),.0133,m['reed'],8)
            batten.tube(arc(y+.022,.006),.0069,tar[1],7)
            batten.tube(arc(y,-.025),.0135,m['reed'],7)
        for i in range(35):
            angle=pi*i/34
            if not i%3:
                batten.tube([arch(y,angle,rise,inset,-.023) for y in pickets],.0063,m['joint'],5)
            if i in (0,1,33,34,7,27):
                batten.tube([arch(y,angle,rise,inset,.005) for y in pickets],
                            .017 if i in (0,34) else .007,m['reed'],7)
            if i%2==0:
                for u in [a,b]:
                    v=angle-.012 if i else angle
                    w=angle+.012 if i!=34 else angle
                    p=arch(u,v,rise,inset,.028)
                    q=arch(u,w,rise,inset,.028)
                    tie.rod(p,q,.009,m['joint'],6)
        for s in (-1,1):
            for y in [a+.07,b-.07]:
                p=plank(y/HALF,1,s,.02)
                q=arch(y,.111 if s>0 else pi-.111,rise,inset,.012)
                for yoff in (-.012,.012):
                    tie.rod(p+Y*yoff,q-Y*yoff,.009,m['rope'],6)
        name=('艄','中','艏')[no]+'篷 · '
        k.finish(name+'黑油篾席与里衬',g)
        batten.finish(name+'弯弓与压边',g)
        tie.finish(name+'缀绳',g)
