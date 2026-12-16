"""Adapt a checked bay into the principal facade, with linked repeat families."""
from meshkit import Mesh, X, V, group, bpy, Z
from carpentry import BAY, HALL, bay, ties, expose
from joinery import sockets, doors
from palette import finish

def repeat(g,build,positions):
    previous=set(g.objects)
    build()
    items=list(set(g.objects)-previous)
    for obj in sorted(items,key=lambda o:o.name):
        for j,pos in enumerate(positions):
            if not j:
                start=obj.location.copy()
                instance=obj
            else:
                instance=obj.copy()
                g.objects.link(instance)
            instance.location=start+X*pos

def flank(g,m,span):
    panel=Mesh()
    for h,d,t,key in [(.61,.51,1.22,'ashlar'),(1.25,.61,.104,'stone'),(1.687,.53,.78,'red'),
                      (2.131,.62,.166,'lapis'),(2.241,.734,.107,'wood'),(2.297,.76,.039,'gold')]:
        panel.block((0,-16.04,8.1+h),(span,d,t),m[key])
    for s in (-1,1):
        panel.block((s*(span/2-.089),-16.197,9.736),(.173,.41,.873),m['lacquer'])
    panel.finish('槛窗 · 下碱与风槛',g,.01)

def main(m,upper=False):
    g=group('11 · 承霁殿 · 额枋斗栱')
    expose(68,upper)
    col=[(i-5.5)*BAY for i in range(12)]
    sockets(g,m,col)
    ties(g,m,68)
    # Use a single copy of each column-head cluster at shared boundaries.
    bay(g,m,xc=-5*BAY,tag='一层 · 西端',right=False,detail=False)
    for start,end,label,rich in [(-4,-3,'梢',False),(-3,3,'心',True),(3,5,'梢',False)]:
        repeat(g,lambda:bay(g,m,tag='一层 · '+label,right=False,detail=rich),[i*BAY for i in range(start,end)])
    bay(g,m,xc=5*BAY,tag='一层 · 东端',right=True,detail=False)
    b=group('12 · 承霁殿 · 隔扇与槛窗')
    a=63/11
    swatches=[m['paper'],finish('茶绢',(.201,.151,.093),.82,0,.11),finish('青纱',(.068,.087,.09),.79),
              finish('素纱',(.231,.193,.135),.81,0,.084)]
    for i,places in enumerate([[0],[-1,1],[-4,-3,2,4,5],[-5,-2,3]]):
        local=dict(m,paper=swatches[i])
        def make():
            doors(b,local,w=a,window=i>1,detail=i<=1,tag=['明间','次间','槛窗','侧窗'][i])
            if i>1:
                flank(b,m,a)
        repeat(b,make,[x*a for x in places])
    return b
