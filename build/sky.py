# Renders the clouds for the app's sky: real volumes, path-traced, on a transparent background.
# blender -b -P build/sky.py -- <out folder> <samples> <width px> <day|dusk|both> <cloud> [<cloud> ...]
# Clouds: heap, long, puff, bank
import bpy, math, sys, random, os
import numpy as np
import openvdb
from mathutils import Vector

out, samples, width, when, *clouds = sys.argv[sys.argv.index('--') + 1:]
samples, width = int(samples), int(width)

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
            break
    except TypeError:
        pass
sc.cycles.samples = samples
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 24
sc.cycles.volume_bounces = 24
sc.cycles.volume_step_rate = 1
sc.render.film_transparent = True
sc.view_settings.view_transform = 'Standard'

VOX = .022


def grow(seeds, rng, levels=3):
    """A cumulus is lumps on lumps: smaller ones sit on the upper surface of bigger ones."""
    balls, front = list(seeds), list(seeds)
    for level in range(levels):
        nxt = []
        for x, y, z, r in front:
            for _ in range((11, 9, 6)[level]):
                a, up = rng.uniform(0, 2 * math.pi), rng.uniform(-.25, 1)
                s = math.sqrt(1 - up * up)
                k = r * rng.uniform(.30, .52)
                d = r * rng.uniform(.78, .98)
                nxt.append((x + d * s * math.cos(a), y + d * s * math.sin(a) * .9, z + d * up, k))
        balls += nxt
        front = nxt
    return balls


SHAPES = {
    'heap': ([(-.9, 0, .25, .5), (-.25, 0, .5, .72), (.45, .1, .42, .6), (1.05, 0, .2, .42), (.1, -.1, .95, .5), (-1.45, 0, .1, .28), (1.55, 0, .08, .26)], 4, 4.6, 2.6),
    'long': ([(-1.9, 0, .06, .24), (-1.4, 0, .12, .38), (-.85, 0, .2, .48), (-.3, 0, .3, .52), (.25, 0, .2, .5), (.8, 0, .3, .5), (1.35, 0, .14, .42), (1.85, 0, .06, .28)], 9, 5.4, 1.7),
    'puff': ([(-.35, 0, .15, .34), (.15, 0, .28, .44), (.6, 0, .12, .27)], 21, 2.7, 1.5),
    'bank': ([(-3.3, 0, .1, .7), (-2.5, .2, .5, .85), (-1.6, 0, .15, .7), (-.8, .2, .2, .62), (0, 0, 0, .6), (.8, .2, .25, .68), (1.7, 0, .4, .85), (2.5, .2, .8, .95), (3.3, 0, .35, .85), (-2.6, -.3, -.4, .9), (-1, -.3, -.5, .9), (.7, -.3, -.5, .9), (2.2, -.3, -.3, 1)], 33, 6.6, 3.2),
}


def field(name):
    seeds, seed, wide, tall = SHAPES[name]
    rng = random.Random(seed)
    balls = grow(seeds, rng)
    lo = np.array([min(b[i] - b[3] for b in balls) for i in range(3)]) - .2
    hi = np.array([max(b[i] + b[3] for b in balls) for i in range(3)]) + .2
    n = np.ceil((hi - lo) / VOX).astype(int)
    d = np.zeros(n, dtype=np.float32)
    axis = [lo[i] + (np.arange(n[i]) + .5) * VOX for i in range(3)]
    for x, y, z, r in balls:
        c = (x, y, z)
        w = []
        for i in range(3):
            a, b = np.searchsorted(axis[i], [c[i] - r, c[i] + r])
            w.append(slice(a, b))
        q = (axis[0][w[0]][:, None, None] - x) ** 2 + (axis[1][w[1]][None, :, None] - y) ** 2 + (axis[2][w[2]][None, None, :] - z) ** 2
        # Distance inside the lump, in units, so big and small lumps get the same soft edge.
        np.maximum(d[w[0], w[1], w[2]], r - np.sqrt(q), out=d[w[0], w[1], w[2]])
    # Wisps: fractal noise bites into the edge.
    g = np.random.default_rng(seed)
    f = np.fft.rfftn(g.standard_normal(n).astype(np.float32))
    k = np.sqrt(np.fft.fftfreq(n[0])[:, None, None] ** 2 + np.fft.fftfreq(n[1])[None, :, None] ** 2 + np.fft.rfftfreq(n[2])[None, None, :] ** 2)
    k[0, 0, 0] = 1
    f *= np.where(k < .012, 0, k ** -1.75)
    noise = np.fft.irfftn(f, s=tuple(n)).astype(np.float32)
    noise /= noise.std()
    d = d - .035 - .028 * noise * (d > 0)
    rho = np.clip(d / (.16 if name == 'bank' else .075), 0, 1)
    if name != 'bank':
        # Flat, thinning base.
        z = axis[2][None, None, :]
        rho *= np.clip((z + .12 + .05 * noise) / .3, 0, 1)
    return rho.astype(np.float32), lo, wide, tall


