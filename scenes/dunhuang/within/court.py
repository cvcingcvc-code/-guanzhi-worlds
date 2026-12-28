"""A connected world of stages, galleries and pavilions over water."""
from math import sin,cos,pi
from .colour import X,Y,Z,V,Mesh,TWO,path,thread,beads,bez
from ..stage import group


def rosette(k,c,u,v,r,m):
    for j in range(6):
        a=TWO*j/6.
        d=u*cos(a)+v*sin(a)
        cross=v*cos(a)-u*sin(a)
        pts=[c+d*r*.14,c+d*r*.59+cross*r*.31,c+d*r,c+d*r*.59-cross*r*.31]
        k.strip([[pts[0],pts[1]],[pts[3],pts[2]]],m['sun'])
    k.ball(c,(r*.224,)*3,m['coral'],6,4)


def parallel(k,p,q,side,w,h,m):
    """Press an ink contour onto an architectural rule."""
    k.rod(p,q,w,m['ink'],6)
    k.rod(p+side*w*.56,q+side*w*.56,h,m['gold'],5)


def hip(k,m,at,hx,hy,height,hue,*,finial=False,fine=True):
    """A separate curved hip and corner sweep for each of the four sides."""
    c=V(at)
    width=max(.38,hx-hy+.18) if not finial else .031
    thick=max(.04,.059*height)
    accent='green' if hue in ('blue','lake','jade') else 'gold'
    for quarter in range(4):
        normal,axis=[(-Y,X),(X,Y),(Y,-X),(-X,-Y)][quarter]
        side=quarter%2
        span=(hy if side else hx)
        run=(hx if side else hy)
        def point(u,v):
            h=height*(v*(.38+.62*v)+.237*(1-v)**2*abs(u)**4+.015*(u*u-1)*(1-v))
            if not side:
                return c+axis*u*(span*(1-v)+width*v)+normal*(run*(1-v))+Z*h
            return c+axis*u*(span*(1-v))+normal*(run*(1-v)+width*v)+Z*h
        n=26 if not side else 16
        grid=[i/n*2-1 for i in range(n+1)]
        field=[[point(u,v) for u in grid] for v in (0,.117,.28,.46,.62,.77,.92,1.)]
        k.strip(field,m[hue if not side else 'pine'],smooth=True)
        # Thin alternated tile backs visible through the golden return of the eave.
        for i in range(1,n):
            u=grid[i]
            if fine or i%2==0:
                path(k,[row[i]+Z*.008 for row in field],.019*height,
                     m['deep' if i%2 else accent],.56)
        for i,(h,colour,factor) in enumerate(((.012,'ink',1.44),(.022,'sun',.69),
                                            (-.081,'wine',1.34),(-.139,'dark',.96))):
            row=[point(u,0)+Z*(height*h)+normal*thick*(.92 if i==1 else 0) for u in grid]
            path(k,row,thick*factor,m[colour],0,6)
        for v,col in ((.14,'patina'),(.168,'ink')):
            path(k,[point(u,v)+Z*.024 for u in grid],thick*.24,m[col],.29)
        if fine:
            for i in range(n):
                p=point((grid[i]+grid[i+1])*.5,0)-Z*height*.073+normal*.061*height
                k.ball(p,(.027*height,)*3,m['gold'],6,3)
        curl=point(1.,0.)
        diag=(axis+normal).normalized()
        tail=bez((curl,curl+diag*.102*height,
                  curl+(.324*diag+Z*.17)*height,curl+(diag*.385+Z*.43)*height),6)
        line=[row[-1] for row in field[::-1]]+tail[1:]
        thread(k,line,thick*.951,m['ink'],m['amber'])
        # At the tip of each hip, a hanging pearl and two bands of beaten metal.
        p=curl-.038*height*Z
        k.rod(p,p-Z*height*.211,.013*height,m['wine'],5)
        k.turn(p-Z*height*.267,[(height*r,height*z) for r,z in (
            (.008,-.066),(.071,-.039),(.042,.041),(.007,.086))],m['gold'],8)
        k.ball(p-Z*.348*height,(.021*height,)*3,m['red'],6,4)
    ridge=c+height*Z
    if finial:
        k.turn(ridge,[(height*r,height*z) for r,z in ((.18,-.114),(.171,.021),(.12,.111),
                   (.198,.147),(.045,.207),(.178,.252),(.085,.34),(.02,.43))],m['ink'],12)
        for z,r in ((.044,.174),(.16,.214),(.257,.197)):
            k.turn(ridge,[(height*r,height*(z-.015)),(height*r,height*(z+.015))],m['gold'],12)
        k.ball(ridge+Z*height*.42,(height*.115,height*.115,height*.187),m['coral'],12,8)
        k.rod(ridge+Z*height*.55,ridge+Z*height*.76,.017*height,m['ink'],6)
    else:
        for z,r,colour in ((.0,.095,'ink'),(.072,.059,'red'),(.135,.045,'sun')):
            a,b=[ridge+s*(width+.23*height)*X+Z*height*z for s in (-1,1)]
            k.rod(a,b,r*height,m[colour],8)
        for side in (-1,1):
            p=ridge+side*X*(width+.23*height)
            q=bez([p,p+Z*.333*height,p+(Z*.469+X*side*.23)*height,p+(Z*.452+X*side*.437)*height],10)
            path(k,q,.111*height,m['ink'],.82,6)
            path(k,[v-Y*height*.056 for v in q],.081*height,m['coral'],.858,5)
            k.ball(p+.317*Z*height,(.099*height,)*3,m['gold'],10,6)


