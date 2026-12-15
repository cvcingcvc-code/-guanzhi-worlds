"""Original fish-dragon finials and seated roof figures. No imported assets."""
from meshkit import Mesh, X, Y, Z, V, pi, sin, cos, TAU, bpy, group
from carpentry import HALL
from roof import Pitch

def dragon(mesh,m,o,s):
    def p(x,h,y=0):
        return o+s*x*X+h*Z+y*Y
    def line(seq,r,mat='honey',n=12):
        mesh.tube([p(*q) for q in seq],r,m[mat],n)
    def oval(pos,r,mat='honey'):
        mesh.ball(p(*pos),r,m[mat],16,9)
    # The ridge enters the mouth. A bent tail curls towards the inner slope.
    body=[(-.113,.83),(.142,1.133),(.195,1.651),(.129,2.064),(-.14,2.406),(-.55,2.579),(-.935,2.568),(-1.26,2.433)]
    line(body,[.589,.62,.516,.399,.3,.187,.085,.017])
    for j in range(6):
        a=body[j]
        b=body[j+1]
        r=[.604,.658,.514,.409,.301,.194][j]
        line([(a[0]+r*.55,a[1]-.095),(a[0]+r*1.18,a[1]+.065),
              (a[0]+r*1.36,a[1]+.288),(b[0]+r*1.13,b[1]+.348)],
             [r*.338,r*.213,r*.124,.012],'topaz')
    # Stepped dorsal line glazed under a thin snow cap.
    line([(.652,1.076),(.747,1.629),(.521,2.206),(.194,2.57),(-.297,2.803),(-.743,2.797),(-1.251,2.499)],
         [.126,.148,.141,.133,.113,.075,.009],'topaz')
    line([(.524,2.324),(.181,2.687),(-.289,2.904),(-.713,2.859),(-1.116,2.608)],
         [.018,.07,.106,.083,.007],'snow')
    oval((-.32,.717),(.706,.625,.587))
    oval((-.717,.805),(.594,.483,.321),'ochre')
    oval((-1.071,.896),(.276,.519,.228))
    oval((-.756,.279),(.631,.492,.176))
    for sign in (-1,1):
        def pt(x,h,y):
            return (x,h,y*sign)
        for layer in range(5):
            # Fan of overlapping chased scales on the tail.
            for k in range(3):
                x=.155+.215*(k-1)-.037*layer
                h=1.241+layer*.201+.044*k
                d=(.619-.045*layer)*(.944 if k!=1 else 1)
                line([pt(x+.112*cos(pi*t/7),h-.098*sin(pi*t/7),d+.017) for t in range(8)],.022,'topaz',6)
        line([pt(-.242,1.044,.39),pt(-.54,1.38,.471),pt(-.617,1.808,.407),pt(-.505,2.107,.34)],
             [.15,.124,.069,.009],'topaz')
        line([pt(-.574,1.582,.438),pt(-.792,1.678,.512),pt(-.893,1.878,.472)],[.082,.057,.011])
        oval(pt(-.641,1.045,.436),(.246,.175,.217),'ochre')
        oval(pt(-.708,1.046,.564),(.136,.066,.129),'topaz')
        oval(pt(-.757,1.038,.622),(.058,.024,.081),'earth')
        line([pt(-.98,1.135,.368),pt(-.707,1.227,.529),pt(-.377,1.378,.582),pt(-.114,1.618,.46)],
             [.037,.094,.086,.011],'topaz')
        oval(pt(-1.172,.961,.416),(.109,.084,.081),'earth')
        for i in range(4):
            x=-1.182+.155*i
            line([pt(x,.723,.394),pt(x-.044,.455 if i==0 else .59,.436)],[.067,.009],'topaz',8)
        for i in range(3):
            a=.646-.159*i
            line([pt(-.97,a,.45),pt(-.607,a+.117,.564),pt(-.437,a+.096,.625),
                  pt(-.164,a+.339,.637),pt(.061,a+.496,.61)],
                 [.02,.064,.063,.041,.006],'topaz',8)
        line([pt(-.367,.867,.537),pt(-.095,1.052,.663),pt(.162,1.126,.661),
              pt(.312,.96,.616),pt(.243,.83,.626),pt(.135,.881,.639)],
             [.108,.077,.062,.057,.043,.013],'honey',8)

