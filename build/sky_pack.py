# Turns the renders from sky.py and ring.py into the pictures the app uses. python build/sky_pack.py <sky folder> <ring folder>
import sys, os
import numpy as np
from PIL import Image, ImageFilter

sky, ring = sys.argv[1:3]
out = 'assets/img'
os.makedirs(out, exist_ok=True)
for f in os.listdir(out):
    os.remove(f'{out}/{f}')


def lift(im, gain, colour=1.0, tint=(1, 1, 1)):
    """Brighter, with the highlights rolled off so they never clip to white."""
    a = np.asarray(im.convert('RGBA')).astype(float) / 255
    v = a[..., :3] * gain * np.array(tint)
    v = np.where(v < .72, v, .72 + .28 * (1 - np.exp(-(v - .72) / .28)))
    grey = v.mean(-1, keepdims=True)
    a[..., :3] = np.clip(grey + (v - grey) * colour, 0, 1)
    return Image.fromarray((a * 255).round().astype('uint8'))


def band(im, inner, outer, soft=.012):
    """Keeps a ring between two radii. Pictures of the ring are 2.4 units wide."""
    a = np.asarray(im).astype(float).copy()
    n = a.shape[0]
    y, x = np.mgrid[:n, :n]
    r = np.hypot(x - (n - 1) / 2, y - (n - 1) / 2) / n * 2.4
    a[..., 3] *= np.clip((r - inner) / soft, 0, 1) * np.clip((outer - r) / soft, 0, 1)
    return Image.fromarray(a.astype('uint8'))


def put(im, name, w, q=84):
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(f'{out}/{name}.webp', quality=q, alpha_quality=80, method=6)


for mode, g, c in (('day', 1.16, 1.0), ('dusk', 1.04, 1.12)):
    for n, w in (('heap', 800), ('long', 800), ('puff', 480), ('bank', 1100)):
        im = Image.open(f'{sky}/{n}_{mode}.png').convert('RGBA')
        # The renderer leaves speckled edges; a small blur on the outline only turns them back into vapour.
        im.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(im.width / 420)))
        put(lift(im, g, c), f'{n}_{mode}', w, 80)
    # In daylight gold leans yellow, not orange.
    g, c, t = (1.28, .94, (1, 1.17, 1.12)) if mode == 'day' else (1.3, 1.1, (1, 1.07, 1))
    get = lambda n: Image.open(f'{ring}/{n}_{mode}.png')
    # The part of the ring still to fill is frosted glass: the sky shows through it.
    base = lift(get('base'), 1.1, 1, (.90, .97, 1.05) if mode == 'day' else (1, 1, 1))
    a = np.asarray(base).copy()
    n = a.shape[0]
    y, x = np.mgrid[:n, :n]
    glass = np.hypot(x - n / 2, y - n / 2) / n * 2.4 > .85
    a[..., 3] = np.where(glass, a[..., 3] * (.78 if mode == 'day' else .62), a[..., 3])
    put(Image.fromarray(a), f'base_{mode}', 900)
    put(band(lift(get('gold'), g, c, t), .9, 1.1), f'gold_{mode}', 900)
    put(band(lift(get('red'), 1.3), .9, 1.1), f'red_{mode}', 900)
    put(lift(get('full'), g, c, t), f'full_{mode}', 560)
    put(lift(get('bead_on'), g * 1.08, c, t), f'bead_on_{mode}', 56, 90)
    put(lift(get('bead_off'), 1.08), f'bead_off_{mode}', 56, 90)
    put(lift(get('dome'), g, c, t), f'dome_{mode}', 220, 88)
print(sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) // 1024, 'KB in', len(os.listdir(out)), 'pictures')
