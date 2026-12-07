"""Render the original illustrated city studies with Blender.

The city guides use the photographic assets built by render-city-photography.py.

blender -b -t 3 --factory-startup --python scripts/render-city-flyovers.py -- CITY OUTPUT_DIR [--still]
The output is an image sequence. Use an H.264 encoder to package it at 15 fps.
All geometry is original and simplified. This script needs no downloaded models.
"""

import argparse
from collections import defaultdict
from math import cos, pi, sin
from pathlib import Path
from random import Random
import runpy
import sys

import bpy
from mathutils import Vector


parser = argparse.ArgumentParser()
city_seeds = {
    'new-york': 433, 'singapore': 71, 'kuala-lumpur': 190,
    'london': 126, 'sydney': 230, 'bangkok': 51, 'jakarta': 638,
    'manila': 29, 'ho-chi-minh-city': 139,
    'san-francisco': 340, 'toronto': 282, 'mexico-city': 512, 'sao-paulo': 619,
}
parser.add_argument('city', choices=city_seeds)
parser.add_argument('output', type=Path)
parser.add_argument('--still', action='store_true')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
args.output.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
rng = Random(city_seeds[args.city])

colors = {
    'land': '#4e6562', 'blocks': '#758280', 'road': '#394950', 'water': '#437c8c',
    'park': '#2c5a4e', 'tree': '#438877', 'path': '#ced2bd',
    'glass': '#6893a6', 'light': '#b1c3c5', 'blue': '#557789',
    'warm': '#b7a996', 'sand': '#d4c8ab', 'slate': '#647482',
    'steel': '#cfdae1', 'shade': '#344f63', 'gold': '#d9bc72', 'roof': '#879699',
}


def material(name, color):
    rgb = [int(color[pos:pos + 2], 16) / 255 for pos in (1, 3, 5)]
    linear = [channel / 12.92 if channel <= .04045 else ((channel + .055) / 1.055) ** 2.4 for channel in rgb]
    result = bpy.data.materials.new(name)
    result.diffuse_color = (*linear, 1)
    return result


materials = {name: material(name, color) for name, color in colors.items()}
geometry = defaultdict(lambda: ([], []))


def ring(x, y, z, rx, ry, count, angle=0):
    return [(x + rx * cos(angle + i * 2 * pi / count),
             y + ry * sin(angle + i * 2 * pi / count), z) for i in range(count)]


def solid(bottom, top, color):
    vertices, faces = geometry[color]
    offset = len(vertices)
    n = len(bottom)
    vertices.extend(bottom + top)
    faces.extend((tuple(range(offset + n - 1, offset - 1, -1)),
                  tuple(range(offset + n, offset + n * 2))))
    faces.extend(tuple(offset + position for position in (i, (i + 1) % n, n + (i + 1) % n, n + i)) for i in range(n))


def cylinder(x, y, z, height, rx, color, *, top=None, ry=None, count=16, angle=0):
    ry = rx if ry is None else ry
    top = rx if top is None else top
    solid(ring(x, y, z, rx, ry, count, angle),
          ring(x, y, z + height, top, ry * top / rx, count, angle), color)


def box(x, y, z, width, depth, height, color):
    points = [(x - width / 2, y - depth / 2), (x + width / 2, y - depth / 2),
              (x + width / 2, y + depth / 2), (x - width / 2, y + depth / 2)]
    solid([(a, b, z) for a, b in points], [(a, b, z + height) for a, b in points], color)


def tree(x, y):
    size = rng.uniform(.33, .62)
    cylinder(x, y, .08, .24, .065, 'warm', count=5)
    cylinder(x, y, .30, size, size, 'park' if rng.random() < .5 else 'tree', top=.075, count=7)


