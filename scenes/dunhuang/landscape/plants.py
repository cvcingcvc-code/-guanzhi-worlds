"""Wind-driven willows, columnar poplars and rushes grown on the dry side of the spring."""
from math import cos, pi, sin
from random import Random

import bpy
import numpy as np

from scenes.dunhuang import stage
from scenes.snow.meshkit import Mesh, V, X, Y, Z, attach, group
from .oasis import height, ordinate, shore


def pigments():
    items = {'皮': (.082, .042, .022), '枝': (.127, .084, .032),
             '苍': (.052, .114, .031), '柳': (.128, .241, .042),
             '杨': (.263, .322, .063), '金': (.477, .398, .079),
             '苇': (.201, .249, .068), '草': (.128, .158, .032),
             '苞': (.492, .313, .134), '絮': (.717, .527, .214)}
    m = {}
    for key, rgb in items.items():
        leaf = key not in ('皮', '枝')
        p = stage.paint('河岸 · '+key, rgb, .723 if leaf else .89)
        if leaf:
            # A little light through a blade. Do not sample the foliage as scene lights.
            shader = p.node_tree.nodes['Principled BSDF']
            shader.inputs['Emission Color'].default_value = (*rgb, 1.)
            shader.inputs['Emission Strength'].default_value = .19
            p.cycles.emission_sampling = 'NONE'
        m[key] = p
    return m


def axis(angle):
    return V((cos(angle), sin(angle), 0))


def gust(ob, amplitude, phase):
    """A pair of bent poses with time-varying weights. Roots remain at rest."""
    ob.shape_key_add(name='静', from_mix=False)
    rest = np.empty((len(ob.data.vertices), 3), dtype='f')
    ob.data.vertices.foreach_get('co', rest.ravel())
    x, y, z = rest.T
    w = amplitude*np.maximum(z/z.max(), 0.)**1.43
    angle = phase+.382*x+.17*y+.23*z
    for offset, name in ((0., '迎'), (pi*.5, '随')):
        key = ob.shape_key_add(name=name, from_mix=False)
        key.slider_min = -1.
        xyz = rest.copy()
        xyz[:, 0] += w*np.sin(angle+offset)
        xyz[:, 1] += .23*w*np.cos(angle+offset)
        xyz[:, 2] -= .12*w*np.sin(angle+offset)
        key.data.foreach_set('co', xyz.ravel())
        for f in [*range(1, 217, 3), 216]:
            t = (f-1)/24
            key.value = (.766-.17*cos(1.38*t))*cos(1.38*t+.23*sin(2.96*t+phase)+offset)
            key.keyframe_insert('value', frame=f)
    ob['bend_m'] = amplitude


def rushes(rng, m, kind):
    k = Mesh()
    for j in range(rng.randint(32, 48)):
        angle = j*2.39996+rng.random()*.648
        u, v = axis(angle), axis(angle+pi*.5)
        spread = rng.random()**.44
        p = u*(.448*spread)-Z*.163
        up = rng.uniform(1.08, 1.79)*(1.-.381*spread)
        width = v*rng.uniform(.023, .057)
        tip = u*(.572*spread)+X*.268
        rows = []
        for t in (0., .26, .58, .86, 1.):
            q = p+Z*(up*t*(1.358-.358*t))+tip*(t*t)
            w = width*(1.-t**3.2*.98)
            rows.append([q-w, q+w])
        k.strip(rows, m[rng.choice('草苇柳杨苇苇金' if kind%2 else '苇草草柳柳苇')], smooth=True)
    for j in range(rng.randint(3, 7)):
        p = axis(j*2.39996)*rng.uniform(.057, .32)-Z*.14
        top = p+Z*rng.uniform(1.07, 1.81)+X*rng.uniform(.182, .372)
        k.tube([p, p.lerp(top,.52)-X*.072, top], [.014, .013, .009], m['苇'], 4)
        tip = top+X*rng.uniform(.149, .32)+Z*.353
        k.tube([top, top.lerp(tip,.58)+Z*.038, tip],
               [.023, .066, .004], m[rng.choice('苞苞絮')], 5)
    return k


def leaf(k, p, d, width, up, m):
    """Two folds of one lanceolate blade."""
    far = p+d
    i = len(k.v)
    mid = p+d*.451
    k.v.extend([tuple(v) for v in [p, mid+width, mid+up, mid-width, far]])
    k.face((i, i+1, i+2), m)
    k.face((i, i+2, i+3), m)
    k.face((i+1, i+4, i+2), m)
    k.face((i+2, i+4, i+3), m)


