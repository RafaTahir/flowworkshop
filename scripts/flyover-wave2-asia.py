"""Original simplified landmark models for Wave 2.

Loaded by render-city-flyovers.py with the scene geometry helpers.
Adjacent blocks and distances are illustrative.
"""


def roof(x, y, z, width, depth, rise, finish):
    base = [(x-width/2, y-depth/2, z), (x+width/2, y-depth/2, z),
            (x+width/2, y+depth/2, z), (x-width/2, y+depth/2, z)]
    top = [(x-width*.39, y-.01, z+rise), (x+width*.39, y-.01, z+rise),
           (x+width*.39, y+.01, z+rise), (x-width*.39, y+.01, z+rise)]
    solid(base, top, finish)
    box(x, y, z, width * 1.02, depth * 1.02, .08, 'gold')


def park_grid(x, y, width, depth, rows=6):
    box(x, y, -.04, width, depth, .055, 'park')
    for i in range(rows):
        for j in range(rows):
            tx = x - width/2 + (i+.5) * width/rows
            ty = y - depth/2 + (j+.5) * depth/rows
            if i in (0, rows-1) or j in (0, rows-1):
                tree(tx, ty)


def bangkok():
    box(0, 1, -.45, 153, 137, .30, 'water')
    box(0, 37, -.31, 140, 57, .28, 'land')
    box(-23, -21, -.31, 93, 28, .28, 'land')
    urban_grid(-60, 59, 17, 61, 6, lambda x,y: 2 < x < 24 and y < 24, 4.1)
    urban_grid(-57, -12, -32, -9, 6, lambda x,y: False, 3.7)
    for x in range(-50, 49, 3):
        box(x, 8.8, -.065, 2.28, 1.05, .10, 'path')
        if x > 18 or x < -17:
            tree(x, 10.1)
    # Wat Arun: broad white stairs and a central Khmer-style prang encircled by four smaller towers.
    x,y = -10.8,-11.0
    box(x,y,-.38,14,10, .45,'path')
    for level in range(4):
        box(x,y,level*.27,10.8-level*1.4,8.5-level*1.2,.27,'sand')
    for dx,dy,h,rad in ((0,0,7.9,2.0),(-3.25,-2.5,3.7,.84),(3.25,-2.5,3.7,.84),(-3.25,2.5,3.7,.84),(3.25,2.5,3.7,.84)):
        z = .8
        cylinder(x+dx,y+dy,z,h*.27,rad,'steel',top=rad*.87,count=8,angle=pi/8)
        z += h*.27
        for level in range(7):
            width = rad*(.87-level*.105)
            cylinder(x+dx,y+dy,z,h*.086,width,'steel',top=width*.83,count=12)
            cylinder(x+dx,y+dy,z+h*.086,.075,width*.83,'tree' if level%2 else 'gold',count=12)
            z += h*.086+.075
        cylinder(x+dx,y+dy,z,h*.10,rad*.135,'gold',top=.014,count=9)
    # Grand Palace skyline: ordered white enclosure, tiled gables and golden chedi.
    x,y = 10,13.0
    box(x,y,.0,21,7,.50,'path')
    for dx,dy in ((-10,0),(10,0)):
        box(x+dx,y+dy,0,.24,7,.67,'steel')
    for dx,dy,w,d in ((-5,-.4,7.5,3.8),(2,.9,6.4,3.4),(7,1.2,4.7,2.6)):
        box(x+dx,y+dy,.50,w,d,1.8,'sand')
        for i in range(3):
            roof(x+dx,y+dy,2.3+i*.40,w-i*.95,d-i*.72,1.01,'warm' if i==1 else 'park')
    x,y=10.0,10.4
    for z,rad,h in ((.48,1.7,.68),(1.16,1.45,.43),(1.59,1.25,1.85),(3.44,.70,.68),(4.12,.33,2.13)):
        cylinder(x,y,z,h,rad,'gold',top=rad*.53,count=24)
    return (-1.7, 0.7, 3.15), (8, -51, 17.9), (4.5, -51, 16.9)


