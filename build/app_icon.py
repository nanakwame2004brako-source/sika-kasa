# Makes the Android icon from N.K.'s pick, icon 1 (brass on blue sky). python build/app_icon.py <preview.png>
# Android shows the middle 72 of 108 units and cuts its own shape, so the sky runs past the edge on its own layer.
import os
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SEE, FULL = 1024, 1536
PAD = (FULL - SEE) // 2


def lift(im, g, tint=(1, 1, 1)):
    a = np.asarray(im.convert('RGBA')).astype(float) / 255
    v = a[..., :3] * g * np.array(tint)
    a[..., :3] = np.where(v < .72, v, .72 + .28 * (1 - np.exp(-(v - .72) / .28)))
    return Image.fromarray((a * 255).round().astype('uint8'))


strip = Image.new('RGB', (1, 3))
for i, c in enumerate([(0x2F, 0x8F, 0xF0), (0x5F, 0xB2, 0xFA), (0xBD, 0xE2, 0xFF)]):
    strip.putpixel((0, i), c)
row = np.asarray(strip.resize((1, SEE), Image.BICUBIC))
back = Image.fromarray(np.repeat(np.pad(row, ((PAD, PAD), (0, 0), (0, 0)), mode='edge'), FULL, axis=1)).convert('RGBA')
cloud = Image.open('build/icon_src/heap_day.png').convert('RGBA')
cloud.putalpha(cloud.getchannel('A').filter(ImageFilter.GaussianBlur(2)))
cloud = lift(cloud, 1.16)
for x, y in ((-330, 560), (480, 640)):
    k = cloud.resize((900, round(900 * cloud.height / cloud.width)), Image.LANCZOS)
    layer = Image.new('RGBA', (FULL, FULL))
    layer.paste(k, (x + PAD, y + PAD))
    back.alpha_composite(layer)

# A touch smaller than the picture N.K. chose, so a round launcher never clips the corners of the weight.
size = round(1080 * .94)
weight = Image.new('RGBA', (FULL, FULL))
weight.paste(Image.open('build/icon_src/cowrieweight.png').convert('RGBA').resize((size, size), Image.LANCZOS), ((FULL - size) // 2,) * 2)
shadow = Image.new('RGBA', (FULL, FULL), (16, 30, 84, 255))
shadow.putalpha(Image.eval(weight.getchannel('A'), lambda v: v * 46 // 100).filter(ImageFilter.GaussianBlur(26)))
front = Image.new('RGBA', (FULL, FULL))
front.paste(shadow, (8, 30))
front.alpha_composite(lift(weight, 1.3, (1, 1.1, 1.05)))

for d in ('res/mipmap-xxxhdpi', 'res/mipmap-anydpi-v26'):
    os.makedirs(d, exist_ok=True)
back.convert('RGB').resize((432, 432), Image.LANCZOS).save('res/mipmap-xxxhdpi/ic_back.webp', quality=92, method=6)
front.resize((432, 432), Image.LANCZOS).save('res/mipmap-xxxhdpi/ic_front.webp', quality=92, method=6)


def cut(im, n, radius):
    m = Image.new('L', (n * 4, n * 4))
    ImageDraw.Draw(m).rounded_rectangle((0, 0, n * 4 - 1, n * 4 - 1), radius * n * 4, fill=255)
    im = im.resize((n, n), Image.LANCZOS)
    im.putalpha(m.resize((n, n), Image.LANCZOS))
    return im


whole = Image.alpha_composite(back, front).crop((PAD, PAD, PAD + SEE, PAD + SEE))
cut(whole, 192, .23).save('res/mipmap-xxxhdpi/ic_launcher.png')  # Android 7, which has no layers
with open('res/mipmap-anydpi-v26/ic_launcher.xml', 'w', encoding='utf-8', newline='\n') as f:
    f.write('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
            '    <background android:drawable="@mipmap/ic_back" />\n    <foreground android:drawable="@mipmap/ic_front" />\n</adaptive-icon>\n')

# Preview from the packed files: circle, squircle, rounded square, then real sizes.
packed = Image.alpha_composite(Image.open('res/mipmap-xxxhdpi/ic_back.webp').convert('RGBA'), Image.open('res/mipmap-xxxhdpi/ic_front.webp').convert('RGBA')).crop((72, 72, 360, 360))
sheet = Image.new('RGBA', (1240, 360), '#EEF3F8')
ImageDraw.Draw(sheet).rectangle((940, 0, 1240, 360), fill='#141821')
for i, r in enumerate((.5, .36, .23)):
    sheet.alpha_composite(cut(packed.copy(), 260, r), (30 + i * 300, 50))
for n, x, y in ((120, 970, 60), (72, 1120, 84), (48, 970, 230), (36, 1060, 236)):
    sheet.alpha_composite(cut(packed.copy(), n, .5), (x, y))
sheet.convert('RGB').save(sys.argv[1])
