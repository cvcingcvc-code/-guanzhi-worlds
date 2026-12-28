"""Procedural non-musical objects. Signal gains are relative to a fixed air bed."""
import numpy as np
from scipy.signal import oaconvolve
from scipy.ndimage import uniform_filter1d

from . import RATE
from .acoustics import (TAU, air, band, curve, gate, grains, moving_band, put, room,
                        seconds, smooth, wandering)


def ridge(a, rng, night=False):
    """Several sizes of gust, separate near-ground sweep, no periodic loops."""
    if night:
        start, end = 54.85, 68.
        profile = [(55.,.49), (57.,.72), (58.6,1.09), (60.9,.79),
                   (63.1,.6), (65.,.75), (67.86,.4)]
        bands = [(54,139,.0048), (136,394,.0044), (388,731,.0017), (1110,2940,.00068)]
        gusts = [(55.6,3.9,-.38,246,.0029), (58.8,4.45,.44,395,.0021),
                 (63.6,3.88,.11,168,.0017)]
    else:
        start, end = 0., 10.5
        profile = [(0.,.84), (1.32,1.14), (3.43,.73), (5.91,.86), (8.21,1.1), (10.,.55)]
        bands = [(52,143,.0037), (123,340,.0043), (324,831,.0026),
                 (787,1514,.00123), (1492,4732,.0008)]
        gusts = [(.12,3.05,-.42,372,.0029), (1.3,2.39,.33,526,.0024),
                 (4.27,3.58,-.27,252,.0032), (6.22,3.19,.61,481,.0028)]
    air(a, rng, start, end, 1.75 if night else .44, 2.17, bands, profile)
    for onset, life, pan, hz, amount in gusts:
        t = seconds(life)
        breath = gate(t, .42*life, .59*life)*wandering(rng,t,.374,.14)
        centre = hz*(.65+.25*breath+.28*t/life)
        whoosh = moving_band(rng,t,centre,93.)
        put(a, round(RATE*onset), whoosh*breath, amount, pan)


def sand(a, rng, tick, pan, life, amount):
    t = seconds(life)
    # Short sand contacts on a much slower suspension of fine particles.
    fall = gate(t, life*.34, life*.648)*wandering(rng, t, .097, .24)
    dust = band(rng,len(t),767,2673) + .41*band(rng,len(t),2840,6150)
    surface = grains(rng, t, 710, 1070, 5940, .00143)
    put(a, tick, fall*(dust+.31*surface), amount, pan)


def caravan(a, rng, marks):
    for t, pan, length, v in ((.03,-.63,2.21,.0028), (.83,.31,1.84,.0021),
                              (2.4,.68,1.18,.0013), (5.92,-.17,1.74,.0012)):
        sand(a, rng, round(RATE*t), pan, length, v)
    for e in marks['dunes']['contacts']:
        # A split, compliant pad loading a bed of sand. The tonal part dies in 50 ms.
        t = seconds(.342)
        gain = (.80 if e['front'] else 1.)*e['size']**2
        gain *= (.45+.55*smooth(e['sample']/(2.8*RATE)))*(33./e['range_m'])
        squeeze = np.sin(TAU*(109*t-.19*(1.-np.exp(-57*t))))*np.exp(-24*t)
        load = .85*band(rng,len(t),77,257)*np.exp(-26*t)
        load += .46*band(rng,len(t),223,660)*np.exp(-32*t)
        shear = band(rng,len(t),441,1640)*np.exp(-19*t)*smooth(t/.029)
        wave = (load+.51*squeeze+.74*shear)*gate(t,.019,.119)
        put(a, e['arrive'], wave, .0097*gain*rng.uniform(.62,1.15), e['pan'])