def fence(k,m,a,b,height=.66,*,fine=True):
    a,b=V(a),V(b)
    long=b-a
    span=long.length
    n=max(1,round(span/(height*1.53)))
    for z,r,col in ((.143,.062,'ink'),(.242,.048,'amber'),(.723,.055,'red'),
                    (.897,.089,'dark'),(.955,.063,'sun')):
        k.rod(a+height*z*Z,b+height*z*Z,height*r,m[col],6)
    for i in range(n+1):
        x=a.lerp(b,i/n)
        k.rod(x,x+height*1.103*Z,.079*height,m['wine'],7)
        k.rod(x+.897*height*Z,x+height*1.137*Z,.099*height,m['amber'],7)
        k.ball(x+height*1.181*Z,(height*.094,)*2+(height*.157,),m['ivory'],7,5)
        if i<n and fine:
            c=x+long*(.5/n)+Z*height*.495
            for side in (-1,1):
                k.rod(x+Z*height*.22+long*((.5+side*.30)/n),c+Z*height*.21,
                      .033*height,m['wine'],5)
                k.rod(x+Z*height*.73+long*((.5+side*.30)/n),c-Z*height*.232,
                      .029*height,m['wine'],5)
            k.ball(c,(height*.079,)*3,m['sun'],6,4)


def terrace(k,m,at,hx,hy,h,*,above='ivory'):
    p=V(at)
    for outset,z,depth,c in ((-.14,-.5*h,h,'wine'),(-.098,-.439*h,.678*h,'coral'),
                           (.005,-.393,.179,'dark'),(.033,-.306,.122,'jade'),
                           (.039,-.212,.087,'gold'),(.123,-.133,.094,'ink'),
                           (.142,-.065,.115,'earth'),(.139,-.009,.019,above)):
        k.block(p+Z*z,(2*(hx+outset),2*(hy+outset),depth),m[c])
    for normal,axis,span,r in ((-Y,X,hx,hy),(X,Y,hy,hx),(-X,Y,hy,hx)):
        for j in range(max(2,int(span*3))):
            d=(j+.5)/max(2,int(span*3))
            loc=p+axis*span*(2*d-1)+normal*(r+.035)-Z*.296
            k.ball(loc,(.042,)*3,m['sun'],6,4)


