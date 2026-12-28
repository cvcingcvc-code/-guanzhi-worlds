"""A bent-neck lute. Four free strings, a carved back and a playing right hand."""
from math import sin,cos,pi
from scipy.interpolate import PchipInterpolator

from .dance import SIDES
from .dress import flower
from .paint import (V,X,Y,Z, TAU,angles,ts,blend,shape_keys,
                    INK,HAIR,SKIN,PEACH,BROWN,RUST,RED,PEARL,
                    LAPIS,GOLD,SUN)


# The front is flat. Width is greatest near the bridge, the back a shallow bowl.
PROFILE=[(-.448,.012,.009),(-.438,.057,.032),(-.407,.106,.063),
         (-.337,.148,.083),(-.251,.159,.095),(-.177,.146,.088),
         (-.123,.122,.071),(-.052,.089,.059),(.0,.064,.048),
         (.061,.044,.043),(.135,.032,.036),(.261,.025,.034),(.306,.024,.032),
         (.349,.023,.028)]
BOWL=PchipInterpolator([x for x,w,b in PROFILE],[(w,b) for x,w,b in PROFILE])


def front(t,v,margin=.0):
    x=-.448+.797*t
    w,b=BOWL(x)
    return V((x,-.011-margin,w*v))


def build_body(k):
    q=ts(74)
    rows=[[front(t,u*2.-1) for u in ts(18)] for t in q]
    k.sheet(rows,lambda j,i:blend('b86235','f3bf68',.66+.11*cos(2.27*j+.11*i)+.19*sin(i*.29)))
    def back(t,v):
        c=front(t,v)
        return c+Y*(.028+BOWL(c.x)[1]*(1.-v*v)**.69)
    # Seven pieces of wood curve from the join to the bowl rim.
    rows=[]
    for t in q:
        rows.append([front(t,-1.)]+[back(t,2.*u-1.) for u in ts(36)]+[front(t,1.)])
    k.sheet(rows,lambda j,i:blend('45272b','9d4333',.54+.39*cos(i*1.218)),
            loop=True,caps=True)
    # The flat side of the closing edge lies on the soundboard. Offset the
    # coloured soundboard slightly to avoid competing triangles in the same plane.
    for j in range(len(q)*19):
        k.points[j]=tuple(V(k.points[j])+k.space.to_3x3()@V((0,-.00027,0)))
    for s,_ in SIDES:
        for v,rad,col,high in ((1.,.007,INK,0.),(.97,.0057,GOLD,.003),
                               (.922,.0022,RUST,.002),(.887,.0016,SUN,.003)):
            k.pipe([front(t,v*s,high) for t in q],rad,col,'ink',n=6)
        for v in (.0,.33,.656,.918):
            k.pipe([back(t,s*v) for t in q],.0021,INK,'ink',n=6)
        # Carved soundholes and a lotus scroll to either side of the strings.
        arc=[(-.286+.083*t,-.0133,s*(.083+.018*sin(pi*t))) for t in ts(18)]
        k.pipe(arc,[.0011+.0079*sin(pi*t)**.71 for t in ts(18)],BROWN,'ink',n=7)
        k.pipe([V(a)-.002*Y for a in arc],[.0004+.0057*sin(pi*t) for t in ts(18)],HAIR,'ink',n=6)
        flower(k,(-.149,-.0143,s*.073),X,Z,.032,LAPIS,GOLD)
        path=[(-.28,-.016,s*.114),(-.222,-.016,s*.115),(-.176,-.016,s*.083),
              (-.171,-.016,s*.058),(-.138,-.016,s*.043),(-.066,-.016,s*.056)]
        k.stroke(path,[.00044,.0024,.0021,.00163,.0026,.00035],BROWN,'ink',n=6)
        for i in range(3):
            path=[(-.11,-.017,s*.063),(-.09,-.017,s*(.067-.009*i)),
                  (-.052+.007*i,-.017,s*(.063-.014*i))]
            k.stroke(path,[.00046,.006,.00022],LAPIS if i%2==0 else RED,'ink',n=7)
    for x,w,r,d in ((-.33,.055,.011,.018),(.335,.026,.007,.015)):
        k.pipe([(x,-d,z) for z in (-w,-w*.93,w*.93,w)],
               [r*.66,r,r,r*.66],BROWN,n=8)
        k.pipe([(x,-d-.008,z) for z in (-w,w)],.0027,GOLD,'ink',n=6)
    for x in (.012,.107,.187,.261):
        z=BOWL(x)[0]*1.045
        k.pipe([(x,-.018,-z),(x,-.018,z)],.0084,BROWN,n=7)
        k.pipe([(x,-.025,-z),(x,-.025,z)],.00255,SUN,'ink',n=6)
    start=len(k.faces)
    for i in range(4):
        s=i-1.5
        k.pipe([(-.33,-.033,s*.017),(.338,-.031,s*.011)],.00255,BROWN,'ink',n=5)
        k.pipe([(-.33,-.0342,s*.017),(.338,-.0322,s*.011)],.00164,PEARL,'ink',n=5)
        k.oval((-.334,-.032,s*.017),.0041,GOLD,'gold',n=8,k=6)

    return [start,len(k.faces)]


