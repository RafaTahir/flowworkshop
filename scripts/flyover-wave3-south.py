"""Original geometry for the Mexico City and São Paulo flyovers."""


def mexico_city():
    materials['reforma gold'] = material('reforma gold', '#e6b650')
    box(0, 15, -.42, 108, 136, .4, 'road')
    urban_grid(-49, 54, -23, 68, 5, lambda x, y: -20 < x < 20 and -25 < y < 22, 7.6)
    box(0, -2, -.03, 37, 13, .035, 'land')
    box(0, -2, .004, 37, 10, .02, 'road')
    for x in range(-17, 20, 2):
        box(x, 2.16, .03, .8, .055, .008, 'sand')
        box(x, -6.16, .03, .8, .055, .008, 'sand')
    # The Ángel's raised traffic-circle plaza, tapering column, and winged victory.
    x, y = -6.4, -3.0
    cylinder(x, y, .03, .08, 4.4, 'park', count=32)
    for radius, z in ((3.8, .11), (3.5, .27), (3.18, .43), (2.88, .59), (2.58, .75)):
        cylinder(x, y, z, .17, radius, 'sand', count=20)
    for z, width, height in ((.91, 3.25, .5), (1.41, 2.55, .83), (2.24, 1.87, .42)):
        box(x, y, z, width, width, height, 'warm')
    cylinder(x, y, 2.66, .34, .91, 'sand')
    cylinder(x, y, 3, 8.85, .69, 'sand', top=.51, count=24)
    for step in range(17):
        z = 3.35 + step * .48
        radius = .69 - (z - 3) / 8.85 * .18
        cylinder(x, y, z, .025, radius + .022, 'warm', count=24)
    cylinder(x, y, 11.77, .4, .7, 'warm', top=.81)
    cylinder(x, y, 12.17, .18, .83, 'sand')
    gold = 'reforma gold'
    cylinder(x, y, 12.35, .43, .28, gold, top=.19, count=10)
    cylinder(x, y, 12.78, .56, .2, gold, top=.28, count=9)
    cylinder(x, y, 13.34, .23, .125, gold, top=.092, count=10)
    for side in (-1, 1):
        wing = [(x + side * dx, z) for dx, z in ((.1, 12.73), (.42, 13.2), (1.03, 13.92), (1.24, 14.14), (1.04, 13.37), (.71, 12.82), (.34, 12.63))]
        if side < 0:
            wing.reverse()
        solid([(px, y + .15, z) for px, z in wing], [(px, y + .24, z) for px, z in wing], gold)
    ring_points = ring(x + .77, y - .15, 13.58, .2, .2, 11)
    for px, py, _ in ring_points:
        cylinder(px, y - .37, 13.58 + (py - y + .15), .065, .048, gold, count=7)
    # Torre Reforma's two concrete walls, tapering crown, and exposed steel on its glass face.
    x, y = 7.8, 4.8
    box(x, y, -.01, 10.0, 9.7, .12, 'blocks')
    footprint = [(-3.45, -3.0), (2.99, -2.4), (1.63, 3.1), (-3.45, 3.1)]
    lower = [(x + u, y + v, .1) for u, v in footprint]
    top = [(x + u, y + v, z) for (u, v), z in zip(footprint, (24.0, 24.0, 20.4, 22.2))]
    solid(lower, top, 'glass')
    wall = [(-3.57, -3.08, 24), (-3.45, -3.08, 24), (-3.45, 3.13, 22.2), (-3.57, 3.13, 22.2)]
    solid([(x + u, y + v, .15) for u, v, _ in wall], [(x + u, y + v, z) for u, v, z in wall], 'sand')
    back = [(-3.57, 3.11, 22.2), (1.65, 3.11, 20.45), (1.65, 3.24, 20.45), (-3.57, 3.24, 22.2)]
    solid([(x + u, y + v, .15) for u, v, _ in back], [(x + u, y + v, z) for u, v, z in back], 'warm')
    for i in range(1, 43):
        z = i * .536
        solid([(x - 3.44, y - 3.04, z), (x + 2.99, y - 2.44, z), (x + 2.99, y - 2.39, z), (x - 3.44, y - 2.99, z)],
              [(x - 3.44, y - 3.04, z + .052), (x + 2.99, y - 2.44, z + .052), (x + 2.99, y - 2.39, z + .052), (x - 3.44, y - 2.99, z + .052)], 'shade')
    for level in range(5):
        z = .4 + level * 4.55
        zleft, zright = (z, z + 4.5) if level % 2 == 0 else (z + 4.5, z)
        brace = [(x - 3.42, y - 3.13, zleft), (x + 2.98, y - 2.53, zright),
                 (x + 2.98, y - 2.53, zright + .15), (x - 3.42, y - 3.13, zleft + .15)]
        solid(brace, [(a, b + .10, c) for a, b, c in brace], 'steel')
    for px, py in ((-14, 4), (-15, 0), (-11, 6), (13, 9), (14, 0), (3, -7), (14, -7)):
        tree(px, py)
    return (0, 0, 12.1), (0, -56, 24), (-8, -50, 20)


