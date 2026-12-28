"""A walk into painted mountains. +Y upstream, Z up, metres."""
from math import sin,pi
from .stroke import Ink
from .water import midline, stream
from .clouds import sky
from . import mountains,banks,grove,falls,landing,doe
from scenes.dunhuang import stage


def pose(t):
    y=-16.+32.*t
    eye=(midline(y)*.763,y,2.724-.674*sin(pi*t)+.238*t)
    join=max(0.,(t-.663)/.337)
    join=join**2*(3.-2.*join)
    dest=(midline(y+11.2)*(.78-.161*sin(pi*t)**2)*(1.-join),
          y+11.2+3.*join,2.147+.139*t+.562*join)
    return eye,dest,0.


def build(sc,preview=False):
    sc.frame_start,sc.frame_end,sc.render.fps=1,216,24
    sc['dh_mural']=True
    sc.view_settings.view_transform='Standard'
    sc.view_settings.look='None'
    sc.view_settings.exposure=0.
    ink=Ink(sc)
    sky(sc,ink)
    stream(ink)
    mountains.build(ink)
    ledges=banks.build(ink)
    doe.build(ink,ledges[6])
    grove.build(ink)
    falls.build(ink)
    landing.build(sc,ink,preview)
    cam=stage.camera(sc,ink.group,'DH_青绿游春',*pose(0.)[:2],35.)
    stage.track(sc,cam,pose,step=5)
