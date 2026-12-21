# Worst-case text contrast on the frosted panels: each see-through layer is laid over the sky and the brightest
# and darkest cloud colours behind it. python tests/contrast.py   (needs Pillow and numpy)
import re
import numpy as np
from PIL import Image, ImageFilter
css = open('assets/app.css', encoding='utf-8').read()
day = css[css.index(':root {'):css.index(':root[data-sky="dusk"]')]
dusk = css[css.index(':root[data-sky="dusk"]'):css.index('*, *::before')]
def tok(block, n):
    m = re.search(r'--%s: (.*?);\n' % n, block) or re.search(r'--%s: (.*?);\n' % n, day)
    return m.group(1)
def cols(v):
    out = [tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (1.,) for h in re.findall(r'#([0-9A-Fa-f]{6})', v)]
    return out + [tuple(float(x) for x in m.split(',')) for m in re.findall(r'rgba\(([^)]*)\)', v)]
lum = lambda c: sum(k * (x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for k, x in zip((.2126, .7152, .0722), [v / 255 for v in c[:3]]))
ratio = lambda a, b: (max(lum(a), lum(b)) + .05) / (min(lum(a), lum(b)) + .05)
over = lambda top, under: tuple(t * top[3] + u * (1 - top[3]) for t, u in zip(top[:3], under))
bad = 0
for name, block in (('day', day), ('dusk', dusk)):
    sky = [c[:3] for c in cols(tok(block, 'sky'))]
    behind = list(sky)
    for pic in ('heap', 'long', 'puff', 'bank'):
        im = Image.open(f'assets/img/{pic}_{name}.webp').convert('RGBA').filter(ImageFilter.GaussianBlur(16))
        a = np.asarray(im).reshape(-1, 4); a = a[a[:, 3] > 200][:, :3]
        if len(a):
            l = a @ np.array([.2126, .7152, .0722]); behind += [tuple(a[l.argsort()[int(len(l) * q)]]) for q in (.02, .98)]
    for panel in ('panel', 'dock', 'ask'):
        worst = {}
        for ink in (('text', 'quiet', 'press', 'green', 'red') if panel == 'panel' else ('text', 'press', 'quiet') if panel == 'dock' else ('text', 'ask-text', 'press')):
            c = cols(tok(block, ink))[0]
            worst[ink] = round(float(min(ratio(c, over(p, b)) for p in cols(tok(block, panel)) for b in behind)), 2)
        bad += sum(v < 4.5 for v in worst.values())
        print(name, panel, worst)
    print(name, 'on sky', {i: round(float(min(ratio(cols(tok(block, i))[0], b) for b in sky[:4])), 2) for i in ('text', 'on-sky', 'press-sky')})
print('below 4.5:', bad)
