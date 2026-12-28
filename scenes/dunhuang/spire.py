"""A four-sided crown, ridge scrolls and a tiered bronze finial above the cliff."""
from math import sin, cos, pi
from .stage import V, Mesh
from .joinery import RIGHT, UP, OUT


def crown(a,t):
    m = a.m
    rafters,cover,crest = a.layers[5:]
    half = t.half+t.overhang
    center = V((0,t.line+t.half,t.eave))
    n = 20 if a.lod else 14
    for i in range(4):
        out = V((sin(i*pi/2),-cos(i*pi/2),0))
        right = UP.cross(out)
        def p(u,v):
            perimeter = half*(1.-.981*v)
            wing = t.rise*(1.-v)**3*abs(u)**4
            return center+perimeter*(out+right*u)+UP*(wing+t.pitch*(.12*v+.88*v**2.32))
        def line(u):
            return [p(u,k/12) for k in range(13)]
        rows = [[p(2*j/n-1,k/12) for j in range(n+1)] for k in range(13)]
        cover.strip(rows,m['pan'],smooth=True)
        rafters.strip([[q-UP*.117 for q in row[::-1]] for row in rows],m['red'])
        for k in range(1,n):
            spine = line(2*k/n-1)
            cover.tube(spine, [.111-.091*j/12 for j in range(13)],m['ceramic'],6)
            rafters.tube([q-UP*.161 for q in spine],.068,m['pine'],6)
            end = spine[0]
            cover.rod(end,end+.055*out,.129,m['ash'],9)
        hip = line(-1)
        crest.tube([q+UP*.148 for q in hip],[.198-.078*k/12 for k in range(13)],m['ceramic'],9)
        crest.tube([q-UP*.187 for q in hip],.138,m['red'],8)
        face = rows[0]
        rafters.tube([q-UP*.13 for q in face],.125,m['red'],8)
        rafters.tube([q-UP*.227 for q in face],.053,m['indigo'],6)
        # A scroll with two smaller buds running back toward the finial.
        wing = hip[0]
        direction = (out-right).normalized()
        crest.tube([wing+UP*(.09+.48*u**1.83)+direction*(.36*u)
                    for u in (0,.27,.51,.74,.89,1.)],
                   [.186,.177,.15,.122,.094,.061],m['ceramic'],10)
        crest.ball(wing+direction*.36+UP*.556,.081,m['gold'])
        for u in (.085,.147):
            crest.turn(p(-1,u),[(.16,.088),(.16,.203),(.103,.277),(.096,.398),(.013,.489)],
                       m['tile'],8)
    point = center+UP*t.pitch
    profile = [(.013,-.273),(.44,-.237),(.39,-.063),(.32,.038),(.283,.178),(.327,.197),
               (.322,.243),(.249,.273),(.155,.486),(.14,.85),(.093,1.23),(.017,1.617)]
    crest.turn(point,profile,m['copper'],18)
    for j in range(5):
        h = .29+j*.237
        r = .223-j*.026
        crest.turn(point+UP*h,[(r*.53,0),(r,.072),(r,.116),(.76*r,.138),(.49*r,.18)],m['gold'],16)
    crest.ball(point+UP*1.52,(.092,.092,.129),m['gold'],14,9)
    return point.z+1.65
