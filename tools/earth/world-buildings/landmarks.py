"""Illustrative silhouettes at measured Overture landmark centroids.

The shapes are approximations from observation and published dimensions, not
survey-grade structures. Sources and limitations are in the public credits.
"""
from math import cos, pi, sin

import numpy as np

from mesh import roof

# [longitude, latitude, exclusion radius in metres, minimum height]. Suppress
# the coarse Overture extrusion only where a replacement profile is drawn.
SITES = {
    'paris': [(2.29450, 48.85826, 84, 18)],
    'auckland': [(174.76219, -36.84847, 20, 42)],
    'toronto': [(-79.38709, 43.64259, 24, 30)],
    'london': [(-.08645, 51.50441, 39, 62)],
    'shanghai': [(121.501272, 31.235554, 54, 100), (121.495262, 31.241894, 75, 36)],
    'sydney': [(151.21513, -33.85711, 96, 0)],
}
SILVER = (187, 196, 202)
BLUE = (135, 165, 186)
BRONZE = (149, 119, 90)
IRON = (117, 89, 66)


def site_centers(slug, city, scale):
    return [((np.array([lon, lat]) - [city['lng'], city['lat']]) * scale, radius, height)
            for lon, lat, radius, height in SITES.get(slug, [])]


def replaced(sites, x, y, top):
    return any(top > height and (x - p[0])**2 + (y - p[1])**2 < radius**2 for p, radius, height in sites)


def ring(center, radius, sides=20, angle=0):
    t = np.arange(sides) * (2 * pi / sides) + angle
    return center + np.column_stack([np.cos(t), np.sin(t)]) * np.asarray(radius)


def section(meshes, lower, upper, z0, z1, color, glass=False, lid=True):
    wall = meshes[0] if glass else meshes[2]
    wall.band(lower, z0, z1, color, glass, upper=upper, plain=not glass)
    if lid:
        roof(meshes[2], [upper], z1, color)


def lathe(meshes, p, profile, sides=20):
    z0, r = profile[0]
    for z1, next_radius, color in profile[1:]:
        section(meshes, ring(p, r, sides), ring(p, next_radius, sides), z0, z1, color)
        r, z0 = next_radius, z1


def span(meshes, a, b, width, lo, hi, color):
    side = np.array([a[1] - b[1], b[0] - a[0]])
    side = (width / 2) * side / np.linalg.norm(side)
    r = np.array([a - side, b - side, b + side, a + side])
    section(meshes, r, r, lo, hi, color)


def tower(meshes, p, auckland):
    # The pod, observation deck and mast define each tower's silhouette.
    h = 328 if auckland else 553
    deck = 190 if auckland else 342
    width = 17 if auckland else 25
    lathe(meshes, p, [
        (-1, width * .64), (deck - 32, 7, SILVER), (deck - 9, width * .85, SILVER),
        (deck, width, BLUE), (deck + 4, width, (232, 232, 223)),
        (deck + 12, width * .88, (92, 116, 133)), (deck + 20, 6, SILVER),
        (h * .80, 4, SILVER), (h * .81, 8, BLUE), (h * .82, 7, (219, 224, 226)),
        (h * .84, 3, SILVER), (h * .93, 2.5, (188, 127, 107)), (h, .6, SILVER),
    ])


def eiffel(meshes, p):
    # Four curved lattice piers connected by two open decks. Each pair of
    # crossed struts follows the narrowing distance between adjacent legs.
    directions = ring(np.zeros(2), 1, 4)
    profile = [(-1, 74, 12), (21, 62, 10), (56, 45, 9), (80, 35, 8),
               (115, 24, 7), (158, 16, 5), (215, 10, 4), (274, 7, 3)]
    for (low, start, r1), (high, end, r2) in zip(profile, profile[1:]):
        for i, direction in enumerate(directions):
            a = p + direction * start
            b = p + direction * end
            section(meshes, ring(a, r1, 4), ring(b, r2, 4), low, high, BRONZE)
            if low >= 56:
                neighbor = directions[(i + 1) % 4]
                steps = max(1, round((high - low) / (start * .95)))
                for j in range(steps):
                    t0, t1 = j / steps, (j + 1) / steps
                    radius = max(.55, r1 / 6)
                    for u, v in ((direction, neighbor), (neighbor, direction)):
                        a = p + u * (start + (end - start) * t0)
                        b = p + v * (start + (end - start) * t1)
                        section(meshes, ring(a, radius, 4), ring(b, radius, 4),
                                low + t0 * (high - low), low + t1 * (high - low), IRON)
    for z, radius in [(55, 52), (114, 31), (273, 13)]:
        section(meshes, ring(p, radius, 4), ring(p, radius, 4), z, z + 5, IRON)
    lathe(meshes, p, [(277, 9), (291, 7, BRONZE), (302, 2, BRONZE), (330, .5, SILVER)])


