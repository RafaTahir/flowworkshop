"""Original landmark studies for Flow's London and Sydney flyovers.

Executed in the geometry namespace of render-city-flyovers.py. Distances and
the surrounding building blocks are compressed for a short illustrated view.
"""

from math import cos, pi, sin, sqrt


def _west_beam(a, b, width, color, depth=None):
    """A rectangular member oriented between two 3D points."""
    dx, dy, dz = (b[i] - a[i] for i in range(3))
    length = sqrt(dx * dx + dy * dy + dz * dz)
    horizontal = sqrt(dx * dx + dy * dy)
    if horizontal:
        ux, uy = -dy / horizontal, dx / horizontal
    else:
        ux, uy = 1, 0
    u = (ux * width / 2, uy * width / 2, 0)
    half_depth = (width if depth is None else depth) / 2
    v = (-dz * uy * half_depth / length, dz * ux * half_depth / length,
         (dx * uy - dy * ux) * half_depth / length)

    def section(point):
        return [tuple(point[i] + side * u[i] + face * v[i] for i in range(3))
                for side, face in ((-1, -1), (1, -1), (1, 1), (-1, 1))]

    solid(section(a), section(b), color)


def _west_platform(outline, bottom, top, color):
    solid([(x, y, bottom) for x, y in outline], [(x, y, top) for x, y in outline], color)


def _west_ripples(x0, x1, y0, y1, number):
    for _ in range(number):
        box(rng.uniform(x0, x1), rng.uniform(y0, y1), -.179,
            rng.uniform(.30, 1.5), .033, .004, rng.choice(('glass', 'blue')))


def _london_tower(x, y):
    cylinder(x, y, -.19, 1.48, 1.44, 'warm', ry=2.38, count=10, angle=pi / 10)
    for side in (-1, 1):
        sy = y + side * 1.02
        box(x, sy, 1.28, 1.91, .77, 4.83, 'sand')
        box(x, sy, 5.92, 2.06, .89, .27, 'light')
        for offset in (-.52, 0, .52):
            box(x + offset, sy + side * .396, 3.23, .25, .035, 1.15, 'shade')
    # The road passes through the tower between its stone legs.
    box(x, y, 5.55, 1.9, 2.76, 1.93, 'sand')
    box(x, y, 7.46, 2.11, 2.96, .19, 'light')
    for sy in (y - 1.404, y + 1.404):
        for offset in (-.52, 0, .52):
            box(x + offset, sy, 6.02, .26, .04, .84, 'shade')
    solid([(x-.94,y-1.26,7.63),(x+.94,y-1.26,7.63),(x+.94,y+1.26,7.63),(x-.94,y+1.26,7.63)],
          [(x-.07,y-.43,8.86),(x+.07,y-.43,8.86),(x+.07,y+.43,8.86),(x-.07,y+.43,8.86)], 'slate')
    for dx in (-.90, .90):
        for dy in (-1.20, 1.20):
            cylinder(x+dx, y+dy, 7.04, .98, .26, 'light', count=8)
            cylinder(x+dx, y+dy, 8.02, .95, .32, 'shade', top=.035, count=6)
            cylinder(x+dx, y+dy, 8.97, .18, .036, 'gold', count=6)


def _london_gherkin(x, y):
    # The glass envelope swells above its foot, then curves into a shallow lens.
    levels = [(0,1.50), (1.7,1.69), (3.5,1.91), (5.3,2.09), (7.1,2.20),
              (8.9,2.21), (10.7,2.11), (12.5,1.89), (14.3,1.55), (15.8,1.02),
              (16.6,.41), (16.75,.06)]
    count = 16
    for row, ((z0, r0), (z1, r1)) in enumerate(zip(levels, levels[1:])):
        angle = row * pi / count
        a = ring(x, y, z0, r0, r0, count, angle)
        b = ring(x, y, z1, r1, r1, count, angle + pi / count)
        solid(a, b, 'glass')
        # A helical band of dark glazing runs through the triangulated skin.
        for i in range(count):
            j = (i+1) % count
            tri = [a[i], a[j], b[i]]
            if i % 4 == 0:
                exterior = [(x+(u-x)*1.007, y+(v-y)*1.007, w) for u,v,w in tri]
                solid(tri, exterior, 'shade')
            _west_beam(a[i], b[i], .043, 'steel')
            _west_beam(a[j], b[i], .042, 'light')


