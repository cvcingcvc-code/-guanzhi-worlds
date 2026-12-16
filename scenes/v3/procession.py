"""An original glazed ridge procession, inspired by zoomorphic roof finials.
Point triples use forward distance, height and lateral distance, in metres.
"""
from math import pi,sin,cos,exp
from meshkit import bpy,V,X,Y,Z,Mesh,group,TAU
from roof import Pitch
from pigments import Surface,scale
from palette import finish


def curve(points,steps=4):
    vs=[V(p) for p in points]
    line=[]
    for i in range(len(vs)-1):
        a,b,c,d=vs[max(0,i-1)],vs[i],vs[i+1],vs[min(i+2,len(vs)-1)]
        for j in range(steps):
            t=j/steps
            line.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t))
    return line+[vs[-1]]


class Clay:
    def __init__(self,origin,f,scale,pitch,m):
        self.mesh=Mesh()
        self.o=origin
        self.x=f
        self.y=Z.cross(f)
        self.r=scale
        self.m=m
        self.tilt=pitch

    def p(self,x,z,y=0):
        return self.o+self.r*(self.x*x+self.y*y+Z*(z+self.tilt*x*(.17+.83*min(1.,max(0.,1-2.3*z))**2)))

    def line(self,pts,key='ochre',n=9):
        vs=curve(pts,3)
        self.mesh.tube([self.p(x,z,y) for x,z,y,r in vs],
                       [max(.0007,r)*self.r for x,z,y,r in vs],self.m[key],n)

    def oval(self,at,radii,key='honey'):
        # Rotate the ellipsoid with the figure, not the world axes.
        first=len(self.mesh.v)
        rx,ry,rz=radii
        x,z,y=at
        self.mesh.strip([[self.p(x+rx*cos(u)*cos(v),z+rz*sin(v),y+ry*sin(u)*cos(v))
                          for u in [i*TAU/16 for i in range(16)]]
                         for v in [-pi/2+.004+j*(pi-.008)/10 for j in range(11)]],
                        self.m[key],True,True)
        end=len(self.mesh.v)
        self.mesh.face(tuple(reversed(range(first,first+16))),self.m[key])
        self.mesh.face(tuple(range(end-16,end)),self.m[key])

    def form(self,profile,key='honey'):
        # Closed slices of a vessel. Each tuple is (x,height,lateral radius,vertical radius).
        start=len(self.mesh.v)
        self.mesh.strip([[self.p(x,z+max(.001,h)*sin(a),max(.001,w)*cos(a))
                          for a in [j*TAU/18 for j in range(18)]]
                         for x,z,w,h in curve(profile)],self.m[key],True,True)
        self.mesh.face(tuple(reversed(range(start,start+18))),self.m[key])
        end=len(self.mesh.v)
        self.mesh.face(tuple(range(end-18,end)),self.m[key])

    def saddle(self,wide=1.):
        # Ceramic plinth set over the curvature of the ridge roll.
        for i,(rx,rz,h,k) in enumerate([(.294,.116,-.026,'ochre'),(.279,.057,.049,'honey'),
                                       (.26,.031,.087,'topaz')]):
            self.oval((-.037,h,0),(rx*wide,.135/(1+.05*i),rz),k)
        for s in (-1,1):
            self.line([(-.293,.036,0,.006),(-.222,.047,s*.094,.012),
                       (-.041,.055,s*.129,.014),(.185,.047,s*.09,.012),(.211,.043,s*.021,.006)],'topaz')

    def eye(self,x,z,y,sign,r=.018):
        self.oval((x,z,y*sign),(r*1.51,r*.615,r*1.08),'topaz')
        self.oval((x+.002,z,sign*(y+r*.465)),(r,r*.582,r*.746),'dark')
        self.line([(x+.023,z+.009,sign*y,.006),(x+.011,z+.026,sign*(y-.004),.012),
                   (x-.033,z+.021,sign*y,.008),(x-.058,z+.041,sign*(y-.011),.001)],'honey')

    def phoenix(self,polished=False):
        self.saddle()
        self.form([(-.289,.264,.028,.019),(-.17,.241,.096,.082),(-.052,.251,.122,.119),
                   (.075,.249,.115,.135),(.167,.285,.078,.104),(.192,.323,.018,.024)])
        neck=[(.048,.261,0,.109),(.14,.317,0,.097),(.174,.446,0,.068),(.132,.557,0,.052)]
        # The last cross-section now closes inside the head rather than against its cheek.
        if polished:
            neck.extend([(.158,.624,0,.05),(.192,.661,0,.052),(.223,.674,0,.027),(.245,.673,0,.009)])
        else:neck.extend([(.163,.646,0,.052),(.221,.668,0,.067)])
        self.line(neck,'honey',22 if polished else 14)
        self.form([(.131,.661,.021,.022),(.191,.683,.066,.072),(.259,.668,.057,.055),
                   (.298,.654,.026,.032),(.308,.666,.001,.003)])
        self.line([(.263,.661,0,.03),(.312,.666,0,.029),(.355,.648,0,.019),
                   (.373,.623,0,.003)],'topaz')
        for s in (-1,1):
            self.eye(.243,.687,.058,s,.013)
            if polished:
                # Small nostril and three graduation ridges, from cheek onto the curved throat.
                self.oval((.317,.667,.024*s),(.007,.004,.0038),'ochre')
                for j in range(3):
                    self.line([(.22-.016*j,.628+j*.002,s*(.047+j*.004),.003),
                               (.194-j*.02,.619+j*.002,s*(.043+.006*j),.0075),
                               (.182-j*.023,.595+.004*j,s*(.032+.003*j),.0066),
                               (.168-j*.024,.577+.003*j,s*(.033+.006*j),.001)],'topaz',12)
                self.line([(.257,.667,.052*s,.002),(.218,.651,.065*s,.004),
                           (.185,.645,.062*s,.008),(.153,.655,.052*s,.006),
                           (.133,.672,.034*s,.001)],'topaz',12)
            for i in range(3):
                self.line([(.206,.719,.017*s,.012),(.146,.759,.021*s,.024),
                          (.06,.789-i*.043,s*(.04+i*.013),.018),(.012-.045*i,.853-i*.059,s*.065,.002)],
                          'honey' if i%2 else 'topaz')
            self.line([(.087,.217,s*.05,.046),(.141,.155,s*.078,.027),(.105,.105,s*.081,.025),
                       (.166,.092,s*.086,.014)],'ochre')
            self.line([(.086,.271,s*.094,.032),(-.021,.311,s*.114,.061),
                       (-.097,.418,s*.096,.052),(-.192,.449,s*.117,.019)],'ochre')
            for j in range(7):
                t=j/6
                self.line([(.068-.117*t,.234+.099*t,s*.106,.019),
                    (-.089,.264+t*.135,s*.156,.028),
                    (-.183,.269+t*.199,s*.172,.027),
                    (-.294+.108*t,.305+t*.253,s*(.174+.044*t),.017),
                    (-.378+.226*t,.349+t*.282,s*(.19+.052*t),.001)],
                     'topaz' if j%3==2 else 'honey')
            for j in range(4):
                self.line([(-.133,.224,s*.014,.049),(-.29,.266,s*.061,.039),
                    (-.381,.401-j*.03,s*(.021+.018*j),.036-j*.003),
                    (-.352,.567-j*.041,s*(.027+.02*j),.021),
                    (-.435-.027*j,.723-j*.064,s*(.02+.022*j),.002)],
                    'honey' if j%2 else 'ochre')
            for j in range(5):
                self.line([(.207,.413+j*.029,s*.016,.011),
                           (.162-j*.011,.372+j*.032,s*.059,.015),
                           (.092-j*.014,.357+j*.027,s*.069,.005)],'topaz')

    def saddle_cloud(self):
        # A three-lobed cloud links the underside of the tail to the cast plinth.
        self.form([(-.268,.19,.008,.012),(-.205,.17,.039,.034),
                   (-.148,.135,.071,.072),(-.074,.132,.086,.066),
                   (-.021,.124,.064,.057),(.063,.115,.022,.024)],'ochre')
        for s in (-1,1):
            self.line([(-.259,.168,.021*s,.007),(-.233,.166,.043*s,.014),
                       (-.188,.131,.061*s,.022),(-.191,.105,.091*s,.016),
                       (-.149,.102,.097*s,.013),(-.096,.136,.093*s,.021),
                       (-.051,.114,.096*s,.013),(-.019,.099,.084*s,.003)],'honey')
            self.line([(-.14,.107,.104*s,.004),(-.149,.136,.094*s,.009),
                       (-.128,.152,.082*s,.014),(-.116,.133,.092*s,.011),
                       (-.095,.148,.107*s,.007)],'topaz')
            # Lower legs and the two recurved outer talons.
            for q in (-1,1):
                self.line([(.112,.116,.088*s,.012),(.146,.104,(.094+.013*q)*s,.012),
                           (.178,.095,(.082+.016*q)*s,.009),(.193,.079,(.081+.014*q)*s,.004)],'topaz')
            # A raised vein on the front feathers, directly following the wing arc.
            for j in range(1,7):
                t=j/6
                self.line([(.042-.112*t,.239+.102*t,s*.118,.003),
                           (-.09,.264+t*.135,s*.181,.0065),(-.185,.269+t*.199,s*.197,.0054),
                           (-.288+.108*t,.304+t*.253,s*(.188+.044*t),.0009)],'topaz')
            # Delineate the brow and the lower beak.
            self.line([(.156,.659,s*.056,.005),(.202,.663,s*.064,.007),(.247,.675,s*.057,.006),
                       (.278,.675,s*.051,.003)],'ochre')
            self.line([(.262,.647,s*.028,.005),(.293,.648,s*.019,.011),
                       (.321,.638,s*.012,.006),(.352,.633,s*.006,.002)],'ochre')

    def guardian(self,kind):
        self.saddle()
        mane=kind in (1,4)
        long=kind in (0,5)
        nose=.327 if long else .28
        z=.47 if mane else .411 if long else .503
        brow=.18
        self.form([(-.259,.193,.02,.029),(-.194,.213,.10,.116),(-.094,.21,.113,.118),
                   (.021,.203,.105,.088),(.093,.243,.12,.136),(.171,.29,.071,.091),
                   (.192,.333,.02,.027)])
        self.line([(.064,.253,0,.119),(.118,.319,0,.109),(.099,z-.071,0,.091),
                   (.14,z,0,.107)],'honey',14)
        self.form([(.011,z,.029,.046),(.068,z+.009,.085,.103),(.139,z+.014,.098,.092),
                   (.21,z+.012,.074,.068),(nose-.034,z,.061,.05),(nose,z+.014,.044,.044),
                   (nose+.022,z+.021,.003,.017)])
        self.line([(.138,z-.041,0,.066),(.195,z-.079,0,.043),(nose-.032,z-.075,0,.033),
                   (nose+.009,z-.057,0,.015)],'ochre',11)
        for s in (-1,1):
            self.eye(brow,z+.039,.089,s,.018)
            self.oval((nose,z+.023,.04*s),(.015,.011,.008),'dark')
            self.line([(.154,z-.038,.069*s,.009),(.191,z-.033,.088*s,.016),
                       (nose-.02,z+.021,.055*s,.007)],'topaz')
            self.line([(.126,z+.065,s*.063,.029),(.069,z+.142,s*.089,.032),
                       (.009,z+.178,s*.096,.005)],'ochre')
            for i in range(3):
                self.line([(.131,z-.012,s*.087,.021),(.081,z-.029-i*.022,s*.116,.025),
                    (.019,z-.058-i*.022,s*.127,.014),(-.037,z-.011-i*.044,s*.112,.002)],'topaz')
            # Front paws, reverse-jointed hocks and talons rest on the saddle.
            self.line([(.077,.282,s*.076,.06),(.099,.219,s*.114,.047),(.137,.138,s*.103,.028),
                       (.18,.111,s*.093,.032),(.219,.089,s*.072,.015)],'honey')
            self.oval((-.151,.203,s*.068),(.091,.063,.092),'honey')
            self.line([(-.147,.228,s*.094,.059),(-.097,.159,s*.115,.04),
                       (-.204,.106,s*.091,.036),(-.112,.095,s*.101,.024)],'ochre')
            for j in (-1,0,1):
                self.oval((.192,.102,s*.089+.025*j),(.036,.017,.022),'topaz')
            self.line([(-.214,.215,s*.11,.007),(-.175,.256,s*.127,.013),
                      (-.134,.233,s*.136,.012),(-.146,.206,s*.14,.007)],'topaz')
            if mane:
                for j in range(8):
                    x=.027-.045*cos(j*.363)
                    zz=z+.092-j*.032
                    self.line([(x,zz,s*.065,.03),(x-.053,zz+.034,s*.109,.033),
                          (x-.098,zz+.051,s*.13,.022),(x-.119,zz+.102,s*.131,.004)],
                          'ochre' if j%2 else 'honey')
            elif long:
                self.line([(.092,z+.063,s*.053,.024),(.056,z+.14,s*.074,.023),(-.027,z+.196,s*.102,.019),
                           (-.132,z+.213,s*.114,.013),(-.182,z+.266,s*.124,.004)],'topaz')
                self.line([(.034,z+.165,s*.089,.016),(.004,z+.251,s*.106,.011),
                           (-.049,z+.283,s*.12,.002)],'topaz')
                self.line([(nose-.027,z+.012,s*.049,.011),(.221,z-.003,s*.111,.009),
                           (.161,z+.012,s*.14,.007),(.097,z+.084,s*.161,.001)],'topaz')
                for i in range(5):
                    self.line([(.115-i*.018,z-.092-i*.027,s*.071,.007),
                        (.154-i*.012,z-.135-i*.023,s*.09,.013),
                        (.061-i*.022,z-.179-i*.014,s*.101,.004)],'ochre')
            elif kind==3:
                self.line([(.102,z+.065,s*.015,.029),(.136,z+.202,s*.023,.019),
                           (.211,z+.27,s*.018,.003)],'topaz')
            else:
                for j in range(4):
                    self.line([(.023,.237,s*.085,.033),(-.097,.279+j*.036,s*.119,.034),
                           (-.203+j*.038,.401+j*.041,s*.157,.027),(-.299+j*.043,.471+j*.055,s*.17,.003)],
                           'honey' if j%2 else 'topaz')
        # Curl, plume or lyre tail.
        self.line([(-.187,.202,0,.061),(-.292,.242,0,.044),(-.336,.341,0,.031),
                   (-.312,.402,0,.029),(-.244,.461,0,.026),(-.187,.433,0,.017),
                   (-.179,.391,0,.003)],'honey')
        if kind%2:
            for i in range(3):
                self.line([(-.311,.371,0,.021),(-.306,.446,i*.016,.031),
                           (-.336+.052*i,.516,i*.027,.021),(-.315+.067*i,.603-i*.007,i*.025,.003)],'topaz')


