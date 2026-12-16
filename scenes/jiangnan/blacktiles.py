"""Canal roofs. Concave pans and overturned cover tiles sit on a separate timber deck."""
from math import pi,sin,cos
from random import Random
from meshkit import Mesh,X,Y,Z,V
from palette import finish


def materials(m):
    tones=[(.023,.028,.031),(.041,.046,.047),(.032,.035,.039),(.068,.067,.059)]
    m['runs']=[finish('小青瓦 · '+t,c,.385) for t,c in zip(['黛','铅','玄','古'],tones)]
    m['mortar']=finish('屋脊 · 灰泥',(.159,.146,.124),.714)


def cover(b,g,m,revision):
    k,end,bed=Mesh(),Mesh(),Mesh()
    rng=Random(b.seed+862)
    close=b.i in (2,3,4,6,7,8)
    left=-b.w*.5-((-.045 if revision>=10 else .05) if -1 in b.wings else .252)
    right=b.w*.5+((-.045 if revision>=10 else .05) if 1 in b.wings else .252)
    half=.5*b.depth
    n=round((right-left)/.211)
    pitch=(right-left)/n
    def tile():return rng.choices(m['runs'],weights=[4,2,5,1])[0]
    for side in (-1,1):
        lip=(.79+b.gallery*.61+b.jetty if side==-1 else .54)
        run=half+lip
        def pt(x,q,h=0):
            return V((x,half+side*q,b.height(q,x)+h))
        # Ease the corners up along the barge. Avoid perfectly aligned eave faces.
        for x in [left,right]:
            pts=[pt(x,q,-.047) for q in [run*t/16 for t in range(17)]]
            bed.tube(pts,.082,m['tile'],10)
        for j in range(n+1):
            x=left+pitch*j
            finish_q=run+rng.uniform(.005,.037)
            count=round(run/.309) if close else 6
            rings=7 if close else 4
            r=.29*pitch
            # Shingled upper runs with brows at the overlap.
            mat=tile()
            rows=[]
            for i in range(count+1):
                q=i*finish_q/count
                rows.append([pt(x+r*cos(pi*z/rings),q,.032+r*sin(pi*z/rings)) for z in range(rings+1)])
            k.strip(rows if side<0 else rows[::-1],mat,False,True)
            if close:
                end.tube(rows[-1],.012,mat,6)
                if side<0:
                    for ii in range(2,len(rows)-1,2):
                        end.tube(rows[ii],.0067,mat,4)
            if j<n:
                mat=tile()
                # Water flows into these shallow troughs, not a continuous flat black plane.
                rows=[]
                for i in range(count+1):
                    q=i*(finish_q+.016)/count
                    rows.append([pt(x+pitch*(.125+u*.75),q,.018+.026*(u*2-1)**2)
                                 for u in [0.,.25,.5,.75,1.]])
                k.strip(rows if side>0 else rows[::-1],mat,False,True)
                if close:
                    end.tube(rows[-1],.011,m['runs'][2],6)
            if j%3==1 and side==-1:
                a=pt(x,run-.095,-.154)
                c=pt(x,half-.03,-.177)
                bed.rod(a,c,.056,m['timber'],10)
        edge=[pt(left+(right-left)*i/20,run-.13,-.123) for i in range(21)]
        bed.tube(edge,.076,m['timber'],10)
    # A dry ridge with a grey mortar bed and two narrow returns.
    long=[(left+(right-left)*k/24) for k in range(25)]
    path=[pt(x,0,.04+.166*(2*abs(x)/(right-left))**8) for x in long]
    bed.tube(path,.168,m['tile'],14)
    bed.tube([p+Z*.147 for p in path],.061,m['mortar'],10)
    bed.tube([p+Z*.209 for p in path],.071,m['runs'][0],12)
    for s,point in ((-1,path[0]),(1,path[-1])):
        bed.tube([point-Z*.03,point+Z*.14+X*(s*.094),point+Z*.279+X*(s*.161),
                  point+Z*.321+X*(s*.224)],[.134,.138,.076,.005],m['runs'][2],12)
    b.fit(k,'覆瓦与仰瓦',g)
    b.fit(end,'瓦舌与搭头',g)
    b.fit(bed,'清水脊与飞椽',g)
