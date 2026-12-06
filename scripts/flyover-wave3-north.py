"""Original illustrated landmarks for San Francisco and Toronto.

The common flyover renderer supplies the mesh and material helpers. Bay and
waterfront distances are compressed to keep each pair in a short camera move.
"""

from math import cos, pi, sin, sqrt


def _north_material(key, swatch):
    if key not in materials:
        materials[key] = material(key, swatch)
    return key


def _north_member(start, end, radius, finish):
    """Hexagonal member, including inclined cables and horizontal crosspieces."""
    delta = [b - a for a, b in zip(start, end)]
    length = sqrt(sum(value * value for value in delta))
    x, y, z = [value / length for value in delta]
    horizontal = sqrt(x * x + y * y)
    u = (-y / horizontal, x / horizontal, 0) if horizontal else (1, 0, 0)
    v = (-z * u[1], z * u[0], x * u[1] - y * u[0])
    offsets = [
        tuple(radius * (cos(i * pi / 3) * a + sin(i * pi / 3) * b) for a, b in zip(u, v))
        for i in range(6)
    ]
    solid([tuple(a + b for a, b in zip(start, d)) for d in offsets],
          [tuple(a + b for a, b in zip(end, d)) for d in offsets], finish)


def _north_polygon(points, bottom, top, finish):
    solid([(x, y, bottom) for x, y in points], [(x, y, top) for x, y in points], finish)


def _golden_gate():
    orange = _north_material('bridge-vermilion', '#bb4a34')
    shadow = _north_material('bridge-deep-red', '#873a2d')

    def point(along, across, height):
        return (-2.0 + .64 * along - .768 * across,
                2.0 + .768 * along + .64 * across, height)

    def span_block(a, b, left, right, lower, upper, finish):
        corners = [(a, left), (b, left), (b, right), (a, right)]
        solid([point(s, t, lower) for s, t in corners],
              [point(s, t, upper) for s, t in corners], finish)

    half_span, anchorage, road, crest = 10.7, 17.9, 2.82, 9.1
    for station in (-half_span, half_span):
        span_block(station - .62, station + .62, -1.61, 1.61, -.24, .61, 'warm')
        for side in (-1, 1):
            across = side * 1.10
            for lo, hi, thickness in ((.60, road, .48), (road, 6.90, .40),
                                      (6.90, 8.49, .33), (8.49, 9.31, .27)):
                span_block(station - thickness, station + thickness,
                           across - thickness / 2, across + thickness / 2, lo, hi, orange)
            for edge in (-1, 1):
                fluting = across + edge * .13
                span_block(station - .453, station - .405, fluting - .035,
                           fluting + .035, 3.03, 6.85, shadow)
        for z, depth in ((1.56, .25), (6.36, .44), (7.80, .39), (8.79, .36)):
            span_block(station - .27, station + .27, -1.10, 1.10, z, z + depth, orange)
            # Stepped shoulders define the openings of the Art Deco portals.
            for side in (-1, 1):
                aa, bb = sorted((side * .63, side * 1.09))
                span_block(station - .274, station + .274, aa, bb, z - .17, z, orange)
    span_block(-anchorage, anchorage, -1.04, 1.04, road - .23, road, shadow)
    span_block(-anchorage, anchorage, -.91, .91, road, road + .06, 'road')
    for direction in (-1, 1):
        a, b = sorted((direction * (anchorage - .48), direction * (anchorage + .17)))
        span_block(a, b, -1.19, 1.19, -.19, road - .24, 'warm')
    for side in (-1, 1):
        across = side * 1.04
        for i in range(50):
            a = -anchorage + 2 * anchorage * i / 50
            b = -anchorage + 2 * anchorage * (i + 1) / 50
            _north_member(point(a, across, road - .30), point(b, across, road + .02), .043, orange)
        span_block(-anchorage, anchorage, across - .042, across + .042, road + .10, road + .20, orange)
        for lo, hi, divisions in ((-anchorage, -half_span, 10), (-half_span, half_span, 30),
                                  (half_span, anchorage, 10)):
            stations = [lo + (hi - lo) * i / divisions for i in range(divisions + 1)]
            def cable_height(station):
                if abs(station) <= half_span:
                    sag = (station / half_span) ** 2
                    return road + .62 + (crest - road - .62) * sag
                fraction = (anchorage - abs(station)) / (anchorage - half_span)
                return road + .27 + (crest - road - .27) * max(0, fraction) ** 1.5
            for a, b in zip(stations, stations[1:]):
                _north_member(point(a, across, cable_height(a)), point(b, across, cable_height(b)), .093, orange)
            for station in stations[1:-1]:
                _north_member(point(station, across, road + .16),
                              point(station, across, cable_height(station)), .035, shadow)


