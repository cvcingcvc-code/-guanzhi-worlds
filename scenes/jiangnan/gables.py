"""Courtyard gable openings above the abutments, and turned tile returns on the stepped walls."""
from random import Random
from math import cos,sin,pi,sqrt
from meshkit import Mesh,V,X,Y,Z,TAU
from .blocks import stamp


def wheel(k,c,side,r,m,trim):
    # A recessed insert in the near-white plaster, with a circular brick surround.
    out=X*side
    k.rod(c-out*.022,c+out*.043,r*.989,m['shade'],48)
    k.rod(c+out*.041,c+out*.05,r*.932,trim,48)
    def at(t,r,d):
        return c+(Y*cos(t)+Z*sin(t))*r+out*d
    for i in range(32):
        a=TAU*i/32+.004
        b=TAU*(i+1)/32-.004
        ring=[at(a,r*.938,-.014),at(a,r*1.174,-.014),at(b,r*1.174,-.014),at(b,r*.938,-.014)]
        stamp(k,ring[::side],out*(.118+.01*sin(i*19)),m['mortar'] if i%4 else m['stone'])
    for j,w,d,mat in [(1.171,.017,.123,'mortar'),(.951,.026,.115,'tile'),(.851,.013,.087,'timber')]:
        k.tube([at(t*TAU/64,j*r,d) for t in range(65)],w,m[mat],8)
    for i in range(8):
        a=TAU*i/8
        near=at(a,r*.622,.076)
        k.tube([near+r*.231*(Y*cos(t*TAU/22)+Z*sin(t*TAU/22)) for t in range(23)],.014,m['timber'],6)
        k.rod(at(a,.862*r,.095),at(a,.953*r,.095),.016,m['timber'],6)
    k.tube([at(t*TAU/32,.38*r,.079) for t in range(33)],.018,m['timber'],6)
    for i in [-1,0,1]:
        shift=i*r*.157
        half=sqrt((.38*r)**2-shift**2)
        k.rod(c+out*.077+Y*shift-Z*half,c+out*.077+Y*shift+Z*half,.014,m['timber'],6)
        k.rod(c+out*.086+Z*shift-Y*half,c+out*.086+Z*shift+Y*half,.012,m['timber'],6)


def vent(k,c,side,w,h,m,paper):
    out=X*side
    k.block(c+out*.035,(.103,w,h),m['mortar'])
    k.block(c+out*.067,(.11,w-.104,h-.129),m['timber'])
    k.block(c+out*.122,(.025,w-.216,h-.24),paper)
    for z in (-h*.5,h*.5):
        k.block(c+out*.054+Z*z,(.23,w+.19,.096),m['stone'])
    for j in (-2,-1,0,1,2):
        k.block(c+out*.145+Y*(w-.211)*j/6,(.047,.042,h-.186),m['timber'])
    for j in [-1,1]:
        k.block(c+out*.142+Z*(h-.21)*.313*j,(.048,w-.172,.042),m['timber'])


def gables(b,g,m):
    if not b.wings:return
    trim,window=Mesh(),Mesh()
    rng=Random(b.seed+579)
    for s in b.wings:
        x=s*b.w*.5
        half=.5*b.depth
        if b.key==(-1,6) and s==-1:
            wheel(window,V((x,half-.246,6.303)),s,.703,m,m['paper'][0])
            for v in (-.41,.41):
                vent(window,V((x+s*.118,half-.246+v,8.168)),s,.512,.341,m,m['shade'])
        elif b.key==(1,6) and s==1:
            for j in (-1,1):
                vent(window,V((x,half+j*.769,5.183)),s,1.034,1.548,m,m['paper'][1])
            wheel(window,V((x+s*.118,half,7.613)),s,.331,m,m['shade'])
        elif b.i in (2,3,4,8):
            vent(window,V((x,half,b.h-.825)),s,.864,.793,m,m['paper'][0])
        for side in (-1,1):
            for j,(lo,hi,z) in enumerate([(0,.25,1.),(.25,.61,.743),(.61,1.09,.448)]):
                a,d=sorted([half+side*half*lo,half+side*half*hi])
                h=b.h+b.rise*z+.625
                # Weather boards project; grey bands and a short terminal turn are visible from below.
                trim.block((x,(a+d)*.5,h-.198),(.291,d-a+.012,.047),m['mortar'])
                n=round((d-a)/.152)
                for i in range(n):
                    y=a+(i+.5)*(d-a)/n
                    trim.rod((x-.251,y,h+.078),(x+.251,y,h+.078),.056,rng.choice(m['runs']),9)
                end=half+side*half*hi
                if j==0 or j==2:
                    p=V((x,end,h+.086))
                    trim.tube([p-Y*.18*side,p,p+Y*.102*side+Z*.094,p+Y*.13*side+Z*.187],
                              [.096,.109,.062,.009],m['runs'][0],10)
                if j>0:
                    for jx in [-1,1]:
                        trim.block((x+.118*jx,end-.095*side,h-.327),(.053,.145,.179),m['mortar'])
        edge=V((x,half,b.h-.356))
        trim.block(edge,(.292,b.depth+.11,.071),m['mortar'])
    b.fit(window,'漏窗与砖套',g,.003)
    b.fit(trim,'封火墙 · 线脚与挑头',g,.003)
