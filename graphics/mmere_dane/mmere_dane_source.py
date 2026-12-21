# Mmere Dane as soft drops that melt into each other, traced to clean vector paths. Same method as the shell logo.
import json, pathlib
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, distance_transform_edt
from skimage import measure
OUT = pathlib.Path(__file__).parent
N = 900
V = np.linspace(-1, 1, N, dtype="float32"); X = np.broadcast_to(V, (N, N)); Y = np.broadcast_to(V[:, None], (N, N))
AX, AY = np.abs(X), np.abs(Y)
U, I = np.minimum, np.maximum
def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)
def cut(a, b): return I(a, -b)
def circle(x, y, r, px=X, py=Y): return np.hypot(px - x, py - y) - r
def oval(rx, ry): return (np.hypot(X / rx, Y / ry) - 1) * min(rx, ry)
def bar(hw, hh, r):
    qx, qy = AX - hw + r, AY - hh + r
    return np.hypot(I(qx, 0), I(qy, 0)) + U(I(qx, qy), 0) - r
def glass(w, top, tip, bow=0.0):
    """Half width goes from `tip` at the middle to `w` at the top. `bow` curves the sides in, like a drop about to fall."""
    t = np.clip(AY / top, 0, 1)
    half = tip + (w - tip) * (t * (1 - bow) + bow * t * t)
    return I((AX - half) * 0.82, AY - top)
def melt(f, s): return 0.5 - gaussian_filter(np.clip(0.5 - f * N / 2, 0, 1), s)

def stroke(ts, rx, ry, r0, r1):
    """A run of drops along an oval, from size r0 to size r1. Angles in degrees, 0 is right, 90 is down."""
    d = None
    for i, a in enumerate(np.radians(np.linspace(ts[0], ts[1], 46))):
        c = circle(rx * np.cos(a), ry * np.sin(a), r0 + (r1 - r0) * i / 45)
        d = c if d is None else U(d, c)
    return d
def tri(w, top, r, start=0.10):
    """Two triangles point to point, every corner truly round."""
    im = Image.new("L", (N, N)); d = ImageDraw.Draw(im); q = lambda x, y: ((x + 1) / 2 * (N - 1), (y + 1) / 2 * (N - 1))
    for s in (-1, 1): d.polygon([q(0, s * start), q(-(w - r), s * (top - r)), q(w - r, s * (top - r))], fill=255)
    return distance_transform_edt(np.array(im) < 128).astype("float32") * 2 / N - r
def smax(a, b, k): return -smin(-a, -b, k)
def eyes(f, y, r): return cut(f, circle(0, y, r, X, AY))
def faithful():
    f = smin(tri(0.56, 0.92, 0.10), stroke((-56, 56), 0.74, 0.80, 0.085, 0.085), 0.12)
    f = smin(f, stroke((124, 236), 0.74, 0.80, 0.085, 0.085), 0.12)
    f = smin(f, bar(0.44, 0.08, 0.08), 0.07)
    return eyes(melt(f, 9), 0.655, 0.13)
def bold():
    body = oval(0.82, 0.92)
    hole = cut(oval(0.62, 0.72), tri(0.60, 1.0, 0.05))
    f = smin(cut(body, hole), bar(0.42, 0.08, 0.08), 0.05)
    return eyes(melt(f, 13), 0.62, 0.13)
def drops():
    f = smin(tri(0.46, 0.92, 0.15, 0.17), bar(0.40, 0.085, 0.085), 0.10)
    # The left arm hangs from the top drop, the right arm rises from the lower one. Each ends in a heavier drop.
    f = smin(f, stroke((246, 146), 0.75, 0.74, 0.07, 0.125), 0.12)
    f = smin(f, stroke((66, -34), 0.75, 0.74, 0.07, 0.125), 0.12)
    return eyes(melt(f, 8), 0.64, 0.135)
F = {"A": faithful(), "B": bold(), "C": drops()}

def trace(f):
    out = []
    for c in measure.find_contours(np.pad(f, 2, constant_values=1.0), 0):
        c = c - 2
        if len(c) < 40: continue
        step = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]
        n = max(20, int(step[-1] / 13)); t = np.linspace(0, step[-1], n, endpoint=False)
        p = np.c_[np.interp(t, step, c[:, 1]), np.interp(t, step, c[:, 0])] / (N - 1) * 100
        d = f"M{p[0][0]:.2f} {p[0][1]:.2f}"
        for i in range(n):
            a, b, e, g = p[i - 1], p[i], p[(i + 1) % n], p[(i + 2) % n]
            q1, q2 = b + (e - a) / 6, e - (g - b) / 6
            d += f"C{q1[0]:.2f} {q1[1]:.2f} {q2[0]:.2f} {q2[1]:.2f} {e[0]:.2f} {e[1]:.2f}"
        out.append(d + "Z")
    return "".join(out)
(OUT / "mmere.json").write_text(json.dumps({k: trace(f) for k, f in F.items()}))

def mask(f, size): return Image.fromarray((np.clip(0.5 - f * 60, 0, 1) * 255).astype("uint8")).resize((size, size), Image.LANCZOS)
sheet = Image.new("RGB", (1260, 620), "#E9E9EB"); d = ImageDraw.Draw(sheet)
for i, f in enumerate(F.values()):
    x = 30 + i * 410
    d.rounded_rectangle((x, 30, x + 380, 410), 90, fill="#FFFFFF"); sheet.paste("#0B0B0C", (x + 60, 90), mask(f, 260))
    d.rounded_rectangle((x, 440, x + 150, 590), 36, fill="#0B0B0C"); sheet.paste("#FFFFFF", (x + 23, 463), mask(f, 104))
    for q, sz in enumerate((48, 24)): sheet.paste("#0B0B0C", (x + 190 + q * 80, 490), mask(f, sz))
sheet.save(OUT / "mmere.png")
