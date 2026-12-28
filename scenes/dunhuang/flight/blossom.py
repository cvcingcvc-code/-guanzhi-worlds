"""A few cupped, veined petals carried out of the hand by the +X gust."""
from math import exp, pi, sin

from .form import V, X, Y, Z, Clay, blend, ramp, ts
from . import pose


def petal(group, materials, number, size):
    clay = Clay(mat='silk')

    def surface(t, s):
        return V(((t - .42) * size, .34 * size * s * sin(pi*t)**.69,
                  size * (.18 * s**2 * sin(pi*t) + .27 * t**3 - .09 * sin(pi*t))))

    rows = [[surface(t, 2.*s - 1.) for s in ts(10)] for t in ts(14)]
    clay.sheet(rows, lambda j, i: blend('c93126', 'ffdfbb',
               .18 + .58*sin(pi*j/14)**.79 + .22*(1. - abs(i-5)/5)))
    clay.pipe([surface(t, .0) + Z*.00009 for t in ts(16)], .00031, 'ffcc73', 'gold', n=4)
    return clay.finish(group, f'散华 · {number:02}', materials)


def scatter(group, materials):
    """Animation in world space, after release. No playback handler needed."""
    # Keep the petals away from the silhouettes of both moving hands. Values
    # are release frame, length, offset, wind speed, spin, fall speed, phase.
    paths = [
        (88, .0607, -.0082, .345, 2.226, .620, -.529),
        (109, .0467, .0196, .300, 2.332, .569, -.529),
        (119, .0557, .0056, .390, 2.037, .569, -.335),
        (136, .0543, .0208, .480, 2.612, .518, -.335),
        (154, .0477, -.0147, .525, 1.883, .518, .052),
        (178, .0385, .0079, .570, 2.928, .390, -.335),
        (193, .0439, .0049, .660, 2.964, .390, -.723),
    ]
    for j, (release, size, offset, speed, spin, terminal, phase) in enumerate(paths):
        ob = petal(group, materials, j+1, size)
        p = pose.FLOWER + V((offset, -.045, .059))
        origin = pose.transform(release) @ pose.matrices(release)['Wrist.R'] @ p
        ob['release'] = release
        ob['size_m'] = size
        for f in range(release-2, 293, 3):
            t = max(0., (f-release)/24.)
            # Integrate v' = k*(terminal - v) with a slight initial updraft.
            x = speed*(t - .31*(1.-exp(-t/.31))) + .047*(sin(4.7*t + phase)-sin(phase))
            depth = -.4*(1.-exp(-2.1*t)) - .069*t + .047*sin(4.1*t)
            z = -terminal*t + (.34+terminal)*.30*(1.-exp(-t/.30)) + .037*sin(4.4*t)
            ob.location = origin + X*x + Y*depth + Z*z
            ob.rotation_euler = (1.04 + .87*sin(phase+spin*t), 1.35 + spin*t,
                                 phase + 1.14*sin(3.7*t))
            ob.scale = (ramp(t/.18),)*3
            for field in ('location', 'rotation_euler', 'scale'):
                ob.keyframe_insert(field, frame=f)
        ob.hide_render = True
        ob.keyframe_insert('hide_render', frame=release)
        ob.hide_render = False
        ob.keyframe_insert('hide_render', frame=release+1)