def twig(k, rng, p, u, scale, slender, m, light):
    """Willow sprays hang in a curtain. Poplar shoots stretch upright."""
    a = rng.uniform(-.8, .8)
    end = (u*.447+X*.376+Y*a*.49-Z*scale) if not slender else (
        u*.314+X*.247+Y*a*.374+Z*scale)
    bow = .186*u+Z*.286
    def at(t):
        return p+t*end+(4.*t*(1.-t))*bow
    chain = [at(t) for t in (0.,.25,.5,.75,1.)]
    k.tube(chain, [.021,.016,.012,.009,.004], m['枝'], 4)
    colour = '柳杨杨金金金' if slender else ('苍柳柳杨金' if light else '苍苍柳柳杨')
    n = rng.randint(11, 18)
    for j in range(n):
        t = (j+.246)/n
        angle = 2.39996*j+a
        v = axis(angle)
        w = axis(angle+pi*.5)*rng.uniform(.056, .137 if slender else .111)
        length = rng.uniform(.216, .453)
        d = v*length+X*.076+Z*(rng.uniform(-.072, .316) if slender else rng.uniform(-.374, .054))
        segment = int(t*4)
        origin = chain[segment].lerp(chain[segment+1], t*4-segment)
        leaf(k, origin, d, w, Z*.038, m[rng.choice(colour)])


def brush(rng, m):
    """Clusters of shoots sized for the understory beyond the terrace."""
    k = Mesh()
    for i in range(13):
        angle = 2.4*i
        p = axis(angle)*rng.uniform(.16, .53)-Z*.172
        end = p+axis(angle)*rng.uniform(.25, 1.231)+Z*rng.uniform(.814, 2.521)
        joint = p.lerp(end,.43)+Z*.178
        k.tube([p,joint,end],[.051,.031,.007],m['枝'],5)
        for j in range(14):
            t = .304+.696*j/14
            v = p.lerp(joint,t/.43) if t<.43 else joint.lerp(end,(t-.43)/.57)
            a = angle+j*2.39996
            d = axis(a)*rng.uniform(.291,.638)+Z*rng.uniform(.078,.465)
            leaf(k,v,d,axis(a+pi*.5)*.142,Z*.073,m[rng.choice('苍苍柳苇草杨')])
    return k


def tree(rng, m, slender):
    k = Mesh()
    base = V((0., 0., -.317))
    lower = V((-.093, .113, 1.179))
    elbow = V((rng.uniform(-.361, .314), rng.uniform(-.326,.152), 2.621))
    top = elbow+X*.427+Z*(8.04 if slender else 3.51)
    trunk = [base, lower, elbow, elbow.lerp(top,.47)+X*.236, top]
    def crown(t):
        return (elbow.lerp(trunk[3], t/.47) if t<.47 else
                trunk[3].lerp(top, (t-.47)/.53))
    k.tube(trunk, [.419,.275,.232,.139,.044], m['皮'], 10)
    for j in range(7):
        v = axis(j*2.4)
        k.tube([v*.969-Z*.157, v*.398+Z*.083, lower],
               [.073,.224,.191], m['皮'], 6)
    for j in range(11 if slender else 9):
        u = axis(j*2.39996+rng.uniform(-.169, .169))
        p = crown(j/(11. if slender else 9.))
        r = rng.uniform(.631, 1.018) if slender else rng.uniform(1.073, 2.109)
        q = p+u*r+X*.216+Z*rng.uniform(.974, 2.331)
        k.tube([p, p.lerp(q,.47)+u*.192, q], [.163,.097,.061], m['皮'], 7)
        for _ in range(3):
            a = rng.uniform(-1.12, 1.12)
            side = V((-u.y,u.x,0.))
            direction = u*cos(a)+side*sin(a)
            radius = rng.uniform(.442,1.062) if slender else rng.uniform(.835, 1.674)
            apex = q+direction*radius+Z*rng.uniform(.43, 1.795)
            k.tube([q, q.lerp(apex,.53)-Z*.193, apex], [.077,.043,.021],m['枝'], 6)
            for l in range(7 if slender else 9):
                v = axis(l*2.39996+a)
                start = apex+v*rng.uniform(.18, .731)+Z*rng.uniform(-.217, .423)
                k.rod(apex,start,.018,m['枝'],4)
                size = rng.uniform(.593, 1.239) if slender else rng.uniform(1.137, 3.492)
                twig(k,rng,start,v,size,slender,m,l>4)
    return k