def block_tower(x, y, width, depth, height, finish, step=.55):
    box(x, y, 0, width, depth, height, finish)
    box(x, y, height, width * .93, depth * .93, .085, 'roof')
    floors = int(height / step)
    for level in range(1, floors + 1):
        z = level * step - step * .48
        if z + .12 >= height:
            break
        tint = 'light' if rng.random() < .28 else 'shade'
        box(x, y - depth / 2, z, width * .84, .035, .10, tint)
        box(x, y + depth / 2, z, width * .84, .035, .10, tint)
        box(x + width / 2, y, z, .035, depth * .84, .10, tint)
        box(x - width / 2, y, z, .035, depth * .84, .10, tint)


def urban_grid(start_x, end_x, start_y, end_y, spacing, skip, height):
    for x in range(start_x, end_x, spacing):
        for y in range(start_y, end_y, spacing):
            if skip(x, y):
                continue
            box(x, y, -.045, spacing - .9, spacing - 1, .055, 'blocks')
            if rng.random() < .09:
                box(x, y, .016, spacing - 1, spacing - 1.1, .035, 'park')
                for dx, dy in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
                    tree(x + dx, y + dy)
                continue
            for dx, dy in ((-1.12, -1.02), (1.06, .98)):
                w, d = rng.uniform(1.22, 2.13), rng.uniform(1.3, 2.24)
                h = .88 + rng.random() ** 2 * height
                block_tower(x + dx, y + dy, w, d, h, rng.choice(('warm', 'blue', 'slate', 'glass', 'sand')))


def new_york():
    box(0, 12, -.45, 112, 150, .4, 'road')
    urban_grid(-40, 45, -27, 67, 5, lambda x, y: -13 < x < 14 and -8 < y < 9, 10.5)
    urban_grid(-57, 61, 36, 81, 6, lambda x, y: x % 3 == 1, 8)
    for x, y, w, depth in ((-6.3, -2, 6.0, 6.4), (6.2, 2.9, 5.0, 6.2)):
        box(x, y, -.05, w + 2, depth + 2, .06, 'blocks')
    # Empire State: the lower setback sequence, tall shaft, octagonal mooring mast and antenna.
    x, y = -6.3, -2.0
    for z, w, d, h, tint in ((0, 6.0, 6.4, 2.15, 'warm'), (2.15, 5.1, 5.5, 2.0, 'sand'),
                              (4.15, 4.2, 4.8, 1.75, 'sand'), (5.9, 3.55, 3.95, 10.2, 'sand'),
                              (16.1, 2.9, 3.22, .9, 'sand'), (17.0, 2.0, 2.22, .75, 'steel')):
        box(x, y, z, w, d, h, tint)
    for i in range(17):
        box(x, y - 1.976, 6.15 + i * .56, 3.25, .04, .17, 'shade')
        box(x + 1.778, y, 6.15 + i * .56, .04, 3.54, .17, 'shade')
    cylinder(x, y, 17.75, 1.72, .95, 'steel', top=.48, count=8, angle=pi/8)
    cylinder(x, y, 19.46, 2.65, .12, 'steel', top=.04)
    # Chrysler: terraced steel crown and the thin needle above its arc-shaped setbacks.
    x, y = 6.2, 2.9
    for z, w, h in ((0, 4.2, 3.0), (3, 3.6, 2.8), (5.8, 3.05, 7.8)):
        box(x, y, z, w, w, h, 'light')
    for i in range(13):
        box(x, y - 1.53, 6.05 + i * .55, 2.73, .035, .15, 'shade')
        box(x + 1.53, y, 6.05 + i * .55, .035, 2.73, .15, 'shade')
    for i in range(6):
        radius = 1.68 - i * .25
        z = 13.55 + i * .32
        cylinder(x, y, z, .29, radius, 'steel', top=radius - .23, count=8, angle=pi/8)
        cylinder(x, y, z + .29, .04, radius - .19, 'shade', count=8, angle=pi/8)
    cylinder(x, y, 15.45, 1.8, .16, 'steel', top=.028)
    return (0, 0, 9.1), (19, -39, 23.0), (15, -39, 22.0)


