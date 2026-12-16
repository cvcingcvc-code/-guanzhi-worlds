"""Wild geese above the axis. Local +X is forward. Lengths in metres."""
from math import atan2,cos,sin,pi
import json
from meshkit import Mesh,V,X,Z,TAU,group,attach
from palette import finish


def body(m):
    g=Mesh()
    g.ball((-.022,0,0),(.274,.108,.111),m['warm'],14,8)
    g.ball((-.066,0,.052),(.237,.094,.081),m['back'],14,7)
    g.tube([(.117,0,.03),(.205,0,.054),(.269,0,.063),(.416,0,.054),(.478,0,.058)],
           (.087,.068,.041,.035,.041),m['back'],10)
    g.ball((.488,0,.069),(.072,.044,.052),m['back'])
    g.rod((.531,0,.063),(.602,0,.044),(.031,.013),m['bill'],8)
    for side in (-1,1):
        g.ball((.49,.04*side,.078),.007,m['tip'],7,4)
        g.ball((.463,.038*side,.053),(.039,.006,.019),m['belly'],7,4)
        g.rod((-.155,.035*side,-.034),(-.339,.049*side,-.028),(.012,.021),m['bill'],7)
    for j in range(-3,4):
        g.ball((-.286,.024*j,.011),(.101-.004*abs(j),.029,.012),m['belly' if abs(j)>1 else 'back'],8,4)
    return g


def wing(side,m,phase):
    g=Mesh()
    # Stagger wrist rotation, reduce projected span and sweep the primaries on recovery.
    shoulder=.061+.689*sin(phase)
    wrist=.041+.721*sin(phase-1.097)
    recovery=max(0.,cos(phase-.138))
    def p(x,w,z):
        t=max(0.,min(1.,(w-.23)/.486))
        inner=min(.406,w)
        outer=max(w-.406,0.)
        sweep=.014+.135*recovery*t
        a=shoulder+side*.048
        b=shoulder+wrist*.84
        return V((x-sweep,w and side*(.059+inner*cos(a)+outer*cos(b)*(1-.148*recovery)),
                  .049+inner*sin(a)+outer*sin(b)+z*(1-.214*t)))
    # A convex airfoil spanning the covered inner wing and the hand.
    rows=[]
    for w,x,width,t in [(.0,.132,.341,.051),(.217,.086,.329,.045),(.409,.134,.31,.042),
                        (.563,.067,.271,.03),(.731,-.063,.207,.017),(.782,-.17,.079,.009)]:
        section=[p(x+k*width,w,z*t) for k,z in [(0,0),(-.21,1),(-.63,.84),(-1,.07),(-.586,-.37),(-.148,-.59)]]
        rows.append(section if side>0 else section[::-1])
    g.strip(rows,m['back'],True,True)
    g.face(tuple(reversed(range(6))),m['back'])
    g.face(tuple(range(len(g.v)-6,len(g.v))),m['tip'])
    # Individual overlapping flight feathers. The outer ones separate at full extension.
    for i in range(13):
        t=i/12
        w=.092+.514*t
        hand=t**2
        x=.01+.087*sin(t*pi)
        dx=-.26-.052*hand
        dw=.048+.228*hand
        breadth=.036+.019*hand
        rows=[]
        for u,half in [(0,.51),(.61,1.),(.89,.612),(1.,.031)]:
            xx=x+u*dx
            ww=w+u*dw
            zz=.009-.041*u*u-.003*i/13
            r=breadth*half
            rows.append([p(xx+r*k*dw*2.41,ww+r*k,zz+(.006 if k==0 else 0)) for k in (-1,0,1)])
        g.strip(rows,m['tip' if i>7 else 'quill'],False,True)
    return g


def flap(g,parent,side,m,freq,start,fps,end):
    count=12
    wing_ob=wing(side,m,0).finish('风翼',g,center=False)
    wing_ob.parent=parent
    wing_ob.shape_key_add(name='收展基准')
    for i in range(count):
        k=wing_ob.shape_key_add(name='翼位 %02d'%i,from_mix=False)
        v=wing(side,m,TAU*i/count).v
        for pt,co in zip(k.data,v):pt.co=co
        # One peak per period, bracketing zeros give partition-of-unity in between poses.
        for cycle in range(-2,int(freq*end/fps)+3):
            peak=(cycle+i/count-start)*fps/freq+1
            for delta in (-1,0,1):
                k.value=1-abs(delta)
                k.keyframe_insert('value',frame=peak+delta*fps/(freq*count))
    for fc in wing_ob.data.shape_keys.animation_data.action.fcurves:
        for k in fc.keyframe_points:k.interpolation='LINEAR'
    return wing_ob


def flight(sc,choice):
    m={key:finish('雁 · '+key,col,.671) for key,col in dict(
        back=(.104,.083,.075),warm=(.236,.221,.20),belly=(.641,.664,.652),tip=(.021,.019,.018),
        bill=(.56,.136,.014),quill=(.067,.053,.043)).items()}
    g=group('36 · 雁行')
    offsets=[(0,0,0),(-3.17,.75,.897),(-7.635,1.03,.268),(-12.12,1.869,1.474),
             (-2.52,-4.079,-.789),(-5.24,-8.683,-.153),(-7.143,-12.63,-1.342)]
    if choice>=2:
        offsets=[(0,0,0),(-3.67,1.02,.593),(-8.314,2.31,1.082),
                 (-2.849,-5.261,-.928),(-6.794,-10.61,-1.68)]
    fps=sc.render.fps
    rigs=[]
    for i,offset in enumerate(offsets):
        pin=attach('雁行 %02d'%i,None,g)
        pin.empty_display_size=.17
        pin.scale=(.988+.065*sin(i*2.03),)*3
        b=body(m).finish('灰雁 · 身',g,center=False)
        b.parent=pin
        freq=3.551+.272*sin(3.141*i+.761)+.163*sin(2.31*i)
        start=(.472+.31913*i+.13*sin(i))%1
        wings=[flap(g,pin,side,m,freq,start,fps,sc.frame_end) for side in [-1,1]]
        for f in sorted(set([1,84,168]+list(range(1,169,3)))):
            t=(f-84)/fps
            a=t+.523*i
            lead=V((-8.4+13.88*t,-350.+4.3*t,107.1+.18*t))
            if choice>=2:lead=V((-6.41+15.16*t,-350.+3.764*t,111.6-.37*t))
            pin.location=lead+V(offset)+V((.41*cos(a),.817*sin(.842*a),.397*sin(a)))
            pin.rotation_euler=(.124*sin(.92*a),-.036*cos(a),atan2(4.3+.687*cos(.842*a),13.88-.41*sin(a)))
            if choice>=2:
                pin.rotation_euler=(.104*sin(.92*a),.023-.025*cos(a),atan2(3.764+.687*cos(.842*a),15.16-.41*sin(a)))
            pin.keyframe_insert('location',frame=f)
            pin.keyframe_insert('rotation_euler',frame=f)
        if choice>=2:
            for fc in pin.animation_data.action.fcurves:
                for k in fc.keyframe_points:k.interpolation='LINEAR'
        rigs.append(dict(body=b.name,root=pin.name,wings=[w.name for w in wings],frequency=freq,phase=start))
    sc['birds']=json.dumps(rigs)
    return rigs