def london(meshes, p, origin, scale):
    section(meshes, ring(p, 45, 4, .3), ring(p, 11, 4, .3), -1, 261, BLUE, True)
    section(meshes, ring(p, 11, 4, .3), ring(p + [1, 4], 1.5, 4, .3), 261, 310, (177, 201, 212), True)
    # Tower Bridge's Overture towers are kept. Add deck, high walk and
    # suspension chords in the axis of the observed piers.
    center = (np.array([-.07537, 51.50552]) - origin) * scale
    direction = np.array([.39, .921])
    across = np.array([-.921, .39])
    span(meshes, center - 134 * direction, center + 134 * direction, 16, 7, 10, (125, 145, 161))
    for sign in (-1, 1):
        line = center + sign * 7 * across
        span(meshes, line - 42 * direction, line + 42 * direction, 5, 42, 47, (122, 170, 190))
        for end in (-1, 1):
            a = line + direction * end * 42
            b = line + direction * end * 132
            section(meshes, ring(b, 2, 4), ring(a, 2, 4), 10, 42, (86, 158, 185))


def shanghai(meshes, a, b):
    # Twisting triangular floor plan and the Oriental Pearl's three spheres.
    def outline(z):
        t = np.arange(39) * 2 * pi / 39
        r = (1 + .11 * np.cos(3 * t)) * (48 - z * .034)
        t += z * 2.094 / 632
        return a + np.column_stack([r * np.cos(t), r * np.sin(t)])
    for z in range(0, 632, 16):
        top = min(z + 16, 632)
        section(meshes, outline(z), outline(top), z or -1, top, BLUE, True, top == 632)
    for unit in ring(np.zeros(2), 1, 3):
        section(meshes, ring(b + 13 * unit, 5), ring(b + 13 * unit, 5), -.6, 300, SILVER)
        section(meshes, ring(b + 51 * unit, 5), ring(b + 16 * unit, 5), -.6, 88, (219, 219, 213))
    lathe(meshes, b, [(-1, 8), (332, 6, SILVER), (387, 4, (192, 114, 109)), (468, .6, SILVER)])
    for h, r in ((90, 25), (267, 23), (351, 9)):
        profile = [(h - r, 1)]
        for t in np.linspace(-pi/2, pi/2, 17)[1:]:
            profile.append((h + sin(t) * r, max(1., cos(t) * r),
                            (158, 94, 111) if abs(t) > .24 else (114, 133, 151)))
        lathe(meshes, b, profile)


def opera(meshes, p):
    # Compact sculptural shells on the opera house's podium.
    north = np.array([.26, .966])
    east = np.array([.966, -.26])
    span(meshes, p - 73 * north, p + 66 * north, 87, -.5, 12, (172, 147, 123))
    for col, dy, size in [(-20, 4, 1), (20, -9, .87)]:
        for offset, height in [(-38, 37), (-12, 57), (16, 65), (39, 42)]:
            origin = p + col * east + (offset + dy) * north
            def sail(t):
                r = max(.1, (1 - t**1.5) ** .7)
                center = origin + (t**1.4 * 25 - 6) * north
                return ring(center, np.array([19, 23]) * size * r, 16, -.26)
            for i in range(8):
                z = (height - 12) * size / 8
                section(meshes, sail(i / 8), sail((i + 1) / 8), 12 + z * i, 12 + z * (i + 1),
                        (239, 237, 223), False, i == 7)


def landmarks(meshes, slug, sites, city, scale):
    origin = np.array([city['lng'], city['lat']])

    def at(lon, lat):
        return (np.array([lon, lat]) - origin) * scale

    if slug == 'paris':
        eiffel(meshes, sites[0][0])
    elif slug in ('toronto', 'auckland'):
        tower(meshes, sites[0][0], slug == 'auckland')
    elif slug == 'shanghai':
        shanghai(meshes, sites[0][0], sites[1][0])
    elif slug == 'sydney':
        opera(meshes, sites[0][0])
    elif slug == 'london':
        london(meshes, sites[0][0], origin, scale)
    elif slug == 'dubai':
        # Retain the stepped Overture wings and restore the thin spire
        # (smaller than the minimum area of an ordinary extruded polygon).
        lathe(meshes, at(55.274156, 25.197216),
              [(651, 5), (711, 4, BLUE), (758, 2, SILVER), (828, .65, SILVER)])
    elif slug == 'kuala-lumpur':
        a = at(101.712155, 3.158236)
        b = at(101.711426, 3.157603)
        for p in (a, b):
            lathe(meshes, p, [(390, 4), (414, 2.4, SILVER), (452, .6, SILVER)])
        span(meshes, a, b, 7, 169, 177, SILVER)
    elif slug == 'singapore':
        # SkyPark over the three Overture towers.
        a = at(103.860184, 1.282671)
        b = at(103.860973, 1.284474)
        span(meshes, a - .10 * (b - a), b + .24 * (b - a), 35, 191, 199, SILVER)
        span(meshes, a - .08 * (b - a), b + .23 * (b - a), 26, 199, 200, (128, 153, 104))
