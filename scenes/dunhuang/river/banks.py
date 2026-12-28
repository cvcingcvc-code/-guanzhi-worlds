"""Sand spits and clustered stepping stones. Bank ornaments sit directly on these ledges."""
from random import Random
from math import sin,cos,pi,exp
from .stroke import V,Z,Mesh,steps,bands,line
from .water import edge

# Side, Y, half-length, cut-bank width, top height, cap mineral.
BARS=(
    ( 1.,-8.28,2.87,1.21,.46,1),(-1.,-5.5,3.23,1.15,.39,0),
    ( 1.,-2.49,1.21,1.19,.59,2),(-1.,-1.05,2.06,1.43,.44,2),
    (-1., 3.39,1.72,1.09,.66,1),( 1., 3.61,3.18,1.72,.53,0),
    (-1., 9.81,3.07,1.43,.344,0),( 1.,10.33,2.33,1.18,.374,2),
    (-1.,14.27,1.43,.88,.534,1),( 1.,15.06,1.83,1.52,.606,1),
    (-1.,19.26,2.59,1.35,.483,0),( 1.,20.27,1.59,1.28,.384,0),
    (-1.,24.03,1.56,1.06,.371,1),( 1.,24.66,3.41,1.69,.39,2),
    (-1.,26.58,1.21,1.22,.34,0),
)


def coloured_stone(k,ink,q,p,w,d,h,cool):
    colours=('543e33','9b613b','cc8553','e2b775','f1db9e') if not cool else (
             '193e43','2a605b','47807a','8fb29a','bec89a')
    n=q.randint(7,10)
    ring=[]
    for t in steps(n)[:-1]:
        a=2*pi*t
        ring.append(V((w*cos(a)*q.uniform(.77,1.16),d*sin(a)*q.uniform(.8,1.21),0.)))
    ring.append(ring[0])
    rows=[]
    for r,t,s in ((.97,0.,0.),(1.,.189,.012),(.834,.447,-.013),(.726,.769,.128),
                  (.44,.921,.067),(0.,1.,.04)):
        rows.append([p+u*r+Z*(h*t)+V((s*w,.086*t*d,.0)) for u in ring])
    bands(k,rows,[ink(c) for c in colours])
    line(k,[p+Z*.009 for p in rows[3][:n//2+2]],min(.024,.038*w),ink(colours[0]))


def build(ink):
    g=Random(239)
    ledges=[]
    for j,(s,y,L,w,h,c) in enumerate(BARS):
        k=Mesh()
        theta=g.random()*pi
        def ring_point(t,r,z):
            a=t*2*pi
            yy=y+L*r*sin(a)*(1.+.064*sin(3.*a+theta))
            q=.684*w+w*r*cos(a)*(1.+.104*cos(5.*a+theta)+.046*sin(11.*a+theta))
            width=edge(1.,yy)-edge(-1.,yy)
            q=max(q,-max(0.,.48*(width-7.)))
            if j==6 and q<-.094:
                # A small cut where the doe can reach the water below her front feet.
                q+=.17*exp(-((yy-9.66)/.82)**2)*min(1.,(-q-.094)/.265)
            z*=1.+(.103*sin(theta+4.*a)+.089*cos(7.*a))*min(1.,max(.0,8.*(r-.771)))
            return V((edge(s,yy)+s*q,yy,z))
        palette=(('814a34','bb713c','e8ad5c','924a34','f1ce8c','e7b867','edd49e'),
                 ('553b33','9a4933','d58549','7d3428','d6ac71','d7c07a','d6c582'),
                 ('5a4b37','a07148','d89350','6f4532','b1bd83','8db583','86ab76'))[c]
        rows=[[ring_point(t,r,z*h) for t in steps(48)] for r,z in
              ((1.,-.14),(.974,.177),(.933,.355),(.871,.572),(.855,.631),
               (.84,.882),(.787,.969),(.023,1.))]
        bands(k,rows,[ink(col) for col in palette])
        line(k,rows[4],.016,ink('704231'),phase=j,end=.55)
        for i in range(g.randint(3,7)):
            at=g.uniform(.294,.42) if i%3 else g.uniform(.56,.715)
            p=ring_point(at,.981,.0)
            width=g.uniform(.134,.401)
            coloured_stone(k,ink,g,p-Z*.068,width,width*g.uniform(.52,1.49),
                          width*g.uniform(.62,1.67),(c==2) ^ (i%3==1))
        for i in range(6):
            a=g.uniform(.25,.76)
            path=[]
            for t in steps(12):
                path.append(ring_point(a+.093*t,.54-.139*sin(t*4.39),h+.015+.003*i))
            line(k,path,.011,ink(g.choice(('966334','c49145','627e58'))),i+j)
        ledges.append(ink.put(k,'沙汀 · 积石 '+str(j+1)))
    return ledges
