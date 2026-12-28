"""The caravan, the spring and the return to the dunes. Units are metres."""

from scenes.dunhuang.stage import camera, track
from . import atmosphere, terrain


def build(scene, shot, *, preview=False):
    if shot not in {'dunes', 'oasis', 'night'}:
        raise ValueError(shot)
    group = atmosphere.light(scene, shot, preview)
    scene['wind_mps'] = [3.6, 0., 0.]
    if shot == 'oasis':
        from . import oasis
        pose, lens = oasis.set_up(scene, preview)
    else:
        pose, lens = terrain.set_up(scene, shot, preview)
    eye, target, _ = pose(0.)
    cam = camera(scene, group, 'DH_' + shot, eye, target, lens)
    track(scene, cam, pose, step=3)
