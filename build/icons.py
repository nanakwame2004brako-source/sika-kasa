# Renders the icon options, cast in the same gold, light and ground as the gauge (build/gold.py).
# blender -b -P build/icons.py -- <out folder> <samples> <size px> <option> [<option> ...]
# Options: cowrie, besesaka, weight, ringcowrie, cowrieweight, cowrieglass
# The last two are N.K.'s idea, 15 Dec 2026: the cowrie on top of the weight, in brass or in frosted glass, on a transparent background.
import sys, os
at = sys.argv.index('--') + 1
options = sys.argv[at + 3:]
sys.argv = sys.argv[:at + 3]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gold.py'), encoding='utf-8').read())


def sheet(name, nu, nv, at, mat):
    v = [at(i / (nu - 1) * 2 - 1, j / (nv - 1) * 2 - 1) for j in range(nv) for i in range(nu)]
    f = [(j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i) for j in range(nv - 1) for i in range(nu - 1)]
    return mesh(name, v, f, mat)


def cowrie(k, floor):
    """Sedie, the cowrie, seen from the side with the toothed opening."""
    L, W, H = .95, .68, .5
    slit = lambda y: .055 * math.sin(y * 2.4) + .015

    def at(u, v):
        y = math.sin(v * math.pi / 2)
        w = W * math.sqrt(max(0, 1 - y * y)) ** .86 * (1 + .13 * y)
        sx = math.sin(u * math.pi / 2)
        x = w * sx
        h = H * (max(0, 1 - sx * sx) ** .5) * max(0, 1 - y * y) ** .36
        d = x - slit(y)
        ends = smooth_step(.97, .8, abs(y))
        # Both lips roll down into a narrow opening, and the teeth run out across them.
        h -= .3 * math.exp(-(abs(d) / .05) ** 2) * ends
        h -= .07 * math.exp(-(abs(d) / .2) ** 2) * ends
        teeth = (.5 + .5 * math.cos(2 * math.pi * (y * L - abs(d) * .12) / .122)) ** 1.4
        h += .052 * teeth * smooth_step(.02, .06, abs(d)) * smooth_step(.27, .1, abs(d)) * ends
        return (x * k, y * L * k, floor + max(h, 0) * k)
    ob = sheet('cowrie', 620, 900, at, GOLD)
    # Nothing shines back out of the opening.
    ob.data.materials.append(PLATE)
    for f in ob.data.polygons:
        c = f.center / k
        y = c.y / L
        if abs(c.x - slit(y)) < .03 * smooth_step(.97, .8, abs(y)):
            f.material_index = 1
    return [ob]


def tube(name, pts, thick, closed, mat):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = thick, 10, True
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts):
        p.co = (*q, 1)
    sp.use_cyclic_u = closed
    for s in cu.splines:
        s.use_smooth = True
    cu.materials.append(mat)
    ob = bpy.data.objects.new(name, cu)
    sc.collection.objects.link(ob)
    return ob


def ball(x, y, z, r, flat, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=r, location=(x, y, z))
    o = bpy.context.object
    o.scale.z = flat
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    o.data.materials.append(mat)
    return o


def besesaka():
    """Bese Saka, the sack of kola nuts."""
    obs, z = [], -.04
    for q in range(4):
        a = math.pi / 4 + q * math.pi / 2
        ca, sa = math.cos(a), math.sin(a)
        put = lambda u, v: (u * ca - v * sa, u * sa + v * ca, z)
        pts = []
        for i in range(160):
            t = 2 * math.pi * i / 160
            pts.append(put(.66 + .44 * math.cos(t), .335 * math.sin(t) * (1 + .22 * math.cos(t))))
        obs.append(tube('petal', pts, .088, True, GOLD))
        obs.append(tube('stem', [put(.3 + .42 * i / 20, 0) for i in range(21)], .05, False, GOLD))
        x, y, _ = put(.76, 0)
        obs.append(ball(x, y, z, .125, .9, GOLD))
    obs.append(tube('hub', [(.17 * math.cos(2 * math.pi * i / 90), .17 * math.sin(2 * math.pi * i / 90), z + .03) for i in range(90)], .085, True, GOLD))
    return obs


