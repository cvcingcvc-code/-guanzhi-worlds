"""Deterministic pressure signals. No sample import, instrument, score or codec processing."""
from functools import lru_cache

import numpy as np
from scipy.signal import butter, sosfilt, oaconvolve

from . import RATE, N

TAU = 2*np.pi


def seconds(duration):
    return np.arange(round(duration*RATE), dtype=float)/RATE


def stereo(n=N):
    return np.zeros((n, 2), dtype=np.float32)


def smooth(x):
    x = np.clip(x, 0., 1.)
    return x*x*(3.-2.*x)


def gate(t, attack, decay):
    return smooth(t/attack)*smooth((t[-1]-t)/decay)


def curve(t, knots, values):
    """Hermite interpolation with horizontal tangents at the knots."""
    if len(t) > 4096:
        # Slow envelopes have no audio-rate content. Evaluate the Hermite
        # interpolant every 32 samples and linearly interpolate the remainder.
        grid = np.r_[t[:-1:32], t[-1]]
        return np.interp(t, grid, curve_compact(grid, knots, values))
    return curve_compact(t, knots, values)


def curve_compact(t, knots, values):
    knots, values = np.array(knots), np.array(values)
    i = np.clip(np.searchsorted(knots, t)-1, 0, len(knots)-2)
    u = smooth((t-knots[i])/(knots[i+1]-knots[i]))
    return values[i]*(1.-u) + values[i+1]*u


def wandering(rng, t, spacing, spread):
    # Aperiodic modulation shared by different sizes of turbulent eddy.
    m = max(4, 1+round((t[-1]-t[0])/spacing))
    u = np.linspace(t[0], t[-1], m)
    return curve(t, u, np.exp(np.clip(rng.normal(size=m), -1.7, 1.7)*spread))


@lru_cache(maxsize=128)
def section(lo, hi):
    return butter(2, (lo, hi), 'bandpass', fs=RATE, output='sos')


def band(rng, n, lo, hi):
    """Power normalisation follows filtering, after discarding the startup transient."""
    warm = min(4096, max(50, round(3*RATE/lo)))
    a = sosfilt(section(lo, hi), rng.standard_normal(n+warm))[warm:]
    return a/max(1.e-8, np.sqrt(np.mean(a*a)))


def moving_band(rng, t, centre, width):
    """A gust through a slot. Quadrature noise follows the changing air speed."""
    phase = (TAU/RATE)*np.cumsum(centre)
    return (band(rng, len(t), 18, width)*np.sin(phase)
            + band(rng, len(t), 18, width)*np.cos(phase))


def stereo_offsets(pan):
    # Opposite ear is delayed. Maximum time difference 0.43 ms.
    return [round(max(0., pan*sign)*RATE*.00043) for sign in (1, -1)]


def put(a, tick, wave, gain=1., pan=0.):
    """Equal-power pan. Tick denotes the arrival at the near ear."""
    pan = min(1., max(-1., pan))
    theta = np.pi/4*(1.+pan)
    for c, delay in enumerate(stereo_offsets(pan)):
        start = tick+delay
        i, j = max(-start, 0), min(len(wave), len(a)-start)
        if j > i:
            weight = np.sin(theta) if c else np.cos(theta)
            a[start+i:start+j, c] += wave[i:j]*(weight*gain)


def air(a, rng, start, end, attack, tail, bands, profile, width=.52):
    """Stereo pressure field. Wider channels in the treble, correlated bass."""
    t = seconds(end-start)
    i = round(start*RATE)
    env = gate(t, attack, tail)*curve(start+t, *zip(*profile))
    env *= wandering(rng, t, .94, .18)
    for lo, hi, gain in bands:
        common = band(rng, len(t), lo, hi)
        pressure = gain*env*wandering(rng, t, .56, .153)
        diffuse = width*(.54 if hi < 280 else 1.)
        for ch in (0,1):
            side = band(rng, len(t), lo+2, hi+4)
            breeze = wandering(rng, t, .31, .084)
            a[i:i+len(t), ch] += pressure*(common*np.sqrt(1.-diffuse**2)+side*diffuse)*breeze


def grains(rng, t, density, hp, lp, decay):
    """Uncorrelated short contacts exciting a broad surface resonance."""
    strikes = np.zeros(len(t))
    k = int(density*t[-1])
    idx = rng.integers(0, len(t), k)
    strikes[idx] = rng.normal(size=k)*rng.uniform(.26, 1., k)
    u = seconds(decay*6)
    contact = band(rng, len(u), hp, lp)*np.exp(-u/decay)*smooth(u/.00034)
    a = oaconvolve(strikes, contact)[:len(t)]
    return a/max(1.e-7, np.sqrt(np.mean(a*a)))


def room(a, rng, start, end, width, length, height, rt, send):
    """An approximate empty room, with six early returns and decorrelated late tails.

    The dimensions are reference distances for sound design. Surface absorption
    and impulse responses were not measured at Mogao.
    """
    i, j = round(start*RATE), round(end*RATE)
    direct = a[i:j].copy()
    t = seconds(rt*1.23)
    mixing = 2*min(width, length, height)/343.
    for ear in (0,1):
        # Stochastic reflections lose high frequencies faster than low ones.
        noise = (band(rng, len(t), 85, 1540)*np.exp(-6.91*t/rt)
                 + .35*band(rng, len(t), 1450, 4310)*np.exp(-11.*t/rt))
        ir = noise*smooth((t-mixing)/.052)*smooth((t[-1]-t)/.051)
        ir *= .092/np.sqrt(np.sum(ir*ir))
        for path, amp in ((width, .41), (height, .29), (length, .234),
                          (width+height, .14), (length+width, .109), (2*length+height, .056)):
            delay = round(RATE*(path+rng.uniform(-.44,.44))/343.)
            ir[delay] += amp
        mono = .77*direct[:, ear]+.23*direct[:, 1-ear]
        late = oaconvolve(mono, ir)
        use = min(len(late), len(a)-i)
        a[i:i+use, ear] += send*late[:use]