def manila():
    box(0, 1, -.55, 174, 122, .31, 'water')
    box(-5, 10, -.31, 137, 70, .25, 'road')
    urban_grid(-48, 50, -23, 64, 6, lambda x,y: -17<x<20 and -9<y<19, 5.4)
    # Intramuros walls and parade ground.
    park_grid(-1.2, 6.0, 32.6, 23.2, 8)
    for x in (-17.4,15.1):
        box(x,6.0,.02,.82,23.2,.72,'warm')
    box(-1.15,-5.55,.025,32.6,.82,.72,'warm')
    # Manila Cathedral: Latin-cross base, domed crossing, front centre gable and bell tower.
    x,y=-6.4,3.2
    box(x,y,.02,6.5,11.8,.35,'path')
    box(x,y,.37,5.6,10.1,2.52,'sand')
    box(x,y-1,.37,7.1,3.19,2.44,'sand')
    roof(x,y+.38,2.77,5.80,9.3,1.67,'warm')
    for dx in (-1.57,0,1.57):
        box(x+dx,y-5.066,.43,.79,.09,1.35,'shade')
        cylinder(x+dx,y-5.18,1.70,.17,.43,'steel',ry=.18,count=10)
    box(x-3.3,y-3.7,.36,1.46,1.52,4.36,'sand')
    box(x-3.3,y-4.47,3.54,.51,.07,.62,'shade')
    roof(x-3.3,y-3.7,4.72,1.65,1.65,1.22,'warm')
    for j in range(8):
        bottom = .99 * cos(j*pi/17)
        top = .99 * cos((j+1)*pi/17)
        cylinder(x,y+1.2,3.65+j*.142,.143,bottom,'warm',top=top,count=18)
    cylinder(x,y+1.2,4.79,.63,.12,'steel',top=.048,count=8)
    # Fort Santiago: monumental central arch, shallow triangular pediment, walls.
    x,y=9.0,5.3
    for side in (-1,1):
        box(x+side*2.15,y,.04,2.78,1.3,2.24,'warm')
        box(x+side*3.80,y,0,1.30,3.03,1.15,'warm')
        for z in (.56,1.15,1.84):
            box(x+side*2.1,y-.656,z,2.7,.047,.052,'path')
    for index in range(9):
        first=index*pi/9
        last=(index+1)*pi/9
        points=[(x+r*cos(a), 1.39+r*sin(a)) for r,a in ((.76,first), (1.11,first), (1.11,last), (.76,last))]
        solid([(px,y-.71,pz) for px,pz in points], [(px,y+.70,pz) for px,pz in points], 'sand')
    box(x,y,2.25,6.95,1.54,.26,'sand')
    roof(x,y,2.51,5.5,1.4,1.25,'warm')
    return (-.7, 3.5, 2.8), (7.0, -38, 14.1), (3.3, -38, 13.1)