def _transamerica(x, y):
    # Four planar faces, paired service wings, open triangular base and aluminum spire.
    def square(height, radius):
        return [(x + dx * radius, y + dy * radius, height)
                for dx, dy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]

    box(x, y, -.02, 5.0, 5.0, .27, 'light')
    box(x, y, .25, 2.9, 2.9, 1.61, 'shade')
    for side in range(4):
        lower, upper = square(.25, 2.31), square(1.87, 2.15)
        for j in range(3):
            def along(points, fraction):
                return tuple(a + (b - a) * fraction for a, b in zip(points[side], points[(side + 1) % 4]))
            m = along(upper, (j + .5) / 3)
            _north_member(along(lower, j / 3), m, .09, 'steel')
            _north_member(m, along(lower, (j + 1) / 3), .09, 'steel')
    lower, upper = 1.86, 12.65
    def radius(z):
        return 2.20 - 1.58 * (z - lower) / (upper - lower)
    solid(square(lower, radius(lower)), square(upper, radius(upper)), 'steel')
    for level in range(20):
        z = lower + .18 + level * .53
        solid(square(z, radius(z) + .014), square(z + .17, radius(z + .17) + .014), 'blue')
    for side in range(4):
        for slot in range(1, 8):
            def mullion(z):
                perimeter = square(z, radius(z) + .021)
                return tuple(a + (b - a) * slot / 8 for a, b in
                             zip(perimeter[side], perimeter[(side + 1) % 4]))
            _north_member(mullion(lower), mullion(upper), .025, 'steel')
    for sign in (-1, 1):
        box(x + sign * 1.15, y, 8.00, .53, 1.09, 3.89, 'light')
        box(x + sign * 1.15, y, 11.87, .56, 1.12, .10, 'steel')
    solid(square(upper, .62), square(16.17, .035), 'steel')


def san_francisco():
    """The bridge against the Marin headland and the City's pyramidal skyline."""
    box(0, 12, -.48, 170, 165, .28, 'water')
    urban_bank = [(-60, 46), (-29, 35), (-1, 24), (7, 14.6), (14, 12.6),
                  (27, 8), (65, -.5), (80, 0), (80, 82), (-60, 82)]
    _north_polygon(urban_bank, -.24, -.01, 'land')
    urban_grid(10, 46, 18, 58, 4, lambda x, y: x < 19 and y < 26, 5.1)
    urban_grid(-22, 12, 32, 65, 5, lambda x, y: False, 3.25)
    urban_grid(47, 67, 12, 63, 5, lambda x, y: False, 3.35)
    # Two irregular contours sweep down to the nearer anchorage at the waterline.
    foot = [(-58, -36), (-31, -27), (-17, -17), (-12, -12), (-11.8, -9.9),
            (-15.9, -10.1), (-24, -9), (-38, -3), (-58, 6)]
    ridge = [(-58, -35), (-34, -24), (-20, -16), (-15, -12.7), (-14.2, -11.9),
             (-17, -11.6), (-25, -10.9), (-39, -5), (-58, 3)]
    _north_polygon(foot, -.28, .05, 'warm')
    solid([(x, y, .05) for x, y in foot],
          [(x, y, z) for (x, y), z in zip(ridge, (5.2, 5.1, 3.7, 2.8, 2.55, 2.36, 2.60, 2.80, 3.0))], 'park')
    for cx, cy, rx, ry, crest in ((-42, 32, 20, 7, 5.0), (-26, 38, 15, 6, 3.25)):
        contour = ring(cx, cy, -.23, rx, ry, 18)
        ridge_line = [(cx + .35 * (x - cx) - 2.6, cy + .40 * (y - cy),
                       crest * (.64 + .21 * cos(i * pi / 9) + .15 * sin(i * pi / 3)))
                      for i, (x, y, z) in enumerate(contour)]
        solid(contour, ridge_line, 'park')
    _golden_gate()
    _transamerica(12.2, 17.2)
    for i in range(55):
        box(rng.uniform(-17, 21), rng.uniform(-13, 8), -.195,
            rng.uniform(.32, 1.23), .025, .004, 'glass')
    return (-2.65, 4.6, 5.1), (9.2, -48.5, 15.0), (4.8, -47.6, 14.2)


def _cn_tower(x, y):
    beacon = _north_material('antenna-red', '#bc574c')
    cylinder(x, y, .02, .24, 2.0, 'path', count=30)
    cylinder(x, y, .26, 13.08, .56, 'shade', top=.39, count=6)
    # The six-sided elevator core is cradled by three concrete supports.
    for i in range(3):
        angle = i * 2 * pi / 3 - .39
        def arm(z, radial, width):
            points = [(.18, -width), (radial - .24, -width), (radial, 0),
                      (radial - .24, width), (.18, width)]
            return [(x + r * cos(angle) - v * sin(angle), y + r * sin(angle) + v * cos(angle), z)
                    for r, v in points]
        for a, b in zip(((.25, 1.61, .28), (3.8, 1.14, .22), (8.8, .77, .18)),
                        ((3.8, 1.14, .22), (8.8, .77, .18), (13.3, .59, .16))):
            solid(arm(*a), arm(*b), 'warm')
    for lo, hi, r0, r1, finish in (
        (12.69, 13.11, .53, 1.40, 'light'), (13.11, 13.29, 1.40, 1.52, 'steel'),
        (13.29, 13.57, 1.52, 1.52, 'shade'), (13.57, 13.71, 1.52, 1.43, 'steel'),
        (13.71, 13.92, 1.43, 1.36, 'glass'), (13.92, 14.14, 1.36, 1.02, 'light'),
        (14.14, 14.25, 1.02, .48, 'steel'), (14.25, 17.14, .38, .28, 'warm'),
        (17.14, 17.28, .29, .65, 'light'), (17.28, 17.47, .65, .61, 'shade'),
        (17.47, 17.59, .61, .32, 'steel')
    ):
        cylinder(x, y, lo, hi - lo, r0, finish, top=r1, count=36)
    levels = [(17.59, .29), (18.68, .20), (19.47, .14), (20.19, .10), (20.83, .067), (21.52, .025)]
    for i, ((lo, r0), (hi, r1)) in enumerate(zip(levels, levels[1:])):
        cylinder(x, y, lo, hi - lo, r0, beacon if i % 2 else 'steel', top=r1, count=10)


