"""An original dancer holding a pear-shaped lute behind the shoulders."""
from . import dance, face, dress, lute, drape
from .paint import Painter, collection


def begin(sc):
    group = collection(sc,'画中 · 反弹琵琶')
    tracks = [(f,dance.locate(f)[0]) for f in dance.STEPS]
    rig = dance.rig(group,tracks)
    return Painter(sc,tracks,rig,group)


def build(sc,preview=False):
    p = begin(sc)
    face.build(p)
    dress.build(p)
    lute.build(p)
    drape.build(p)
    return p.rig