def procession(mesh,m,origin,f,i,size):
    right=Z.cross(f)
    def p(x,z,y=0):
        return origin+(x*f+z*Z+y*right)*size
    def line(path,r,mat='honey'):
        mesh.tube([p(*q) for q in path],[size*t for t in r],m[mat],7)
    def oval(pt,r,mat='honey'):
        mesh.ball(p(*pt),[size*t for t in r],m[mat],9,6)
    oval((0,.052),(.236,.132,.068),'ochre')
    oval((-.054,.189),(.154,.118,.174))
    line([(-.079,.158),(.074,.211),(.137,.331),(.13,.428)],[.091,.112,.081,.077])
    oval((.143,.443),(.111,.091,.101))
    oval((.231,.408),(.084,.067,.048),'topaz')
    line([(-.149,.204),(-.224,.242),(-.315,.416),(-.281,.497+.02*i)],[.057,.053,.035,.008],'topaz')
    for sign in (-1,1):
        line([(.123,.469,sign*.041),(.093,.554,sign*.062),(.045,.625,sign*.081)],[.044,.027,.009],'topaz')
        line([(.084,.265,sign*.079),(.135,.097,sign*.084),(.196,.073,sign*.081)],[.048,.042,.031])
        if i%2==0:
            line([(.043,.25,sign*.079),(-.084,.358,sign*.111),(-.149,.495,sign*.156)],[.053,.051,.009])
        oval((.188,.452,sign*.073),(.023,.014,.021),'earth')

def ridges(m):
    g=group('14 · 正脊与垂脊')
    for course,w,d,z,rise,reach in [('下檐',37.82,21.72,18.13,12.43,7.42),
                                   ('上檐',34.875,18.775,24.32,9.38,18.775)]:
        old=bpy.data.objects[HALL+course+' · 脊线与吻兽轮廓']
        old.hide_render=old.hide_viewport=True
        spine,animals=Mesh(),Mesh()
        if course=='上檐':
            a=w-d
            h=z+rise
            for dz,t,depth,mat in [(.091,.38,.826,'ochre'),(.279,.146,.791,'topaz'),
                                   (.53,.426,.525,'honey'),(.779,.109,.649,'topaz')]:
                spine.block((0,0,h+dz),(2*a,depth,t),m[mat])
            spine.rod((-a,0,h+.86),(a,0,h+.86),.233,m['honey'],14)
            path=[V((-a+2*a*j/96,0,h+1.038+.024*sin(j*.41))) for j in range(97)]
            spine.tube(path,[.105+.031*cos(j*.31) for j in range(97)],m['snow'],8)
            for s in (-1,1):
                dragon(animals,m,V((s*a,0,h)),s)
                for i in range(-20,21):
                    c=V((i*.722,s*.256,h+.534))
                    spine.rod(c,c+Y*.058*s,.138,m['ochre'],12)
                    spine.rod(c+Y*.058*s,c+Y*.088*s,.094,m['topaz'],8)
                    for offset in (-.228,.228):
                        spine.block(c+X*offset,(.03,.057,.394),m['topaz'])
        for side in (0,2):
            pitch=Pitch(w,d,z,rise,side)
            for sign in (-1,1):
                f=V((sign,-1 if side==0 else 1,0)).normalized()
                def q(v):
                    return pitch.pt((w-v)*sign*(1 if side==0 else -1),v,.268+.444*max(0,1-v/2.7)**2)
                path=[q(-.224+(reach+.224)*j/67) for j in range(68)]
                for rad,dz,key in [(.327,-.093,'ochre'),(.214,.134,'topaz'),(.132,.25,'honey'),(.088,.346,'snow')]:
                    spine.tube([t+Z*dz for t in path],rad,m[key],10)
                for i in range(7):
                    v=.337+i*.547
                    procession(animals,m,q(v)+Z*.354,f,i,1.53 if i==0 else .964+.108*sin(i*3.5))
                # Mouth and folded brows of the projecting corner cap.
                c=path[0]
                spine.rod(c-f*.173,c+f*.157,(.304,.265),m['honey'],12)
                from roof import rosette
                rosette(spine,c+f*.161,f,Z.cross(f),.265,m['topaz'])
                for s in (-1,1):
                    p=c+Z*.148+s*Z.cross(f)*.183
                    spine.tube([p,p+f*.16+Z*.187,p+f*.08+Z*.362],[.118,.074,.01],m['topaz'],8)
        spine.finish(course+' · 脊筒与脊座',g)
        animals.finish(course+' · 鸱吻与坐兽',g)