def jakarta():
    box(0, 15, -.43, 162, 120, .40, 'road')
    urban_grid(-55, 57, -13, 62, 6, lambda x,y: -22<x<22 and -7<y<22, 8.3)
    park_grid(-9.9, 7.8, 19.5, 20, 9)
    box(-9.9, 7.8,.01,10.8,10.8,.15,'path')
    # Monas: wide stepped base, slender square obelisk, rim platform and asymmetric gold flame.
    x,y=-9.9,7.8
    for level in range(5):
        box(x,y,.16+level*.15,9.1-level*1.12,9.1-level*1.12,.16,'sand')
    box(x,y,.93,4.4,4.4,.85,'steel')
    cylinder(x,y,1.78,11.19,1.32,'steel',top=.80,count=4,angle=pi/4)
    box(x,y,12.97,1.85,1.85,.46,'sand')
    for dx,dy,h in ((-.08,.22,1.84),(-.43,.08,1.15),(.41,.09,1.45),(.10,-.24,1.52)):
        cylinder(x+dx,y+dy,13.43,h,.34,'gold',top=.018,count=9)
    # Istiqlal Mosque: large dome, broad low rectangular prayer hall and single slim minaret.
    x,y=8.7,10.3
    box(x,y,0,14.8,12.2,.41,'path')
    box(x,y,.41,13.8,11.2,2.13,'sand')
    box(x,y,2.54,13.75,11.1,.18,'steel')
    box(x,y+.55,2.72,7.4,7.2,.72,'sand')
    for i in range(20):
        box(x-6.31+i*.666,y-5.61,1.35,.26,.055,1.38,'shade')
    for i in range(11):
        cylinder(x,y+.65,3.44+i*.228,.229,3.21*cos(i*pi/24),'steel',top=3.21*cos((i+1)*pi/24),count=26)
    cylinder(x,y+.65,5.94,.92,.10,'steel',top=.02)
    x,y=15.5,5.9
    cylinder(x,y,0,7.9,.33,'sand',top=.29,count=10)
    cylinder(x,y,7.9,.22,.59,'steel',count=13)
    cylinder(x,y,8.12,1.71,.245,'steel',top=.031,count=10)
    return (-1.1, 6.8, 5.1), (7.0, -38, 18.5), (2.9, -38, 17.8)


def ho_chi_minh_city():
    box(0,6,-.48,171,144,.28,'water')
    box(0,29,-.30,156,72,.26,'road')
    urban_grid(-62, 64, 4, 63, 6, lambda x,y: -12<x<16 and y<16, 8.2)
    box(-4.6,-4.4,-.18,75,.65,.16,'path')
    for x in range(-34,32,2):
        tree(x,-3.9)
    # Bitexco: rounded taper, broad platform cantilevered high over the river-facing side.
    x,y=-8.9,6.6
    box(x,y,0,7.8,5.1,.22,'path')
    for i in range(38):
        radius=1.74-i*.027
        cylinder(x+i*.009,y,.22+i*.30,.305,radius,'glass',top=radius-.03,ry=radius*.80,count=18,angle=pi/18)
        if i%3==0:
            cylinder(x+i*.009,y,.32+i*.30,.043,radius+.035,'steel',ry=radius*.80,count=18,angle=pi/18)
    box(x-1.55,y,9.07,3.2,.69,.14,'steel')
    cylinder(x-2.83,y,9.21,.16,1.45,'steel',ry=1.05,count=21)
    cylinder(x-2.83,y,9.37,.037,1.21,'shade',ry=.87,count=21)
    # Landmark 81: terraced bundle of rectangular shafts, crown and needle.
    x,y=7.4,12.0
    for dx,dy,z,wd,dp,ht in ((0,0,0,4.5,4.1,9.2),(0,0,9.2,3.45,3.35,5.1),(.41,0,14.3,2.67,2.45,3.2),
                              (.47,.16,17.5,1.91,1.64,1.32),(.64,.22,18.82,1.16,1.12,1.25)):
        box(x+dx,y+dy,z,wd,dp,ht,'glass')
        for j in range(1,int(ht/.31)):
            box(x+dx,y+dy-dp/2,z+j*.31,wd*.94,.041,.068,'steel' if j%4 else 'shade')
        for j in (-.37,-.14,.14,.37):
            box(x+dx+j*wd,y+dy-dp/2,z,wd*.034,.059,ht,'steel')
    box(x-1.74,y-.43,8.60,1.27,2.02,4.27,'blue')
    box(x+1.81,y-.5,8.83,1.1,2.2,2.65,'blue')
    cylinder(x+.64,y+.22,20.07,1.99,.115,'steel',top=.022,count=9)
    return (-1.8, 7.5, 10.0), (10.0, -37, 21.0), (5.5, -37, 20.3)
