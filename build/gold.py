# Renders the app's gold piece: Adinkrahene cast like an Akan goldweight. Path-traced in Cycles, seen straight on.
# blender -b -P build/gold.py -- <out folder> <samples> <height px> <pass> [<pass> ...]
# Passes: base (nothing filled), gold (outer ring in gold), red (outer ring in red-hot copper), full (everything gold, for the icon),
#         bead_on, bead_off, dome (the round add button), ground (the page behind every screen).
# Then: python build/gold_pack.py <out folder>
# Units: the outer ring's centre line has radius 1. The app's gauge is 2.2 units wide.
import bpy, math, sys, random
from mathutils import noise, Vector

out, samples, height, *passes = sys.argv[sys.argv.index('--') + 1:]
samples, height = int(samples), int(height)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
for kind in ('HIP', 'OPTIX', 'CUDA'):
    try:
        prefs.compute_device_type = kind
        prefs.get_devices()
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == kind
            sc.cycles.device = 'GPU'
            print('device', kind)
            break
    except TypeError:
        pass
sc.cycles.samples = samples
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 8
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'


def material(name, base, metal, rough, bump=0.0, scale=40.0, emit=None, rough_var=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value = (*base, 1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    if emit:
        p.inputs['Emission Color'].default_value = (*emit[0], 1)
        p.inputs['Emission Strength'].default_value = emit[1]
    tc = nt.nodes.new('ShaderNodeTexCoord')
    if bump:
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = 5
        b = nt.nodes.new('ShaderNodeBump')
        b.inputs['Strength'].default_value = bump
        b.inputs['Distance'].default_value = .02
        nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
        nt.links.new(n.outputs[0], b.inputs['Height'])
        nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    if rough_var:
        n2 = nt.nodes.new('ShaderNodeTexNoise')
        n2.inputs['Scale'].default_value = 7
        r = nt.nodes.new('ShaderNodeMapRange')
        r.inputs['To Min'].default_value = rough - rough_var
        r.inputs['To Max'].default_value = rough + rough_var
        nt.links.new(tc.outputs['Object'], n2.inputs['Vector'])
        nt.links.new(n2.outputs[0], r.inputs['Value'])
        nt.links.new(r.outputs[0], p.inputs['Roughness'])
    return m


GOLD = material('gold', (1.0, .575, .2), 1, .24, .22, 26, rough_var=.1)
DARK = material('dark', (.05, .036, .026), 1, .42, .22, 26, rough_var=.1)
RED = material('red', (.9, .17, .07), 1, .26, .22, 26, emit=((1, .07, .02), .05), rough_var=.1)
PLATE = material('plate', (.045, .033, .025), .8, .46, .25, 18, rough_var=.12)
EARTH = material('earth', (.085, .05, .032), 0, .74, .6, 30)


def mesh(name, verts, faces, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    sc.collection.objects.link(ob)
    me.materials.append(mat)
    if smooth:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return ob


def lathe(name, profile, mat, seg=360):
    v, f, n = [], [], len(profile)
    for i in range(seg):
        a = 2 * math.pi * i / seg
        for r, z in profile:
            v.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(seg):
        j = (i + 1) % seg
        for k in range(n - 1):
            f.append((i * n + k, i * n + k + 1, j * n + k + 1, j * n + k))
    return mesh(name, v, f, mat)


def ring(name, R, w, h, z, mat, seg=720, around=40, wobble=.0):
    v, f = [], []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        # Hand-cast, so never a perfect circle.
        k = 1 + wobble * noise.noise(Vector((math.cos(a) * 2.2, math.sin(a) * 2.2, 3)))
        for j in range(around):
            t = 2 * math.pi * j / around
            r = R + w * math.cos(t) * k
            v.append((r * math.cos(a), r * math.sin(a), z + h * math.sin(t) * k))
    for i in range(seg):
        for j in range(around):
            i2, j2 = (i + 1) % seg, (j + 1) % around
            f.append((i * around + j, i2 * around + j, i2 * around + j2, i * around + j2))
    return mesh(name, v, f, mat)


def rope(name, R, size, thick, turns, z, mat):
    """Two twisted strands, the wax thread that goldsmiths laid along an edge."""
    obs = []
    for s in (0, math.pi):
        cu = bpy.data.curves.new(name, 'CURVE')
        cu.dimensions = '3D'
        cu.bevel_depth = thick
        cu.bevel_resolution = 4
        sp = cu.splines.new('POLY')
        n = turns * 16
        sp.points.add(n - 1)
        for i in range(n):
            a = 2 * math.pi * i / n
            t = turns * a + s
            r = R + size * math.cos(t)
            sp.points[i].co = (r * math.cos(a), r * math.sin(a), z + size * math.sin(t), 1)
        sp.use_cyclic_u = True
        cu.materials.append(mat)
        ob = bpy.data.objects.new(name, cu)
        sc.collection.objects.link(ob)
        obs.append(ob)
    return obs


def smooth_step(a, b, x):
    t = max(0, min(1, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


# ---- The piece ----
profile = []
for i in range(221):
    r = 1.34 * i / 220
    dish = -.085 * (1 - smooth_step(.0, .70, r))
    bead_groove = -.05 * smooth_step(.735, .765, r) * (1 - smooth_step(.855, .885, r))
    ring_groove = -.045 * smooth_step(.895, .915, r) * (1 - smooth_step(1.085, 1.105, r))
    fall = -.16 * smooth_step(1.16, 1.34, r)
    profile.append((r, dish + bead_groove + ring_groove + fall))
plate = lathe('plate', profile, PLATE)
band = ring('band', 1.0, .074, .07, -.005, DARK, wobble=.06)
edges = rope('edge', 1.128, .0105, .0105, 150, .006, DARK) + rope('edge2', .712, .008, .008, 110, .004, DARK)

N = 240
size = 5.2
verts, faces = [], []
for y in range(N):
    for x in range(N):
        px, py = (x / (N - 1) - .5) * size, (y / (N - 1) - .5) * size
        d = math.hypot(px, py)
        h = noise.fractal(Vector((px * 1.7, py * 1.7, 1)), 1, 2, 7) * .11 * smooth_step(1.1, 1.75, d)
        verts.append((px, py, -.15 + h))
for y in range(N - 1):
    for x in range(N - 1):
        i = y * N + x
        faces.append((i, i + 1, i + N + 1, i + N))
earth = mesh('earth', verts, faces, EARTH)

# Gold dust left on the ground around it.
random.seed(57)
dust = []
for i in range(420):
    a, d = random.uniform(0, 2 * math.pi), 1.2 + abs(random.gauss(0, .34))
    s = random.choice([.003, .004, .005, .007, .011])
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=s, location=(d * math.cos(a), d * math.sin(a), 0))
    o = bpy.context.object
    px, py = o.location.x, o.location.y
    o.location.z = -.15 + noise.fractal(Vector((px * 1.7, py * 1.7, 1)), 1, 2, 7) * .11 * smooth_step(1.1, 1.75, d) + s * .5
    if d < 1.34:
        o.location.z = -.16 * smooth_step(1.16, 1.34, d) + s * .6
    o.rotation_euler = (random.random() * 6, random.random() * 6, 0)
    o.data.materials.append(GOLD)
    dust.append(o)

# The same ground without the piece, for the page behind every screen.
M, gv, gf = 300, [], []
for y in range(M):
    for x in range(M * 2 // 3):
        px, py = (x / (M * 2 // 3 - 1) - .5) * 4.2, (y / (M - 1) - .5) * 6.3
        gv.append((px, py, -.15 + noise.fractal(Vector((px * 1.3 + 9, py * 1.3 + 4, 1)), 1, 2, 7) * .12))
K = M * 2 // 3
for y in range(M - 1):
    for x in range(K - 1):
        i = y * K + x
        gf.append((i, i + 1, i + K + 1, i + K))
ground = mesh('ground', gv, gf, EARTH)

BEAD_R = .8125
beads = []
for i in range(31):
    a = math.pi / 2 - 2 * math.pi * i / 31
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=.043, location=(BEAD_R * math.cos(a), BEAD_R * math.sin(a), -.012))
    o = bpy.context.object
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    o.data.materials.append(GOLD)
    beads.append(o)
bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=.043, location=(0, 0, -.012))
bead = bpy.context.object
bead.data.polygons.foreach_set('use_smooth', [True] * len(bead.data.polygons))
bead.data.materials.append(GOLD)
dome = lathe('dome', [(0, .2)] + [(.5 * math.sin(t), .2 * math.cos(t)) for t in [math.pi / 2 * k / 40 for k in range(1, 41)]] + [(.5, -.04)], GOLD)


# ---- Light ----
def area(name, loc, size_x, size_y, power, colour):
    li = bpy.data.lights.new(name, 'AREA')
    li.shape = 'RECTANGLE'
    li.size, li.size_y, li.energy, li.color = size_x, size_y, power, colour
    o = bpy.data.objects.new(name, li)
    o.location = loc
    o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(o)


area('key', (-2.2, 3.1, 2.3), 1.6, .8, 150, (1, .80, .54))
area('strip', (.6, 3.6, 3.4), 3.2, .25, 60, (1, .90, .74))
area('rim', (3.2, -1.7, 1.1), .6, 2.4, 46, (.40, .66, 1))
area('low', (-2.6, -2.4, 1.1), 1.6, .4, 22, (1, .42, .18))
# The face of the gold looks straight at the viewer, so it needs something above to reflect.
area('sky', (-2.4, 3.0, 7.5), 4.6, 3.4, 150, (1, .88, .70))
w = bpy.data.worlds.new('w')
sc.world = w
w.use_nodes = True
bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
bg.inputs[0].default_value = (.05, .036, .026, 1)
bg.inputs[1].default_value = .6

cam = bpy.data.cameras.new('cam')
cam.type = 'ORTHO'
co = bpy.data.objects.new('cam', cam)
co.location = (0, 0, 6)
sc.collection.objects.link(co)
sc.camera = co

scene_parts = [plate, band, earth, *edges, *dust]


def paint(ob, mat):
    ob.data.materials[0] = mat


for name in passes:
    solo = name in ('bead_on', 'bead_off', 'dome')
    for o in scene_parts:
        o.hide_render = solo or name == 'ground'
    ground.hide_render = name != 'ground'
    for o in beads:
        o.hide_render = name != 'full'
    bead.hide_render = not name.startswith('bead')
    dome.hide_render = name != 'dome'
    sc.render.film_transparent = solo
    paint(bead, GOLD if name == 'bead_on' else DARK)
    paint(band, {'gold': GOLD, 'full': GOLD, 'red': RED}.get(name, DARK))
    for e in edges:
        paint(e, GOLD if name == 'full' else DARK)
    if solo:
        cam.ortho_scale = .1 if name != 'dome' else 1.04
        sc.render.resolution_x = sc.render.resolution_y = 96 if name != 'dome' else 360
    elif name == 'ground':
        cam.ortho_scale = 5.2
        sc.render.resolution_x, sc.render.resolution_y = 720, 1560
    else:
        # The picture is 3.3 units wide and 3.7 tall, with the piece in the middle.
        cam.ortho_scale = 3.7
        sc.render.resolution_y = height
        sc.render.resolution_x = round(height * 3.3 / 3.7)
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.filepath = f'{out}/{name}.png'
    bpy.ops.render.render(write_still=True)
    print('done', name)