def light(name, kind, rot, energy, colour, angle=.03):
    li = bpy.data.lights.new(name, kind)
    li.energy, li.color, li.angle = energy, colour, angle
    o = bpy.data.objects.new(name, li)
    o.rotation_euler = Vector(rot).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(o)
    return o


w = bpy.data.worlds.new('w')
sc.world = w
w.use_nodes = True
nt = w.node_tree
bg = next(n for n in nt.nodes if n.type == 'BACKGROUND')
# Light from all round: one colour from above, another from below.
tc, sep, ramp = nt.nodes.new('ShaderNodeTexCoord'), nt.nodes.new('ShaderNodeSeparateXYZ'), nt.nodes.new('ShaderNodeValToRGB')
half = nt.nodes.new('ShaderNodeMapRange')
half.inputs['From Min'].default_value = -1
nt.links.new(tc.outputs['Generated'], sep.inputs[0])
nt.links.new(sep.outputs['Z'], half.inputs['Value'])
nt.links.new(half.outputs[0], ramp.inputs[0])
nt.links.new(ramp.outputs[0], bg.inputs[0])

mat = bpy.data.materials.new('cloud')
mat.use_nodes = True
m = mat.node_tree
for n in list(m.nodes):
    if n.type != 'OUTPUT_MATERIAL':
        m.nodes.remove(n)
vol = m.nodes.new('ShaderNodeVolumePrincipled')
vol.inputs['Color'].default_value = (.99, .99, .99, 1)
vol.inputs['Density'].default_value = 30
vol.inputs['Anisotropy'].default_value = .35
m.links.new(vol.outputs[0], next(n for n in m.nodes if n.type == 'OUTPUT_MATERIAL').inputs['Volume'])

cam = bpy.data.cameras.new('cam')
cam.type = 'ORTHO'
co = bpy.data.objects.new('cam', cam)
sc.collection.objects.link(co)
sc.camera = co

LIGHT = {
    # Sun high on the left and a little behind you; blue from the sky, white bounced up.
    'day': ([('sun', (.62, .5, -.72), 4.1, (1, .955, .88))], ((.60, .78, 1, 1), (.34, .62, 1, 1), .72)),
    # Sun at the horizon on the left, behind the clouds: burning edges, violet bodies.
    'dusk': ([('sun', (.8, .30, .12), 9.5, (1, .36, .13)), ('glow', (.2, -.9, .3), 1.2, (1, .34, .42))], ((.95, .26, .34, 1), (.22, .15, .62, 1), .6)),
}

for name in clouds:
    rho, lo, wide, tall = field(name)
    grid = openvdb.FloatGrid()
    grid.copyFromArray(rho, tolerance=1e-4)
    grid.name = 'density'
    grid.gridClass = openvdb.GridClass.FOG_VOLUME
    tr = openvdb.createLinearTransform(voxelSize=VOX)
    tr.postTranslate(tuple(float(v) for v in lo))
    grid.transform = tr
    path = os.path.abspath(f'{out}/{name}.vdb')
    openvdb.write(path, grids=[grid])
    v = bpy.data.volumes.new(name)
    v.filepath = path
    v.materials.append(mat)
    ob = bpy.data.objects.new(name, v)
    sc.collection.objects.link(ob)
    mid = {'heap': .68, 'long': .34, 'puff': .34, 'bank': .55}[name]
    co.location = (0, -9, mid - .5)
    co.rotation_euler = (math.radians(90 + 3), 0, 0)
    cam.ortho_scale = max(wide, tall)
    sc.render.resolution_x, sc.render.resolution_y = width, round(width * tall / wide)
    for mode in ('day', 'dusk') if when == 'both' else (when,):
        suns, (below, above, power) = LIGHT[mode]
        made = [light(n, 'SUN', *a) for n, *a in suns]
        ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = below, above
        bg.inputs[1].default_value = power
        sc.render.image_settings.file_format = 'PNG'
        sc.render.image_settings.color_mode = 'RGBA'
        sc.render.filepath = f'{out}/{name}_{mode}.png'
        bpy.ops.render.render(write_still=True)
        for o in made:
            bpy.data.objects.remove(o)
        print('done', name, mode, flush=True)
    bpy.data.objects.remove(ob)
