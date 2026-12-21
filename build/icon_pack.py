# Puts N.K.'s cowrie and goldweight on the sky. python build/icon_pack.py <icons folder> <sky folder> <brass|glass> <day|dusk> <out.png>
# Needs cowrieweight.png and cowrieglass.png from icons.py, and the heap cloud from sky.py.
import sys
import numpy as np
from PIL import Image, ImageFilter

icons, sky, kind, mode, out = sys.argv[1:6]
N = 1024


def lift(im, g, tint=(1, 1, 1)):
    a = np.asarray(im.convert('RGBA')).astype(float) / 255
    v = a[..., :3] * g * np.array(tint)
    a[..., :3] = np.where(v < .72, v, .72 + .28 * (1 - np.exp(-(v - .72) / .28)))
    return Image.fromarray((a * 255).round().astype('uint8'))


colours = ['#2F8FF0', '#5FB2FA', '#BDE2FF'] if mode == 'day' else ['#2B2A72', '#8C3B80', '#FF9A5E']
g = Image.new('RGB', (1, 3))
for i, c in enumerate(colours):
    g.putpixel((0, i), tuple(int(c[k:k + 2], 16) for k in (1, 3, 5)))
bg = g.resize((N, N), Image.BICUBIC).convert('RGBA')
cloud = Image.open(f'{sky}/heap_{mode}.png').convert('RGBA')
cloud.putalpha(cloud.getchannel('A').filter(ImageFilter.GaussianBlur(2)))
cloud = lift(cloud, 1.16 if mode == 'day' else 1.04)
for w, x, y in ((900, -330, 560), (900, 480, 640)):
    k = cloud.resize((w, round(w * cloud.height / cloud.width)), Image.LANCZOS)
    bg.alpha_composite(k.crop((max(0, -x), 0, min(w, N - x), min(k.height, N - y))), (max(0, x), y))

fit = lambda n: Image.open(f'{icons}/{n}.png').convert('RGBA').resize((1080, 1080), Image.LANCZOS).crop((28, 28, 1052, 1052))
shape = fit('cowrieweight').getchannel('A')
shadow = Image.new('RGBA', (N, N), (16, 30, 84, 255))
shadow.putalpha(Image.eval(shape, lambda v: v * 46 // 100).filter(ImageFilter.GaussianBlur(26)))
low = Image.new('RGBA', (N, N))
low.paste(shadow, (8, 30))
bg.alpha_composite(low)
if kind == 'glass':
    # Frosted: what is behind the weight goes soft and milky.
    soft = bg.filter(ImageFilter.GaussianBlur(34))
    soft = Image.blend(soft, Image.new('RGBA', (N, N), (255, 255, 255, 255)), .42 if mode == 'day' else .30)
    bg.paste(soft, (0, 0), shape)
    rim = Image.new('RGBA', (N, N), (255, 255, 255, 255))
    inner = shape.filter(ImageFilter.GaussianBlur(5))
    rim.putalpha(Image.fromarray(np.clip((np.asarray(shape).astype(float) - np.asarray(inner)) * 1.9, 0, 235).astype('uint8')))
    bg.alpha_composite(rim)
    glass = fit('cowrieglass')
    bg.alpha_composite(lift(glass, 1.45, (1, 1.07, 1.05)))
else:
    bg.alpha_composite(lift(fit('cowrieweight'), 1.3, (1, 1.1, 1.05)))
bg.convert('RGB').save(out)
