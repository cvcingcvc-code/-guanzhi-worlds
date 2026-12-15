"""The S05 axial crossings, rebuilt with deep arched soffits and dressed stones."""
from meshkit import V, Z, X, Mesh, bpy, group, pi, sin, cos
from terrace import Screen

def build(m):
    g=group('19 · 玉带三桥')
    for x,w in [(0,6.74),(-20,4.7),(20,4.7)]:
        old=bpy.data.objects['三桥 · '+str(x)]
        old.hide_render=old.hide_viewport=True
        rail=Screen(g,m)
        stone,pavers=Mesh(),Mesh()
        def point(dx,s,off=0):
            return V((x+dx,-75+s,.045+1.46*max(0,1-(s/10)**2)**1.28+off))
        def arch(s):
            return .897-2.263*(s/8)**2
        for side in (-1,1):
            for k in range(10):
                lo,hi=-10+k*2,-8+k*2
                rail.rail(point(side*(w-.206),lo),point(side*(w-.206),hi),2.56)
                for j in range(2):
                    edge=[]
                    for v in (.005,.5,.995):
                        s=lo+j+v
                        q=point(side*w,s)
                        f=V((side,0,0))
                        z=arch(s)
                        L=V((q.x,q.y,z))
                        edge.append([L-f*.146,L+f*.026,q+f*.026,q-f*.146])
                    stone.strip(edge,m['lion' if (2*k+j)%3 else 'alabaster'],True)
                    stone.strip([[point(side*(w+b),lo+j+t,u) for b,u in
                                  [(-.443,-.059),(.169,-.059),(.169,.105),(-.443,.105)]]
                                 for t in (.002,.998)],m['stone'],True)
                    # Following the vault, each pale voussoir reads against the dark reveals.
                    stone.strip([[V((x+side*(w+b),-75+lo+j+t,arch(lo+j+t)+u)) for b,u in
                                  [(-.084,-.063),(.122,-.063),(.122,.22),(-.084,.22)]]
                                 for t in (.007,.997)],m['stone'],True)
            stone.block((x,-75+side*9.015,-.952),(2*w+.09,2.227,1.95),m['ashlar'])
        stone.strip([[(x+dx,-75+s,arch(s)) for dx in (w,-w)] for s in [k*.25 for k in range(-40,41)]],m['ashlar'])
        stone.strip([[point(dx,j*.25,-.047) for dx in (-w,w)] for j in range(-40,41)],m['snow'])
        nx=8 if not x else 5
        length=(2*w-.868)/nx
        for j in range(24):
            for k in range(nx):
                a=length*(k-nx/2)
                pavers.strip([[point(a+u,(j+t)*20/24-10,h) for u,h in
                               [(.005,-.096),(length-.005,-.096),(length-.005,0),(.005,0)]]
                              for t in (.007,.993)],m['road' if x==0 or k not in (0,nx-1) else 'snow'],True)
        rail.finish('玉带 '+str(x))
        stone.finish('拱券 · '+str(x),g,.012)
        pavers.finish('桥面与纵缝 · '+str(x),g,.007)