def neck(k):
    # The instrument turns away at the pegbox.
    k.stroke([(.328,.013,0),(.356,.017,0),(.382,.044,0),(.394,.094,.0),(.41,.13,.0)],
             [.023,.029,.027,.023,.014],RUST,n=14)
    k.stroke([(.335,-.009,0),(.369,-.006,0),(.392,.019,0),
              (.41,.076,.0),(.419,.123,.0)],.005,GOLD,'gold',n=7)
    for i in range(4):
        s=(-1)**i
        root=V((.35+.016*i,.017+.025*i,0))
        centre=root+s*Z*(.068+.009*(i%2))
        k.pipe([root,centre],.007,INK,'ink',n=8)
        k.oval(centre,(.012,.012,.021),BROWN,n=12,k=8)
        k.ring(centre+Z*(.003*s),.012*X,.012*Y,.003,GOLD,sections=19,n=6)
    k.oval((.412,.128,0),.023,GOLD,'gold')
    k.oval((.424,.129,0),.017,RED,'ink')


def hand(p,side,f,pose):
    """The wrist, palm, fingers and fingernails are in the local palm space."""
    k=p.form('Palm.'+side)
    right=side=='R'
    h=1 if right else -1
    u=TAU*(f-1)/16.
    grip=pose['Pipa'].inverted()@pose['Palm.'+side]
    # Metacarpals narrow where they meet the forearm.
    sections=[(-.01,.015,.014,.0),(.005,.023,.021,.0),(.03,.021,.034,-.001),
              (.055,.017,.037,.002),(.073,.015,.033,.004),(.085,.008,.024,.006)]
    k.sheet([[(x,y-height*cos(a),h*width*sin(a)) for a in angles(22)]
             for x,height,width,y in sections],
            lambda j,i:blend(SKIN,PEACH,.33+.21*cos(i*.37)),loop=True,caps=True)
    k.oval((.035,.004,.015*h),(.028,.018,.022),SKIN,n=14,k=8)
    # Four fingers do not attack as a group. The index curls first, the middle
    # answers, the two smallest are relaxed, the thumb returns independently.
    for i,(z,length,r) in enumerate(((.024,.073,.0098),(.008,.081,.00945),
                                     (-.0085,.073,.00876),(-.023,.056,.00748))):
        z*=h
        if right:
            play=(.5+.5*cos(u-.6-i*1.25))**2
            touch=(.0269 if i<2 else .024)-(.012 if i<2 else .006)*(1.-play)
            lift=.007*sin(u-.56*i)*(1.-.24*i)
        else:
            play=.5+.5*sin(u*.5-i*2.1)
            touch=.0265-.0041*play
            lift=.002*sin(u*.5-i*.11)
        end=.071+length
        spread=h*(.009-.007*i)
        if not right and i==0:
            # Hold the upper string in the neck hand. Solve for fingertip x
            # in the palm frame as the fret hand slides and turns on the neck.
            tip=z+spread+lift*.31
            root=grip@V((0,0,tip))
            d=grip.to_3x3()@X
            slope=.009/.668
            end=(.0255-root.z-slope*(root.x+.33))/(d.z+slope*d.x)
            x=(root.x+d.x*end+.33)/.668
            touch=.067-.0342+.002*x-(r*.77+.00164)+.00092-.00025*play
        path=[(.061,.0,z),(.082,.001,z),(.091+.21*length,-.002,z+spread*.4+lift),
              (end-.013,touch-.014,z+spread*.8+lift*.66),
              (end,touch,z+spread+lift*.31)]
        k.stroke(path,[r*1.08,r,r*.95,r*.87,r*.76],SKIN,n=9,steps=3)
        k.oval(path[-1],r*.77,SKIN,n=8,k=6)
        nail=V(path[-1])+V((-.001,-.007,.0))
        k.oval(nail,(.006,.0015,.0046),PEACH,'ink',n=7,k=5,
               axes=(V((.78,.625,.0)),V((-.625,.78,0.)),Z))
    if right:
        thumb=[(.009,0,.006),(.032,.003,.024),(.05,.004,.044),
               (.072,.015,.052),(.092,.0242,.049+.005*sin(u+.67))]
    else:
        # Clear the rear ribs as the hand slides. The nail faces out, away
        # from the wood. The last pad follows the changing depth of the neck.
        point=grip@V((.103,0.,-.033))
        width,depth=BOWL(point.x)
        pad=.017+depth*max(0.,1.-(point.z/width)**2)**.69-point.y+.0142
        thumb=[(.012,.0,-.014),(.034,.017,-.027),(.043,.044,-.039),
               (.044,.076,-.041),(.064,.119,-.038),(.103,pad,-.033)]
    k.stroke(thumb,[.016,.018]+[.012]*(len(thumb)-3)+[.009],SKIN,n=10,steps=4)
    k.oval(thumb[-1],.0092,SKIN,n=9,k=7)
    k.oval(V(thumb[-1])-h*Y*.0085,(.007,.0019,.0054),PEACH,'ink',n=8,k=6)
    return k


def build(p):
    k=p.form('Pipa','wood')
    strings=build_body(k)
    neck(k)
    ob=p.finish(k,'四弦曲项',animate=True)
    ob['dh_strings']=strings
    for s,side in SIDES:
        all_hands=[]
        for f,pose in p.tracks:
            fingers=hand(p,side,f,pose)
            if not all_hands:
                ob=p.finish(fingers,'捻弦 '+side,animate=True)
            all_hands.append((f,fingers.points))
        shape_keys(ob,all_hands,'拢捻')