def grow():
    m = pigments()
    g = group('月牙 · 风过苇岸')
    rng = Random(407)
    library = {}
    trunks = []

    def plant(species, variety, x, y, scale):
        key = (species, variety)
        label = '岸'+species+str(variety+1)
        if key not in library:
            # Each prototype bends only once per frame, including in Cycles.
            library[key] = bpy.data.collections.new('母株 · '+label)
            seed = Random(4117 + variety + 33*'苇柳杨'.index(species))
            k = rushes(seed, m, variety) if species=='苇' else (
                brush(seed, m) if species=='柳' and variety>=3 else tree(seed, m, species=='杨'))
            ob = k.finish(label, library[key], center=False)
            gust(ob, {'苇': .235, '柳': .453, '杨': .394}[species], seed.random()*2*pi)
            ob['plant'] = species
        ob = attach('植株 · '+label, None, g)
        ob.instance_type = 'COLLECTION'
        ob.instance_collection = library[key]
        ob.empty_display_size = .072
        ob['plant'] = species
        ob.location = (x, y, float(height(x,y)))
        ob.scale = (scale, scale, scale*rng.uniform(.916, 1.184))
        ob.rotation_euler.z = rng.uniform(-.356, .356)
        if species!='苇' and variety<3:
            trunks.append((x, y, scale, species))

    for inner in (True, False):
        for j in range(73):
            angle = -1.477+j*2.952/72+rng.uniform(-.012,.012)
            # Gaps at the dry south bank and an irregular near tuft at the end of the dive.
            x = 92.32*sin(angle)
            sparse = (not inner and (-64.<x<-31. or -16.<x<11. or 29.<x<63.))
            if sparse or rng.random() < (.26 if inner else .474):
                continue
            n = rng.randint(5, 19)
            for _ in range(n):
                xx = x+rng.uniform(-3.51,3.51)
                if abs(xx)>92.018 or (inner and (-16.36<xx<-12.37 or 1.15<xx<8.36)):
                    continue
                y = ordinate(xx,inner)+(1. if inner else -1.)*rng.uniform(-.38,2.51)
                if -.347 < shore(xx,y) < 2.46:
                    plant('苇', rng.randrange(5), xx, y, rng.uniform(.411, 1.327))
    for i, (x,y,s) in enumerate([
            (-52.,-11.,1.14),(-44.2,-14.9,.88),(-35.6,-23.76,1.01),(-26.,-24.4,.82),
            (-7.91,-21.53,1.013),(18.57,-13.95,.94),(35.8,-9.63,.716),
            (47.61,-5.28,1.08),(56.1,-.94,.91),(67.71,6.,1.13)]):
        plant('柳',i%3,x,y,s)
    for centre_x,centre_y,n in [(-71.,-4.,12),(-48.,6.,9),(-31.,17.,11),(-11.,18.,8),
                                (22.,20.,10),(49.,17.,8),(69.,14.,12),(79.,15.,7)]:
        for _ in range(n):
            x,y = centre_x+rng.uniform(-11.931,11.931), centre_y+rng.uniform(-6.215, 9.)
            if shore(x,y)>2.55 and not (-42.<x<41. and y<14.):
                plant('杨',rng.randrange(3),x,y,rng.uniform(.461,1.152))

    # A broken understory at the base of the crowns, with clearings at the stairs.
    for x, y, scale, species in list(trunks):
        for j in range(rng.randint(2, 5)):
            a = 2.4*j+rng.uniform(-.756, .673)
            r = rng.uniform(.831, 3.773)
            xx, yy = x+r*cos(a), y+r*sin(a)
            if shore(xx, yy)<.61 or (-39.<xx<41. and -18.71<yy<12.93):
                continue
            if (1.<xx<8. and yy<-18.) or (-16.<xx<-12. and yy<-18.):
                continue
            plant('柳',rng.randrange(3,5),xx,yy,rng.uniform(.647,1.433))
            for _ in range(2):
                plant('苇',rng.randrange(5),xx+rng.uniform(-1.,1.),yy+rng.uniform(-1.,1.),rng.uniform(.422,1.16))

    # Leave the terrace entrances clear. A scatter of short shoots hides the root flare.
    for x,y in [(-7.91,-21.53),(18.57,-13.95),(-26.,-24.4)]:
        for j in range(15):
            a = 2.4*j
            r = rng.uniform(.396,1.872)
            plant('苇',rng.randrange(5),x+r*cos(a),y+r*sin(a),rng.uniform(.213,.523))