def pooling(a, rng, marks):
    air(a, rng, 7.51, 19.35, 1.76, 2.36,
        [(87,221,.0034), (214,690,.0027), (772,1831,.001)],
        [(8.,1.),(11.1,.98),(14.2,.75),(17.9,.48)])
    air(a, rng, 8.64, 19.14, 1.74, 1.67,
        [(142,363,.0029), (337,969,.0031), (905,2610,.0021), (2630,4973,.00115)],
        [(8.6,.18),(11.,.23),(13.6,.63),(16.78,.92),(18.9,.81)], .67)
    for e in marks['oasis']['events']:
        gain = min(1.14, (36./e['range_m'])**.89)
        gain *= .19+.81*smooth((e['arrive']/RATE-8.8)/5.75)
        side = e['pan']
        if e['kind'] == 'water':
            t = seconds(rng.uniform(.58,.95))
            wash = (.83*band(rng,len(t),196,529)+.66*band(rng,len(t),611,1926)
                    + .18*grains(rng,t,295,1675,3780,.00234))*gate(t, .17, t[-1]-.17)
            wet = gain*(.66+20*max(0., e['value']))
            put(a, e['arrive']-round(.17*RATE), wash, .0046*wet, side)
            # Trapped small bubbles oscillating as they shrink. Local clusters follow a crest.
            for _ in range(int(rng.integers(5,18))):
                u = seconds(.121)
                radius = rng.uniform(.0022,.0077)
                rate = np.sqrt(3.*1.4*101325/998)/(TAU*radius)
                cycle = rate*(u-.0021*(1.-np.exp(-76*u)))
                pulse = .94*np.sin(TAU*cycle)*np.exp(-u*(49.+.036*rate))
                tick = .47*band(rng,len(u),1233,3872)*np.exp(-u*128.)
                liquid = (pulse+tick)*gate(u, .00067, .032)
                offset = round(rng.uniform(-.046,.31)*RATE)
                put(a,e['arrive']+offset,liquid,rng.uniform(.003,.0101)*wet,side+rng.uniform(-.08,.08))
        else:
            t = seconds(rng.uniform(.72,1.41))
            brush = (.65*band(rng,len(t),864,2414)+.78*band(rng,len(t),2355,5713)
                     +.41*grains(rng,t,220,1464,6590,.0036))
            brush *= gate(t,t[-1]*.413,t[-1]*.59)*wandering(rng,t,.073,.292)
            put(a, e['arrive']-round(.413*len(t)), brush,
                .00256*gain*(.58+1.5*e['value']), side)


def wood(a, rng, tick, pan, gain, size):
    """Friction catches and releases. Tension drops, individual sticks get further apart."""
    t = seconds(.36)
    force = np.zeros(len(t))
    x = .002
    while x < .225:
        force[round(x*RATE)] = rng.uniform(.29, 1.01)*np.exp(-x*5.1)
        x += rng.uniform(.0042,.0191)*(1.+x*4.3)
    u = seconds(.159)
    response = sum(amp*np.sin(TAU*f*size*u)*np.exp(-u*damp) for amp,f,damp in
                   ((1.,218,73), (.64,383,81), (.42,732,94), (.23,1362,126)))
    creak = oaconvolve(force, response)[:len(t)]
    creak += .71*band(rng,len(t),246,915)*np.exp(-t*24.)
    put(a,tick,creak*gate(t,.011,.117),gain,pan)


def architecture(a, rng, marks):
    air(a,rng,16.76,32.84,2.36,1.74,
        [(64,144,.0036), (125,411,.0034), (364,1201,.00174), (1171,3524,.00074)],
        [(16.9,.71),(20.6,1.03),(22.81,.62),(25.67,.85),(27.21,.66),(28.31,1.01),
         (29.,.71),(30.75,1.1),(32.4,.23)])
    for onset, life, hz, pan, gain in [(18.,3.9,302,-.53,.002),
                                      (22.68,3.64,586,.44,.0019),(26.82,2.18,479,-.11,.0021),
                                      (29.1,2.46,537,.47,.0018)]:
        t = seconds(life)
        env = gate(t,life*.557,life*.44)
        wave = moving_band(rng,t,hz*(.8+.28*env),101.)
        put(a,round(onset*RATE),wave*env,gain,pan)
    for shot in ('cliff', 'eaves'):
        for e in marks.get(shot,{}).get('timber',[]):
            gain = .0092*(2.76/e['range_m'])**.57
            strength = .19+1.96*abs(e['angular_speed_rad_s'])
            wood(a, rng, e['arrive'], e['pan'], gain*strength, rng.uniform(.871, 1.07))


def chamber(a, rng):
    # Enter from open air. A couple of high, glancing returns as the lens tilts up.
    air(a,rng,30.91,46.09,2.07,2.11,
        [(64,117,.0021),(131,292,.00224),(337,771,.00112),(1181,2201,.00028)],
        [(31.,.72),(33.66,.56),(36.48,.29),(38.1,.41),(40.8,.77),(43.03,.35),(45.2,.64)], .37)
    for onset, life, pan, hz, amount in [(32.1,3.17,-.21,220,.00066),
                                         (37.85,5.2,.36,334,.00085)]:
        t = seconds(life)
        gust = moving_band(rng,t,hz*(.85+.224*t/life),66.)
        put(a,round(onset*RATE),gust*gate(t,life*.6,life*.49),amount,pan)
    room(a,rng,30.91,46.09,6.5,8.6,5.9,1.39,.7)


