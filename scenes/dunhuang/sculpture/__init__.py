"""Seven original polychrome clay figures for the nested west-wall niche."""
from .form import Figure, Workshop
from . import seated, attendants


def build(sc, preview=False):
    m = Workshop(sc,preview)
    main = Figure(m,'主尊',(0.,7.29,0.),lod=2)
    seated.build(main)
    attendants.build(m)
