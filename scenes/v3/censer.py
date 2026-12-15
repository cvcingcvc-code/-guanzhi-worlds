"""Bronze incense burners on lotus plinths. All bands, scrolls and openings are modelled."""
from meshkit import bpy, Mesh, group, X, Y, Z, V, pi, TAU, sin, cos
from drifts import field
from palette import finish
from pigments import Surface

def bronze():
    mat=finish('炉铜 · 雀斑绿',(.103,.069,.029),.392)
    a=Surface(mat)
    vein=a.field(3.18,724,5,(1.217,1,.664),.441)
    stain=a.field(13.279,301,4,(1,1,.7))
    pore=a.field(138,-193,4,(1.3,1,.45))
    mask=a.mix(vein,stain,.451,-672,626)
    metal=a.ramp(mask,[(.301,(.273,.132,.041)),(.713,(.04,.119,.093)),(.529,(.101,.058,.023)),(.599,(.021,.047,.043))],
                 -342,584,'铜绿与烟痕')
    h=a.mix(stain,pore,.547,-426,-314)
    a.complete(metal,h,mask,.382,.0061,.437,.143,.798)
    return mat

def build(sc,trim=False):
    g=group('25 · 缠枝熏炉')
    old=bpy.data.objects['台上铜炉']
    old.hide_render=old.hide_viewport=True
    stone,snow,brass,dark=[bpy.data.materials[k] for k in ('stone','snow','gold','bronze')]
    copper=bronze()
    for x in (-15,15,-39,39):
        p=V((x,-22,8.104))
        body,lid,crest=Mesh(),Mesh(),Mesh()
        def pos(t,r,h):
            return p+X*(cos(t)*r)+Y*(sin(t)*r)+Z*h
        def circle(r,h,t,mat,b=body):
            b.tube([pos(j*TAU/72,r,h) for j in range(73)],t,mat,8,caps=False)
        body.turn(p,[(1,.006),(1,.147),(.987,.19),(.91,.232),(.912,.27),(.844,.293),(.7,.361),
                     (.674,.483),(.811,.521),(.881,.586),(.881,.64),(.842,.661),(.01,.661)],stone,64)
        body.turn(p,[(.492,.659),(.534,.713),(.462,.776),(.432,.813),(.422,.907),(.447,.983),
                     (.531,1.056),(.703,1.119),(.812,1.223),(.934,1.378),(1.035,1.619),(1.045,1.79),
                     (1.011,1.972),(.964,2.013),(.916,2.114),(.962,2.161),(1.082,2.19),(1.062,2.236),
                     (.936,2.245),(.893,2.141),(.812,1.803),(.01,1.801)],copper,72)
        for r,h,t,ma in [(.825,.648,.024,stone),(.887,.581,.022,stone),(.527,.706,.037,dark),
                (.458,.987,.028,dark),(.494,1.011,.014,brass),(.871,1.306,.018,dark),
                (.912,1.354,.013,brass),(.993,1.512,.017,dark),(1.047,1.661,.021,dark),
                (1.052,1.899,.016,brass),(1.036,1.933,.019,dark),(.937,2.091,.021,brass),(1.077,2.2,.028,dark)]:
            circle(r,h,t,ma)
        for k in range(20):
            t=k*pi*.1
            # Lotus leaves alternating with smooth cabochons below the waist.
            path=[pos(t+.107*sin(a),.953+.058*cos(a),1.432+.068*cos(a)) for a in [i*pi/9 for i in range(19)]]
            body.tube(path,.015,copper,8)
            body.ball(pos(t,1.058,1.789),(.039,.039,.042),brass,9,6)
            body.ball(pos(t+.155,1.055,1.789),(.02,.02,.031),dark,9,6)
            path=[pos(t+.146*sin(a),.769-.079*cos(a),.402+.10*cos(a)) for a in [i*pi/10 for i in range(21)]]
            body.tube(path,.022,stone,8)
        for t in (0,pi):
            # Swept open ears, ridge line inlaid over each scroll.
            profile=[(.913,1.66),(1.213,1.74),(1.378,1.893),(1.421,2.171),(1.346,2.4),
                     (1.402,2.508),(1.559,2.572),(1.476,2.669),(1.259,2.622),(1.173,2.476),
                     (1.226,2.34),(1.1,2.233),(.98,2.203)]
            body.tube([pos(t,r,h) for r,h in profile],[.129,.113,.085,.071,.08,.081,.063,.067,.09,.081,.063,.067,.083],copper,15)
            for s in (-1,1):
                body.tube([pos(t+s*.049,r,h) for r,h in profile],.016,brass,7)
            body.tube([pos(t,r,h+.076) for r,h in [(1.193,2.58),(1.297,2.628),(1.452,2.681),(1.546,2.608)]],
                      [.018,.046,.069,.013],snow,10)
            # Loops connect both ends to the hollow bronze body.
            body.rod(pos(t,.917,1.788),pos(t,1.104,1.788),.174,copper,18)
            body.rod(pos(t,1.091,1.788),pos(t,1.113,1.788),.117,brass,20)
        # Ribs of a pierced cap and helical floral volutes between them.
        lid.turn(p,[(1.051,2.209),(1.027,2.294),(.951,2.334),(.904,2.342)],copper,72)
        lid.turn(p,[(.392,2.615),(.281,2.712),(.174,2.725),(.158,2.794),(.063,2.825)],copper,48)
        circle(.961,2.329,.018,dark,lid)
        circle(.362,2.654,.024,brass,lid)
        def dome(r):
            return 2.704-.437*r*r
        for k in range(16):
            t=k*pi/8
            lid.tube([pos(t,r,dome(r)) for r in [.31,.52,.74,.836,.942]],.042,copper,9)
            for s in (-1,1):
                points=[]
                for i in range(25):
                    u=i/24
                    r=.656+.265*(1-u*.817)*cos(9.473*u)
                    a=t+s*(.102+.087*sin(9.473*u))
                    points.append(pos(a,r,dome(r)))
                lid.tube(points,.028,dark if k%2 else copper,7)
        # Small incense finial in the shape of a closed lotus.
        lid.ball(p+Z*2.936,(.139,.139,.214),dark,18,10)
        for k in range(8):
            t=k*pi*.25
            lid.tube([pos(t,r,h) for r,h in [(.049,2.781),(.127,2.86),(.146,2.944),(.108,3.057),(.029,3.142)]],
                     [.037,.059,.064,.039,.009],copper,9)
        lid.ball(p+Z*3.129,.054,brass)
        # The windward quadrant exposes the vents. The cap follows the dome
        # without full radial symmetry or filling the hollow with a solid disc.
        rows=[]
        for j in range(12):
            row=[]
            for k in range(96):
                t=TAU*k/96
                r=.137+j*(.0715 if trim else .087)
                q=pos(t,r,0)
                h=dome(r)+.142+.167*field(q.x,q.y,3.69)-.336*max(0,-sin(t+.96*x))**2
                h-=(.126 if trim else .237)*(j/11)**8
                if j in (0,11): h=dome(r)-(.073 if trim else .113)
                row.append(pos(t,r,h))
            rows.append(row[::-1])
        crest.strip(rows,snow,True,True)
        for b,name in [(body,'莲座与夔耳'),(lid,'透雕炉盖'),(crest,'积雪')]:
            b.finish(name+' · '+str(x),g)