def costumes(a, rng, marks):
    air(a,rng,43.03,57.31,2.62,3.4,
        [(104,331,.0027),(362,916,.0017),(910,1906,.00078)],
        [(43.,.39),(46.2,.99),(49.83,.6),(51.76,.53),(53.57,1.03),(55.99,.51)],.51)
    colours = {'绯霞':(331,1070,1.2), '碧烟':(424,1350,.96), '檀金':(523,1540,.79),
               'palm.L':(781,2120,.53), 'ankle.L':(660,1478,.69)}
    for e in marks['flight']['events']:
        lo, hi, amount = colours[e['source']]
        speed = e['relative_m_s']
        duration = rng.uniform(.61,1.12) if e['source'] in ('绯霞','碧烟','檀金') else rng.uniform(.352,.587)
        t = seconds(duration)
        env = gate(t,.41*duration,.6*duration)
        folds = wandering(rng,t,.047,.18)
        slip = moving_band(rng,t,hi*(.76+.27*env),269.)
        flutter = band(rng,len(t),.75*lo,.87*hi)+.39*band(rng,len(t),hi,3180)
        catch = grains(rng,t,352,1.2*hi,4690,.00209)
        # A moving contact patch changes the area exciting the fabric.
        # Smooth the contact density so individual grains don't sound like clicks.
        rub = uniform_filter1d(np.abs(catch), size=round(.0087*RATE))
        patch = np.exp(-.5*((t-.343*duration)/(.127*duration))**2)
        flutter += .23*band(rng,len(t),3115,5572)+.16*slip+.14*patch*catch
        flutter *= env*folds*(.83+.43*patch*rub)
        gain = amount*(.29+1.78*speed)*(3.4/e['range_m'])**.73
        put(a,e['arrive']-round(.41*len(t)),flutter,.00425*gain,e['pan'])
    room(a,rng,43.03,57.31,6.5,8.6,5.9,1.12,.56)


def backfill(a,rng,marks):
    for event, life, gain in zip(marks['night']['events'],(2.44,2.86),(.0021,.00158)):
        sand(a,rng,event['arrive']-round(.34*life*RATE),event['pan'],life,gain)


def bronze(rng, event):
    """One passive striker impact, approximating a cast, lobed ring.

    First flexural mode of a thin, free circular ring used only for scale.
    Higher damped modes and small splits account for an irregular casting.
    """
    scale = event['scale']
    radius = .2055*scale
    thick = .025*scale
    speed = np.sqrt(110.e9/(12.*8800.))
    f2 = 6/np.sqrt(5.)*speed*thick/(TAU*radius*radius)
    t = seconds(4.07)
    signal = np.zeros(len(t))
    d = event['range_m']
    energy = .308*scale*event['approach_rad_s']
    # Inharmonic velocity responses. The same housing keeps its resonances at every hit.
    for factor, amplitude, decay in ((.664,.515,.842),(1.,.732,1.53),(1.378,.27,.861),
                                     (2.572,.515,.592),(3.177,.18,.39),(4.961,.238,.196),
                                     (6.883,.165,.169),(8.096,.14,.14),(10.237,.09,.125),
                                     (15.71,.073,.05)):
        f = f2*factor
        phase = TAU*f*(t+.000032*(1.-np.exp(-t/.038)))
        split = .0017+.0041*np.sin(f*.007)**2
        mode = np.sin(phase)+.351*np.sin(phase*(1.+split))
        hardness = .87+.39*np.tanh((energy-.2)*5.4)
        loss = np.exp(-(.000072*d+.0035/hardness)*factor**2)
        excitation = rng.uniform(.825,1.08)*(hardness if factor > 2. else 1.)
        signal += excitation*amplitude*loss*mode*np.exp(-t/(decay*scale))
    contact = band(rng, len(t[:round(.071*RATE)]), 853, 3524)
    signal[:len(contact)] += .48*contact*np.exp(-t[:len(contact)]*154)
    signal *= gate(t, .00275, .42)
    return signal, f2, energy


def cast(a, rng, marks):
    """All registered shell collisions. A short eave reflection follows the direct path."""
    for shot in ('cliff','eaves'):
        for event in marks.get(shot,{}).get('events',[]):
            signal, f2, speed = bronze(rng,event)
            pan = event['pan']
            distance = event['range_m']
            amount = .0176*(2.78/distance)**.69*(speed/.26)**1.03
            if shot == 'eaves' and not event['primary']:
                amount *= .42
            put(a,event['arrive'],signal,amount,pan)
            bounce = round((.018+.0097*pan)*RATE)
            put(a,event['arrive']+bounce,signal,.156*amount,-.61*pan)
            put(a,event['arrive']+round(.059*RATE),signal,.084*amount,.23-pan*.37)
    room(a,rng,26.63,34.14,4.8,8.5,6.4,.749,.36)