def london():
    """Tower Bridge over the Thames, with 30 St Mary Axe on the City bank."""
    box(0, 4, -.50, 145, 138, .32, 'water')
    box(-43, 7, -.36, 62, 135, .32, 'land')
    box(44, 7, -.36, 65, 135, .32, 'land')
    for quay in (-12.0, 11.5):
        box(quay, 7, -.16, .38, 132, .22, 'warm')
        box(quay, 7, .06, .67, 132, .05, 'path')
    urban_grid(-45, -13, -13, 55, 5,
               lambda x,y: abs(x + 14) < 6 and abs(y - 11) < 9, 3.4)
    urban_grid(15, 43, -8, 55, 5, lambda x,y: abs(y-2) < 3, 3.5)
    urban_grid(-46, -13, 56, 72, 5, lambda x,y: False, 4.2)
    for sy in range(0, 31, 4):
        tree(12.65, sy + .8)
    _west_ripples(-11, 10, -21, 35, 65)
    x0, x1, y = -4.55, 4.55, 1.45
    for x in (x0, x1):
        _london_tower(x, y)
    # The two closed bascules meet at midstream; the side spans use suspension chains.
    for lo, hi in ((-15, x0), (x0, -.028), (.028, x1), (x1, 15)):
        box((lo+hi)/2, y, 1.54, hi-lo, 2.08, .27, 'shade')
        box((lo+hi)/2, y, 1.81, hi-lo, 1.87, .10, 'road')
        for dy in (-1, 1):
            box((lo+hi)/2, y+dy, 1.81, hi-lo, .15, .23, 'light')
    for dy in (-.8, .8):
        sy = y + dy
        for z in (5.63, 6.18):
            box(0, sy, z, x1-x0, .18, .12, 'blue')
        for i in range(12):
            xa, xb = x0 + i*(x1-x0)/12, x0 + (i+1)*(x1-x0)/12
            _west_beam((xa,sy,5.74), (xb,sy,6.18), .080, 'steel')
            _west_beam((xa,sy,6.18), (xb,sy,5.74), .061, 'blue')
    for direction, tower in ((-1, x0), (1, x1)):
        for dy in (-1.02, 1.02):
            sy = y + dy
            points = [(tower + direction*8.8*i/12, sy, 2.05 + 3.9*(1-i/12)**1.6) for i in range(13)]
            for a, b in zip(points, points[1:]):
                _west_beam(a, b, .14, 'blue')
            for px, py, pz in points[1:-1]:
                _west_beam((px,py,1.96), (px,py,pz), .060, 'steel')
    _london_gherkin(-14.6, 12.6)
    return (-2.5, 5.0, 6.0), (8.0, -39, 14.6), (3.5, -37.8, 13.5)


def _sydney_shell(x, y, length, half_width, height, facing):
    # Paired, fan-like surfaces open from one springing point. The swept-back
    # edge exposes a glazed end below the high central ridge.
    base, angle, steps, ribs = 1.36, 1.18, 8, 12
    def point(t, v):
        rise = sin(t * angle) / sin(angle)
        sweep = (1 - cos(t * angle)) / (1 - cos(angle))
        return (x + facing * length * sweep * (.70 + .30*cos(v)),
                y + half_width * rise * sin(v), base + height * rise * cos(v))

    for i in range(ribs):
        va, vb = -pi/2 + i*pi/ribs, -pi/2 + (i+1)*pi/ribs
        for j in range(steps):
            t0, t1 = j/steps, (j+1)/steps
            panel = [point(t0, va), point(t1, va), point(t1, vb)]
            if j: panel.append(point(t0, vb))
            if facing < 0: panel.reverse()
            solid([(u,v,w-.075) for u,v,w in panel], panel, 'steel')
        a, b = point(1, va), point(1, vb)
        pane = [(a[0]-.05*facing,a[1],base), (b[0]-.05*facing,b[1],base),
                (b[0]-.05*facing,b[1],b[2]), (a[0]-.05*facing,a[1],a[2])]
        solid([(u-.04*facing,v,w) for u,v,w in pane], pane, 'shade')
        if i and i % 2 == 0:
            _west_beam((a[0],a[1],base), a, .042, 'warm')
        _west_beam(a, b, .078, 'light')