def weight(plain=False, mat=None):
    """Abrammuo: a geometric weight, the kind that was put on the scale against gold dust."""
    S = .92
    turns = 2.0

    def spiral(x, y):
        r, a = math.hypot(x, y), math.atan2(y, x)
        best = 9
        for n in range(4):
            t = a + 2 * math.pi * n
            if 0 <= t <= turns * 2 * math.pi:
                best = min(best, abs(r - (.03 + .037 * t)))
        return best

    def at(u, v):
        x, y = u * S, v * S
        # A hand-cast block: the sides bow a little.
        x *= 1 + .02 * math.cos(v * 3)
        y *= 1 + .02 * math.cos(u * 3.4)
        edge = min(S - abs(u * S), S - abs(v * S))
        # Three steps up, like the stepped weights, with notches cut in the lowest one.
        run = u * S if S - abs(v * S) < S - abs(u * S) else v * S
        notch = smooth_step(.62, .8, .5 + .5 * math.cos(2 * math.pi * run / .23)) * (1 - smooth_step(.1, .14, edge))
        h = .2 * smooth_step(0, .04, edge) * (1 - .8 * notch)
        h += .13 * smooth_step(.17, .21, edge) + .11 * smooth_step(.3, .34, edge)
        if not plain:
            h += .13 * math.sqrt(max(0, 1 - (spiral(x, y) / .075) ** 2))
        return (x, y, -.2 + h)
    return [sheet('weight', 900, 900, at, mat or GOLD)]


BRASS = material('brass', (.62, .29, .085), 1, .36, .30, 22, rough_var=.1)


FROST = material('frost', (.86, .95, 1.0), 0, .30, .12, 30, rough_var=.05)
next(n for n in FROST.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Transmission Weight'].default_value = .82
sc.cycles.film_transparent_glass = True
sc.cycles.film_transparent_roughness = 1

sc.render.resolution_x = sc.render.resolution_y = height
sc.render.image_settings.file_format = 'PNG'
cam.ortho_scale = 2.9
# Darker than the app's ground, so the gold still reads at 48 px.
next(n for n in EARTH.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (.034, .019, .012, 1)
everything = list(sc.collection.objects)
for name in options:
    made = {'cowrie': lambda: cowrie(1.12, -.2), 'besesaka': besesaka, 'weight': weight, 'ringcowrie': lambda: cowrie(.64, -.11),
            'cowrieweight': lambda: weight(True, BRASS) + cowrie(.76, .2),
            'cowrieglass': lambda: weight(True, FROST) + cowrie(.76, .2)}[name]()
    for o in everything:
        if o.type in ('MESH', 'CURVE'):
            o.hide_render = not (o in dust or o is earth or (name == 'ringcowrie' and (o in scene_parts or o in beads)))
    if name in ('cowrieweight', 'cowrieglass'):
        for o in everything:
            if o.type in ('MESH', 'CURVE'):
                o.hide_render = True
        sc.render.film_transparent = True
        # This one sits on a bright sky, so it needs daylight.
        for o in everything:
            if o.type == 'LIGHT':
                o.data.energy *= 2.1
        bg.inputs[0].default_value = (.34, .20, .08, 1)
        sc.render.image_settings.color_mode = 'RGBA'
    paint(band, GOLD)
    for e in edges:
        paint(e, GOLD)
    # Without the ring in the way, the ground is level and the dust lies on it.
    for o in dust:
        o.hide_render = o.hide_render or (name != 'ringcowrie' and math.hypot(o.location.x, o.location.y) < 1.34)
    sc.render.filepath = f'{out}/{name}.png'
    bpy.ops.render.render(write_still=True)
    for o in made:
        bpy.data.objects.remove(o)
    print('done', name)