def sao_paulo():
    red = 'masp red'
    materials[red] = material(red, '#bf302d')
    box(1, 18, -.44, 116, 135, .42, 'road')
    urban_grid(-55, 56, -25, 71, 5, lambda x, y: -27 < x < 28 and -26 < y < 23, 11.0)
    box(0, -5.75, -.023, 46, 8.6, .04, 'blocks')
    box(0, -5.75, .017, 46, 5.7, .02, 'road')
    for x in range(-22, 23, 2):
        box(x, -5.76, .04, 1.02, .064, .01, 'sand')
    # MASP: the low glass gallery suspended above a public plaza by its red portals.
    x, y = -8.3, -1.0
    box(x, y, -.005, 16.8, 9.1, .06, 'blocks')
    box(x, y, .06, 14.5, 7.4, .13, 'warm')
    box(x, y, 3.05, 13.9, 6.3, 2.58, 'glass')
    for z in (3.03, 4.14, 5.53):
        box(x, y, z, 14.1, 6.47, .15, 'shade')
    for i in range(27):
        px = x - 6.72 + i * .515
        box(px, y - 3.17, 3.18, .054, .07, 2.37, 'steel')
        box(px, y + 3.17, 3.18, .054, .07, 2.37, 'steel')
    for portal_y in (y - 3.6, y + 3.6):
        for px in (x - 7.04, x + 7.04):
            box(px, portal_y, .18, .87, .9, 6.05, red)
        box(x, portal_y, 5.88, 14.94, .87, 1.05, red)
    # FIESP: a cut-off pyramidal tower with a tightly screened facade.
    x, y = 8.6, 5.7
    tower_bottom, tower_top = 10.6, 4.6
    box(x, y, .0, 14.1, 10.0, .44, 'blocks')
    box(x, y, .44, 11.6, 8.1, .55, 'shade')
    solid(ring(x, y, .99, tower_bottom / 2, 3.8, 4, pi / 4),
          ring(x, y, 16.9, tower_top / 2, 1.68, 4, pi / 4), 'shade')
    for row in range(28):
        f = row / 28
        z = .99 + f * 15.91
        half_width = (tower_bottom + (tower_top - tower_bottom) * f) / 2 * cos(pi / 4)
        half_depth = (3.8 + (1.68 - 3.8) * f) * cos(pi / 4)
        box(x, y - half_depth - .018, z, 2 * half_width, .043, .059, 'roof')
        box(x + half_width + .018, y, z, .043, 2 * half_depth, .059, 'roof')
        for bar in range(1, 14):
            offset = (bar - 7) / 7
            box(x + offset * half_width, y - half_depth - .019, z, .018, .031, .52, 'blue')
            box(x + half_width + .019, y + offset * half_depth, z, .031, .018, .52, 'blue')
    for px, py in ((-17, -2.7), (-17.4, .5), (-16, 4), (-12, 6), (2.5, .2), (16, 1.6), (17, 5), (14, -9), (5, -9)):
        tree(px, py)
    return (0, -1, 6.2), (16.0, -46, 21), (9.0, -42, 17.5)