def singapore():
    box(0, -20, -.51, 250, 220, .33, 'water')
    box(0, 38, -.3, 120, 66, .24, 'land')
    box(-22, 7, -.3, 70, 15, .24, 'land')
    box(-1, 6.5, -.08, 51, 1.0, .09, 'path')
    urban_grid(16, 57, 14, 64, 5, lambda x, y: x < 25 and y < 20, 12.0)
    urban_grid(-54, -17, 14, 55, 5, lambda x, y: x > -25 and y < 24, 10.0)
    # Marina Bay Sands: three paired sloping towers supporting one long SkyPark.
    for x in (-6.8, -1.7, 3.4):
        solid([(x-1.27, 10.55, 0), (x+1.27, 10.55, 0), (x+1.27, 12.05, 0), (x-1.27, 12.05, 0)],
              [(x-.94, 12.0, 10.05), (x+.94, 12.0, 10.05), (x+.94, 13.23, 10.05), (x-.94, 13.23, 10.05)], 'glass')
        box(x, 14.15, 0, 2.18, 1.65, 10.05, 'light')
        for i in range(20):
            z = .45 + i * .46
            box(x, 10.54 + z * .1435, z, 2.05 - z * .027, .055, .090, 'shade')
        box(x, 13.0, 0, 2.45, 4.9, .85, 'sand')
    cylinder(-1.5, 13.0, 10.05, .62, 8.65, 'steel', top=8.44, ry=1.67, count=30)
    cylinder(-1.55, 13.0, 10.67, .12, 8.42, 'park', ry=1.47, count=30)
    box(-.2, 12.65, 10.79, 7.0, .66, .075, 'water')
    for x in (-8.6, -7.5, -6.4, 4.1, 5.1, 6.06):
        cylinder(x, 13.45, 10.79, .19, .26, 'tree', top=.12, count=8)
    # ArtScience Museum: the compact waterside base and ten outward white petals.
    x, y = -12.4, 8.4
    cylinder(x, y, -.02, .31, 2.3, 'path', count=24)
    cylinder(x, y, .26, .95, 1.48, 'steel', top=.91, count=20)
    for i in range(10):
        a = i * 2 * pi / 10
        inside = ring(x + .46*cos(a), y + .46*sin(a), .95, .38, .38, 8, a)
        outside = ring(x + 2.17*cos(a), y + 2.17*sin(a), 2.05 + .45*cos(a - 1), .64, .62, 8, a)
        solid(inside, outside, 'steel' if i % 3 else 'light')
    for x in range(-20, 13, 2):
        tree(x, 7.4)
    for i in range(110):
        x, y = rng.uniform(-39, 29), rng.uniform(-33, 4)
        box(x, y, -.168, rng.uniform(.12, 2.3), .026, .003, 'glass' if i % 3 else 'light')
    return (-2, 12, 4.2), (-10, -25, 12.5), (-6.5, -24.5, 12.0)


def kuala_lumpur():
    box(0, 14, -.5, 170, 145, .45, 'road')
    urban_grid(-53, 54, -14, 65, 5, lambda x, y: -15 < x < 16 and -7 < y < 17, 11.4)
    box(-4.6, 4.2, -.05, 12.5, 7.4, .08, 'path')
    box(1.8, -1.7, -.05, 18.5, 6.0, .07, 'park')
    for i in range(44):
        tree(rng.uniform(-6.6, 10), rng.uniform(-4.25, 1.4))
    box(1.35, -2.2, .023, 5.0, 1.0, .025, 'water')
    # Petronas: matched floorplates, tiered crowns, needles and mid-height skybridge.
    for x in (-7.2, -2.75):
        y = 4.35
        for z, radius, h in ((0, 1.70, 4.4), (4.4, 1.59, 5.45), (9.85, 1.50, 5.1),
                             (14.95, 1.34, 2.60), (17.55, 1.07, 1.1), (18.65, .83, .85),
                             (19.5, .67, .70), (20.2, .49, .56), (20.76, .30, .6)):
            cylinder(x, y, z, h, radius, 'glass', count=8, angle=pi/8)
            for level in range(int(h / .29)):
                cylinder(x, y, z + .15 + level * .29, .078, radius + .055, 'steel', count=8, angle=pi/8)
        cylinder(x, y, 21.35, 1.28, .12, 'steel', top=.04)
        cylinder(x, y, 22.62, .61, .045, 'steel', top=.016)
    box(-4.97, 4.35, 8.75, 4.4, .77, .35, 'steel')
    box(-4.97, 4.35, 9.11, 4.25, .71, .23, 'shade')
    # Menara Kuala Lumpur: tapered concrete shaft, faceted observation deck and aerial.
    x, y = 7.9, 12.2
    cylinder(x, y, 0, .85, 3.3, 'park', top=2.4, count=20)
    cylinder(x, y, .85, 10.85, .70, 'sand', top=.44, count=12)
    cylinder(x, y, 11.7, .72, .59, 'steel', top=1.26, count=16)
    cylinder(x, y, 12.42, 1.07, 1.27, 'shade', count=16)
    cylinder(x, y, 12.55, .10, 1.29, 'light', count=16)
    cylinder(x, y, 13.48, .51, 1.28, 'steel', top=.75, count=16)
    cylinder(x, y, 13.99, 3.12, .188, 'warm', top=.04, count=9)
    return (-2, 4.8, 10.1), (14, -38, 21.7), (10, -38, 20.6)