def _sydney_bridge(cx, cy):
    half_span, panels = 13.8, 24
    def chords(i, side):
        t = 2*i/panels - 1
        x, y = cx + half_span*t, cy + side
        lower = .83 + 6.33*(1-t*t)
        depth = .81 + 1.65*t*t
        return (x,y,lower), (x,y,lower+depth)

    box(cx, cy, 2.44, half_span*2+8, 2.27, .26, 'shade')
    box(cx, cy, 2.70, half_span*2+8, 2.13, .10, 'road')
    for side in (-1.05, 1.05):
        for i in range(panels):
            a, upper_a = chords(i, side)
            b, upper_b = chords(i+1, side)
            _west_beam(a, b, .18, 'shade')
            _west_beam(upper_a, upper_b, .19, 'shade')
            _west_beam(a, upper_b, .11, 'slate')
            if i % 2 == 0:
                _west_beam(a, upper_a, .10, 'shade')
                if a[2]>2.81: _west_beam((a[0],a[1],2.80), a, .063, 'slate')
                if side < 0: _west_beam(upper_a, chords(i, -side)[1], .11, 'slate')
    for dx in (-half_span-.4, half_span+.4):
        for dy in (-1.17, 1.17):
            x, y = cx+dx, cy+dy
            box(x,y,-.12,2.01,1.24,2.62,'warm')
            solid(ring(x,y,2.50,1.25,.85,4,pi/4), ring(x,y,5.45,.97,.68,4,pi/4), 'sand')
            box(x,y,5.44,1.48,1.02,.22,'warm')
            box(x,y,5.66,1.28,.88,.44,'sand')


def sydney():
    """The paired shell groups on Bennelong Point, with the steel arch beyond."""
    box(0, 12, -.50, 170, 170, .32, 'water')
    box(0, 53, -.36, 150, 57, .32, 'land')
    urban_grid(-44, 48, 30, 70, 5, lambda x,y: False, 1.75)
    for x in range(-32, 33, 3):
        tree(x, 26.8 + rng.uniform(-.7,.7))
    # The opera house occupies the sandstone point ahead of the bridge.
    shore = [(-52,-26),(-19,-11),(-10,-8),(-3,-7.7),(.9,-5.6),(1.4,-2.1),
             (-.3,.65),(-8,1.3),(-13,-.8),(-25,-3.4),(-52,6)]
    _west_platform(shore, -.40, .06, 'warm')
    podium = [(-13,-5.25),(-9.8,-6.35),(-2.1,-5.97),(.27,-3.71),(-.65,-1.12),
              (-6.6,.28),(-11.25,-.29),(-13,-1.55)]
    _west_platform(podium, .06, 1.36, 'warm')
    for step in range(6):
        box(-11.62-.16*step, -2.08, .06, 1.42, 3.14, 1.22-.18*step, 'sand')
    for sy, scale in ((-4.05,.83),(-1.77,1.0)):
        for sx, length, height in ((-10.4,2.0,2.67),(-8.95,2.60,3.88),(-7.15,3.17,5.00)):
            _sydney_shell(sx,sy,length*scale,1.22*scale,height*scale,1)
        _sydney_shell(-1.75,sy,2.52*scale,1.18*scale,2.95*scale,-1)
    _sydney_bridge(3.2, 12.8)
    for x in (-13.9,20.5):
        box(x,12.8,-.34,5.1,8.5,.31,'land')
    _west_ripples(-8, 20, -22, -8, 62)
    return (.1, 4.9, 3.2), (9.5, -42.8, 15.0), (5.8, -42.15, 13.8)
