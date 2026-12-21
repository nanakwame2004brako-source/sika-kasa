# Renders the ring that floats in the sky, once for each mode, on a transparent background. Shapes, gold and beads come from gold.py.
# blender -b -P build/ring.py -- <out folder> <samples> <size px> <day|dusk|both>
# Every picture of the ring is 2.4 units wide; the app's gauge is 2.2.
import sys, os
at = sys.argv.index('--') + 1
when = sys.argv[at + 3]
sys.argv = sys.argv[:at + 3]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gold.py'), encoding='utf-8').read())

for o in list(sc.collection.objects):
    if o.type == 'LIGHT' or o in dust or o in (earth, ground, plate):
        bpy.data.objects.remove(o)

# No plate: the ring, the beads and one thread of rope float, and the sky shows through.
for o in edges[:2]:
    bpy.data.objects.remove(o)
edges = edges[2:]
WHITE = material('white', (.86, .91, .98), 0, .24, .06, 22, rough_var=.05)
DUSK = material('dusk', (.46, .26, .62), .15, .24, .08, 24, rough_var=.06)

# Gold needs something dark to reflect or it turns beige, so only matt surfaces see the bright sky.
nt = w.node_tree
path, mix = nt.nodes.new('ShaderNodeLightPath'), nt.nodes.new('ShaderNodeMix')
mix.data_type = 'RGBA'
rgba = [i for i in mix.inputs if i.type == 'RGBA']
nt.links.new(path.outputs['Is Glossy Ray'], mix.inputs[0])
nt.links.new(next(o for o in mix.outputs if o.type == 'RGBA'), bg.inputs[0])

SKY = {
    'day': dict(band=WHITE, world=((.62, .80, 1), 1.0), lights=[
        ('key', (-2.4, 3.2, 3.0), 2.0, 1.2, 170, (1, .93, .80)), ('strip', (.6, 3.6, 3.4), 3.2, .3, 70, (1, .95, .86)),
        ('rim', (3.2, -1.9, 1.3), .5, 2.4, 22, (.50, .75, 1)), ('low', (-2.2, -3, 1.6), 2.2, .4, 26, (1, .80, .5)), ('sky', (-2.4, 3.0, 7.5), 4.6, 3.4, 230, (1, .90, .72))]),
    'dusk': dict(band=DUSK, world=((.62, .36, .74), .8), lights=[
        ('key', (-2.6, 2.6, 2.2), 1.8, .9, 170, (1, .80, .50)), ('strip', (.6, 3.6, 3.4), 3.2, .25, 60, (1, .86, .70)),
        ('rim', (3.2, -1.7, 1.1), .6, 2.6, 50, (.80, .45, 1)), ('low', (-2.4, -2.8, 1.2), 2.4, .5, 34, (1, .42, .36)),
        ('sky', (-2.4, 3.0, 7.5), 4.6, 3.4, 220, (1, .88, .66))]),
}
sc.render.film_transparent = True
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
for mode in ('day', 'dusk') if when == 'both' else (when,):
    k = SKY[mode]
    for a in k['lights']:
        area(*a)
    rgba[1].default_value = (.34, .19, .065, 1) if mode == 'day' else (.22, .10, .06, 1)
    rgba[0].default_value, bg.inputs[1].default_value = (*k['world'][0], 1), k['world'][1]
    for e in edges:
        paint(e, GOLD)
    for name in ('base', 'gold', 'red', 'full', 'bead_on', 'bead_off', 'dome'):
        solo = name in ('bead_on', 'bead_off', 'dome')
        for o in [band, *edges]:
            o.hide_render = solo
        for o in beads:
            o.hide_render = name != 'full'
        bead.hide_render = not name.startswith('bead')
        dome.hide_render = name != 'dome'
        paint(bead, GOLD if name == 'bead_on' else k['band'])
        paint(band, {'gold': GOLD, 'full': GOLD, 'red': RED}.get(name, k['band']))
        cam.ortho_scale = {'bead_on': .1, 'bead_off': .1, 'dome': 1.04}.get(name, 2.4)
        n = {'bead_on': 112, 'bead_off': 112, 'dome': 360}.get(name, height)
        sc.render.resolution_x = sc.render.resolution_y = n
        sc.render.filepath = f'{out}/{name}_{mode}.png'
        bpy.ops.render.render(write_still=True)
    for o in [o for o in sc.collection.objects if o.type == 'LIGHT']:
        bpy.data.objects.remove(o)
    print('done', mode, flush=True)