def _rogers_centre(x, y):
    rx, ry, n = 6.86, 5.54, 64
    def oval(radius, z):
        return ring(x, y, z, rx * radius, ry * radius, n)
    def rim(outer, inner, finish):
        for a in range(n):
            b = (a + 1) % n
            face = [outer[a], outer[b], inner[b], inner[a]]
            solid([(u, v, w - .05) for u, v, w in face], face, finish)
    cylinder(x, y, .02, .50, rx * 1.025, 'warm', ry=ry * 1.025, count=n)
    cylinder(x, y, .52, .075, rx * .84, 'park', ry=ry * .84, count=n)
    for low, high, r, finish in ((.46, 1.20, 1.0, 'light'), (1.20, 1.52, 1.0, 'glass'),
                                (1.52, 1.65, 1.015, 'steel'), (1.65, 2.04, .995, 'light')):
        rim(oval(r, high), oval(r - .015, low), finish)
    rim(oval(1.01, 2.06), oval(.92, 2.06), 'steel')
    for r, r2, z, z2 in ((.925, .875, 2.02, 1.65), (.87, .81, 1.59, 1.21), (.80, .72, 1.16, .71)):
        rim(oval(r, z), oval(r2, z2), 'blue')
    # Home plate and the clay diamond are visible through the partly retracted roof.
    home_y = y - 1.88
    _north_polygon([(x, home_y), (x + 1.35, home_y + 1.35), (x, home_y + 2.70),
                    (x - 1.35, home_y + 1.35)], .596, .61, 'warm')
    for base_x, base_y in ((x, home_y), (x + 1.35, home_y + 1.35),
                           (x, home_y + 2.70), (x - 1.35, home_y + 1.35)):
        box(base_x, base_y, .61, .13, .13, .02, 'steel')
    # Four curved sections overlap toward the north end. The front opening
    # exposes the seating bowl while preserving the ribbed roof silhouette.
    def roof(t, v, shift, lift):
        return (x + rx * cos(t) * sin(v), y + ry * sin(t) + shift,
                2.08 + lift + 2.58 * cos(t) * cos(v))
    for low, high, shift, lift, finish in ((-.59, -.10, .55, .02, 'steel'),
                                           (-.13, .47, .26, .10, 'light'),
                                           (.42, 1.565, 0, .04, 'steel'),
                                           (.64, 1.563, -.09, .17, 'light')):
        steps, ribs = 7, 24
        for i in range(steps):
            a, b = low + (high - low) * i / steps, low + (high - low) * (i + 1) / steps
            for j in range(ribs):
                c, d = -pi / 2 + j * pi / ribs, -pi / 2 + (j + 1) * pi / ribs
                panel = [roof(a, c, shift, lift), roof(a, d, shift, lift),
                         roof(b, d, shift, lift), roof(b, c, shift, lift)]
                solid([(u, v, w - .045) for u, v, w in panel], panel, finish)
                if i == 0:
                    _north_member(panel[0], panel[1], .055, 'roof')


def toronto():
    """The CN Tower and the partly open ballpark viewed from the lakefront."""
    box(0, 0, -.45, 170, 160, .26, 'water')
    box(0, 35, -.26, 145, 87, .26, 'road')
    box(0, -8.45, -.16, 145, .35, .24, 'warm')
    box(0, -7.98, .01, 145, .68, .09, 'path')
    for quay in (-22, -16, 17.3, 24.6):
        box(quay, -10.6, -.13, .67, 5.03, .24, 'warm')
    for side in (-1, 1):
        urban_grid(16 if side > 0 else -39, 46 if side > 0 else -13,
                   -1, 30, 5, lambda x, y: False, 4.55)
    urban_grid(-38, 46, 16, 56, 5, lambda x, y: False, 10.35)
    for track in range(4):
        box(0, 7.63 + track * .54, .012, 75, .33, .04, 'warm')
        for rail in (-.11, .11):
            box(0, 7.63 + track * .54 + rail, .053, 75, .026, .022, 'light')
    for i in range(-8, 9):
        tree(i * 2.5, -6.98)
    _rogers_centre(-6.10, .18)
    _cn_tower(4.22, 1.62)
    return (-.65, 3.0, 9.40), (10.6, -43.8, 16.7), (5.9, -42.4, 15.6)