def install(sc,variant):
    from mathutils import Matrix
    old=bpy.data.objects['下檐 · 鸱吻与坐兽']
    old.hide_render=old.hide_viewport=True
    m={key:bpy.data.materials[name] for key,name in
       [('honey','琥珀釉'),('ochre','深赭釉'),('topaz','明黄釉'),('dark','瓦胎'),('snow','snow')]}
    if variant>=3:
        from kiln import glazed
        old_glaze=m.copy()
        m=glazed(m,variant>=13)
        ridge=bpy.data.objects['下檐 · 脊筒与脊座']
        for slot in ridge.material_slots:
            for k in ('honey','ochre','topaz'):
                if slot.material==old_glaze[k]:
                    slot.link='OBJECT'
                    slot.material=m[k]
                    break
    g=group('38 · 脊上行列')
    f=V((1,-1,0)).normalized()
    pitch=Pitch()
    def centre(v):
        return pitch.pt(pitch.w-v,v,.622+.444*max(0,1-v/2.7)**2)
    for i,(label,factor) in enumerate(zip(('引凤','虬','卷鬣狮','羽兽','角兽','狻猊','云龙'),
                                          (1.41,1.123,1.021,.983,.948,.917,.905))):
        v=.361+.59*i+(.081 if i>0 else 0)
        origin=centre(v)
        tilt=(centre(v-.01).z-centre(v+.01).z)/.028284
        fig=Clay(origin,f,factor,tilt,m)
        if not i:
            fig.phoenix(variant>=11)
            if variant>=8:fig.saddle_cloud()
        else:fig.guardian(i-1)
        ob=fig.mesh.finish('垂脊 · '+label,g)
        for j,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1)),1):
            a=j*pi/2
            rot=Matrix.Rotation(a,3,'Z')
            other=ob.copy()
            g.objects.link(other)
            other.location=V((origin.x*sx,-origin.y*sy,origin.z))+rot@(ob.location-origin)
            other.rotation_euler.z=a
    if variant>=2:
        from rime import dust
        dust(g)
    if variant>=4:
        from caps import fit
        fit(m)
    if variant>=5:
        from margin import decorate
        decorate(m,variant>=9)
    if variant>=6:
        from runnel import freeze
        freeze()
    if variant>=10:
        from endcap import install as close_hip
        close_hip(ridge,m,variant>=12)
    sc['ridge_figures']=variant