scenes = {'new-york': new_york, 'singapore': singapore, 'kuala-lumpur': kuala_lumpur}
scene_modules = {
    'london': 'flyover-wave2-west', 'sydney': 'flyover-wave2-west',
    'bangkok': 'flyover-wave2-asia', 'jakarta': 'flyover-wave2-asia',
    'manila': 'flyover-wave2-asia', 'ho-chi-minh-city': 'flyover-wave2-asia',
    'san-francisco': 'flyover-wave3-north', 'toronto': 'flyover-wave3-north',
    'mexico-city': 'flyover-wave3-south', 'sao-paulo': 'flyover-wave3-south',
}
if args.city in scenes:
    draw_city = scenes[args.city]
else:
    source = Path(__file__).with_name(scene_modules[args.city] + '.py')
    draw_city = runpy.run_path(str(source), init_globals=globals())[args.city.replace('-', '_')]
target, start, end = draw_city()
for color, (vertices, faces) in geometry.items():
    mesh = bpy.data.meshes.new(color)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(color, mesh)
    scene.collection.objects.link(obj)
    obj.data.materials.append(materials[color])

camera = bpy.data.objects.new('Flyover', bpy.data.cameras.new('Lens'))
scene.collection.objects.link(camera)
camera.data.lens = 36
camera.data.clip_end = 300
scene.camera = camera
for frame, location in ((1, start), (120, end)):
    camera.location = location
    camera.rotation_euler = (Vector(target) - camera.location).to_track_quat('-Z', 'Y').to_euler()
    for prop in ('location', 'rotation_euler'):
        camera.keyframe_insert(data_path=prop, frame=frame)

scene.render.engine = 'BLENDER_WORKBENCH'
shading = scene.display.shading
shading.light = 'STUDIO'
shading.studio_light = 'paint.sl'
shading.background_type = 'WORLD'
shading.color_type = 'MATERIAL'
shading.show_shadows = True
shading.show_cavity = True
shading.cavity_type = 'BOTH'
shading.curvature_ridge_factor = .85
shading.curvature_valley_factor = 1.2
shading.cavity_ridge_factor = .65
shading.cavity_valley_factor = 1.0
scene.display.render_aa = '5'
scene.world = bpy.data.worlds.new('Blue haze')
scene.world.color = (.22, .34, .45)
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_x = 960
scene.render.resolution_y = 600
scene.render.resolution_percentage = 100
scene.render.fps = 15
scene.frame_start = 1
scene.frame_end = 120
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.compression = 12
if args.still:
    scene.frame_set(1)
    scene.render.filepath = str(args.output / 'poster.png')
    bpy.ops.render.render(write_still=True)
else:
    scene.render.filepath = str(args.output / 'frame_')
    bpy.ops.render.render(animation=True)