def storey(k,m,at,hx,hy,h,bays,closed=True,fine=True):
    p=V(at)
    s=h/3.
    if closed:
        k.block(p+Z*h*.464,(hx*1.74,hy*1.68,h*.925),m['dark'])
    for j,(normal,axis,x,y,count) in enumerate(((-Y,X,hx,hy,bays),(X,Y,hy,hx,3),
                                              (Y,-X,hx,hy,bays),(-X,-Y,hy,hx,3))):
        if j==2 and closed:
            continue
        base=p+normal*y
        head=base+Z*h
        step=2*x/count
        for z,r,col in ((-.19,.075,'plum'),(-.151,.047,'amber'),(-.087,.104,'jade'),
                        (-.052,.059,'plaster'),(.074,.078,'wine')):
            k.rod(head-axis*(x+.23*s)+Z*z*s,head+axis*(x+.23*s)+Z*z*s,s*r,m[col],6)
        for i in range(count+1):
            a=base+axis*(-x+step*i)
            k.rod(a,a+Z*(h-.063*s),s*.143,m['dark'],9)
            k.rod(a+normal*s*.042,a+normal*s*.042+Z*(h-.063*s),s*.124,m['red'],9)
            k.rod(a+normal*s*.159,a+normal*s*.159+Z*(h-.37*s),s*.017,m['peach'],5)
            for radius,z,w,col in ((.218,.111,.204,'brown'),(.221,.24,.063,'sun'),
                                  (.165,.408,.064,'gold'),(.169,2.49,.074,'amber'),
                                  (.207,2.61,.137,'lake')):
                k.rod(a+s*(z-w*.5)*Z,a+s*(z+w*.5)*Z,radius*s,m[col],8)
            for level in range(2):
                c=a+Z*s*(2.684+.154*level)+normal*level*.083*s
                left=.282+.17*level
                k.rod(c-left*s*axis,c+left*s*axis,.108*s,m['blue' if level else 'red'],6)
                for f in (-1.,1.):
                    b=c+axis*f*(left-.078)*s
                    k.rod(b,b+s*(.181*Z+.189*normal),s*.099,m['gold'],5)
            if i==count:
                continue
            if closed:
                back=a-normal*(y*.079)+axis*step*.5
                # Narrow sliding screens with an ochre base, cobalt lattice and warm paper.
                def plank(w,depth,height,off,z,colour):
                    sz=(w,depth,height) if j%2==0 else (depth,w,height)
                    k.block(back+normal*off+Z*z,sz,m[colour])
                plank(step,.086,h*.872,0,h*.446,'brown')
                pane='lake' if i%2 else 'blue'
                if getattr(m,'night',False):
                    pane=('lattice','window','honey','window','lattice')[(i+j)%5]
                plank(step-.24*s,.091,h*.53,.045,h*.528,pane)
                for q in range(1,8 if fine else 4):
                    at=back+axis*((q/(8 if fine else 4)-.5)*(step-.22*s))+normal*.105
                    k.rod(at+Z*.237*h,at+Z*.794*h,.023*s,m['pine'],4)
                for q in range(4):
                    plank(step-.174*s,.053,.043*s,.11,h*(.26+q*.182),'pine')
                plank(step-.18*s,.058,h*.146,.065,h*.13,'red')
            if j==0:
                center=a+axis*.5*step+Z*(h-.253*s)+normal*.239*s
                curve=[center+axis*(t*step*.473)-Z*s*.44*(1-t*t) for t in (i/6-1 for i in range(13))]
                rows=[[v+Z*.15*s for v in curve],curve]
                k.strip(rows,m['jade' if i%2 else 'red'])
                thread(k,curve,.036*s,m['dark'],m['gold'],-Y)
                if fine:
                    for u,c in enumerate(curve[1:-1]):
                        k.ball(c-Z*s*(.076 if u%2 else .044),(.039*s,)*3,m['ivory'],5,3)


def hall(g,m,name,x,y,z,s,*,tiers=1,kind='hall',fine=True):
    wide=kind=='hall'
    hx,hy,bays=(6.16,3.22,5) if wide else (2.76,2.51,3)
    k=Mesh()
    terrace(k,m,(0,0,0),hx+.76,hy+.664,max(1.15,(z+.25)/s))
    for sign in (-1.,1.):
        fence(k,m,(sign*(hx+.52),-hy-.571,0),(sign*(hx+.52),hy+.505,0),fine=fine)
        fence(k,m,(sign*1.56,-hy-.571,0),(sign*(hx+.52),-hy-.571,0),fine=fine)
    floor=0.
    for j in range(tiers):
        sep=1.-min(j,2)*.121
        top=j==tiers-1
        h=3.48*sep if wide else 2.976*sep
        a,b=hx*sep,hy*sep
        if j:
            terrace(k,m,(0,0,floor),a+.62,b+.59,.41)
            fence(k,m,(-a-.441,-b-.465,floor),(a+.441,-b-.465,floor),.689*sep,fine=fine)
        storey(k,m,(0,0,floor),a,b,h,bays,closed=not wide and not top,fine=fine)
        if wide:
            storey(k,m,(0.,.707,floor),a*.858,b*.71,h*.912,bays,closed=True,fine=fine)
        rise=(2.59 if wide else 2.382)*sep*(1 if top else .87)
        hip(k,m,(0,0,floor+h+.297*sep),a+1.274*sep,b+1.056*sep,rise,
            'lake' if wide else ('jade' if top else 'blue'),finial=top and not wide,fine=fine)
        floor+=h+rise*.675
    obj=k.finish(name,g,center=False)
    obj.location=(x,y,z)
    obj.scale=(s,)*3
    return obj


def court(m,preview=False):
    g=group('水上楼观 · 前殿与双阙')
    hall(g,m,'中轴 · 碧瓦重檐',0.,12.86,2.20,1.,tiers=2,fine=not preview)
    for i,sign in enumerate((-1,1)):
        hall(g,m,'角楼 · '+str(i),sign*11.43,8.93,1.5,.904,
             tiers=2,kind='tower',fine=not preview)
        hall(g,m,'水榭 · '+str(i),sign*13.34,-.48,.86,.722,
             tiers=1,kind='tower',fine=not preview)
        hall(g,m,'后阁 · '+str(i),sign*7.36,22.27,5.05,.857,tiers=2,kind='tower',fine=False)
    return g
