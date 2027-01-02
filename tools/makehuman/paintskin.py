"""The skin of his head as pictures: colour, height (as a normal map) and sheen. Places are in MakeHuman's decimetres from between the eyes: x to his left, y up, z forward."""
import numpy as np
from PIL import Image, ImageDraw
from mesh import sm, paint, unit

SRC = ('old_lightskinned_male_diffuse2', 'middleage_lightskinned_male_diffuse2')
TONE = np.array([.655, .458, .335])      # his cheek, in sRGB


def blur(a, s):
    """Gaussian blur of a picture by way of its waves; s in points."""
    H, W = a.shape[:2]; p = int(3 * s) + 2; b = np.pad(a, ((p, p), (p, p)) + ((0, 0),) * (a.ndim - 2), 'edge'); fy, fx = np.fft.fftfreq(b.shape[0])[:, None], np.fft.rfftfreq(b.shape[1])[None]; G = np.exp(-2 * (np.pi * s) ** 2 * (fx * fx + fy * fy)); G = G[..., None] if a.ndim == 3 else G
    return np.fft.irfft2(np.fft.rfft2(b, axes=(0, 1)) * G, b.shape[:2], axes=(0, 1))[p:p + H, p:p + W].astype(np.float32)


def fog(rng, n, s): a = blur(rng.standard_normal((n, n)).astype(np.float32), s); return a / a.std()


def cells(rng, n, size, ratio=1.):
    """Distances to the nearest and second nearest of scattered points: the net of lines on skin."""
    cx, cy = int(n / size), int(n / size / ratio); J = rng.random((cy, cx, 2)); y, x = np.mgrid[0:n, 0:n].astype(np.float32); u, v = x / n * cx, y / n * cy; iu, iv = u.astype(int), v.astype(int); a = np.full((n, n), 9., np.float32); b = a.copy()
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1): q = J[(iv + dy) % cy, (iu + dx) % cx]; d = np.hypot(iu + dx + q[..., 0] - u, iv + dy + q[..., 1] - v); b = np.minimum(b, np.maximum(a, d)); a = np.minimum(a, d)
    return a, b


def brow_line(m, mid):
    """Middle line of the brows, from MakeHuman's own brows on this face: x, y for each side."""
    P = m.small('eyebrows/eyebrow002/eyebrow002')[0] - mid; r = {}
    for s in (1, -1):
        q = P[P[:, 0] * s > 0]; x = np.abs(q[:, 0]); e = np.linspace(x.min(), x.max(), 9); c = (e[1:] + e[:-1]) / 2; r[s] = c, np.interp(c, *zip(*[(c[i], q[(x >= e[i]) & (x <= e[i + 1] + 1e-6), 1].mean()) for i in range(8) if ((x >= e[i]) & (x <= e[i + 1] + 1e-6)).any()]))
    return r


class Hairs:
    """Where hair grows on the face, how dense (0 to 1) and which way, for any place on the skin."""
    def __init__(s, m, mid):
        j = lambda n: m.joint(n) - mid; s.brow = brow_line(m, mid); lips, _ = m.faces('body'); s.my = (j('oris05____head')[1] + j('oris01____head')[1]) / 2; print('mouth at', round(s.my, 3), 'brows', {k: (v[0].round(2).tolist(), v[1].round(2).tolist()) for k, v in s.brow.items()})

    def brows(s, M):
        x, y = M[..., 0], M[..., 1]; o = np.zeros(x.shape)
        for side, (bx, by) in s.brow.items():
            a = x * side; a0, a1 = bx[0] - .075, bx[-1] + .045; t = (a - a0) / (a1 - a0); mid = np.interp(a, bx, by) + .018 * (1 - t) ** 2; up, dn = np.interp(t, [0, .25, .7, 1], [.030, .042, .032, .010]), np.interp(t, [0, .25, .7, 1], [.026, .028, .022, .010]); d = np.where(y > mid, (y - mid) / up, (mid - y) / dn); w = sm(1.25, .5, d) * sm(-.04, .30, t) * sm(1, .80, t) * (M[..., 2] > -.4); o = np.maximum(o, np.where(a > 0, w, 0))
        return o

    def beard(s, M):
        x, y, z = np.abs(M[..., 0]), M[..., 1] - s.my, M[..., 2]; arc = x + np.maximum(0, -z - .28) * .9      # x, going on round the side of the head
        top = np.interp(arc, [0, .24, .33, .42, .54, .66, .78, .95, 1.3], [-.17, -.11, .03, .05, .12, .25, .50, .95, 1.1])
        b = sm(.045, -.075, y - top) * sm(-.66 + .30 * sm(-.30, -.60, z), -.53 + .33 * sm(-.30, -.60, z), y) * np.where(y < -.40, sm(-.75, -.45, z + .55 * 0), 1); free = sm(.33, .17, x); b *= 1 - free * (1 - sm(-.10, -.23, y) * (1 - .30 * np.exp(-((x - .13) / .05) ** 2 - ((y + .20) / .05) ** 2))); b = np.maximum(b, .42 * sm(.07, .02, x) * sm(-.10, -.14, y) * (y > -.5)); b *= 1 - .35 * sm(.25, .9, y)
        return b * sm(1.35, 1.1, arc) * np.where(M[..., 1] > -.78, sm(.80, .74, x), 1)

    def tash(s, M):
        x, y, z = np.abs(M[..., 0]), M[..., 1] - s.my, M[..., 2]; line = .062 - .10 * sm(.16, .36, x); return sm(-.012, .03, y - line) * sm(.17 - .03 * sm(.05, .3, x), .09, y - line) * sm(.43, .34, x) * (z > -.45) * (1 - .45 * np.exp(-(x / .018) ** 2))

    def way(s, M, kind):
        x, y = M[..., 0], M[..., 1] - s.my; g = np.sign(x); a = np.abs(x); o = np.zeros_like(M)
        if kind == 'brows': t = np.clip((a - .12) / .42, 0, 1); o[..., 0] = g * (.25 + 1.2 * np.minimum(1, t * 2.2)); o[..., 1] = np.interp(t, [0, .2, .55, 1], [1.1, .55, .12, -.45])
        elif kind == 'tash': o[..., 0] = g * np.minimum(1.1, .25 + 3 * a); o[..., 1] = -1
        else: o[..., 0] = -g * .12 * np.minimum(1, a * 4); o[..., 1] = -1; o[..., 2] = .25 - .95 * sm(-.48, -.60, y)
        return o


def skin(rng, data, n, UV, Us, T, M, Nn, ao, hairs, scale, debug=None):
    """UV: place on the new picture, Us: on MakeHuman's, M: in space; one each per corner of T."""
    us, P, Nm, oc = paint((n, n), UV, T, Us, M, Nn, ao[:, None]); on = ~np.isnan(P[..., 0]); hole = ~on; P0 = np.nan_to_num(P, nan=9.); y0, x0 = np.mgrid[0:n, 0:n]
    C = 0
    for f, w in zip(SRC, (.55, .45)):
        im = Image.open(f'{data}/skins/textures/{f}.png').convert('RGB'); S = im.size[0] * 2; a = np.asarray(im.resize((S, S), Image.LANCZOS), np.float32) / 255; u = np.nan_to_num(us); px, py = np.clip(u[..., 0] * S - .5, 0, S - 2), np.clip((1 - u[..., 1]) * S - .5, 0, S - 2); ix, iy = px.astype(int), py.astype(int); fx, fy = (px - ix)[..., None], (py - iy)[..., None]; C = C + w * ((a[iy, ix] * (1 - fx) + a[iy, ix + 1] * fx) * (1 - fy) + (a[iy + 1, ix] * (1 - fx) + a[iy + 1, ix + 1] * fx) * fy)
    x, y, z = P0[..., 0], P0[..., 1], P0[..., 2]; a = np.abs(x); cheek = on & (a > .3) & (a < .5) & (y < -.25) & (y > -.5); mean = np.median(C[cheek], 0); print('  cheek of the sheet', mean.round(3))
    red = sm(.06, .16, (C[..., 0] - C[..., 1]) - (mean[0] - mean[1])) * sm(.26, .18, np.abs(y - hairs.my)) * sm(.46, .38, a)      # lips
    flat = C.mean(-1, keepdims=True); C = mean + blur(C - mean, 14) * .8 + (C - mean - blur(C - mean, 14)) * .55; C = C * (TONE / mean); throat = np.clip(sm(-1.05, -1.35, P0[..., 1]) + sm(-.45, -.8, P0[..., 2]) * (P0[..., 1] < -.95), 0, 1)[..., None] * on[..., None]; C = C * (1 - throat * .85) + TONE * [.97, .95, .95] * throat * .85
    # what the sun, age and blood have done
    warm = .5 * np.exp(-((a - .40) / .14) ** 2 - ((y + .40) / .16) ** 2) + .8 * np.exp(-(x / .13) ** 2 - ((y + .47) / .13) ** 2); C = C * (1 + warm[..., None] * [.05, -.035, -.045])
    C = C * (1 - .085 * sm(.16, .5, y)[..., None] * [.8, 1, 1.1]); under = np.exp(-((a - .30) / .15) ** 2 - ((y + .17 + .05 * ((a - .3) / .15) ** 2) / .055) ** 2) + .7 * np.exp(-((a - .165) / .05) ** 2 - ((y + .03) / .09) ** 2); C = C * (1 - under[..., None] * [.15, .165, .12])
    lid = np.exp(-((a - .30) / .16) ** 2 - ((y - .085) / .04) ** 2); C = C * (1 - lid[..., None] * [.10, .13, .12]); mott = .55 * fog(rng, n, 26) + .45 * fog(rng, n, 9); mot2 = fog(rng, n, 60); C = C * (1 + .009 * mott[..., None] * [.5, 1.1, 1.3] + .016 * mot2[..., None])
    spots = np.zeros((n, n), np.float32); yy, xx = np.nonzero(on & (y > -.75) & (hairs.beard(P0) < .2))
    for k in rng.integers(0, len(yy), 190): r = rng.uniform(1.2, 3.2) * (2.1 if rng.random() < .05 else 1); cy, cx = yy[k], xx[k]; R = int(3 * r) + 1; sl = np.s_[max(0, cy - R):cy + R + 1, max(0, cx - R):cx + R + 1]; spots[sl] = np.maximum(spots[sl], rng.uniform(.25, 1) * np.exp(-((y0[sl] - cy) ** 2 + (x0[sl] - cx) ** 2) / r / r))
    C = C * (1 - spots[..., None] * [.13, .19, .22])
    for mx, my, r, d in ((.47, -.33, 5.5, .55), (-.17, -.60, 3.5, .5)):      # two moles, one on the left cheek
        q = np.hypot(x - mx, y - my) + (z < -.5) * 9; cy, cx = np.unravel_index(np.argmin(q), q.shape); C = C * (1 - d * np.exp(-(((y0 - cy) ** 2 + (x0 - cx) ** 2) / r / r) ** 1.5)[..., None] * [.8, 1, 1.05])
    lipc = np.array([.60, .385, .33]) * (1 + .035 * fog(rng, n, 3)[..., None]); edge = sm(0, .08, np.abs(y - hairs.my)); C = C * (1 - red[..., None] * .85) + lipc * (.72 + .28 * edge[..., None]) * (flat / flat[cheek].mean()) ** .5 * red[..., None] * .85
    # ---- height, in metres ----
    f1, f2 = cells(rng, n, 5.2, 1.85); g1, g2 = cells(rng, n, 9, 2.1); net = np.exp(-(f2 - f1) * 7) * .55 + np.exp(-(g2 - g1) * 9) * .45; pore = np.exp(-(f1 / .30) ** 2); nose = np.exp(-(a / .17) ** 2 - ((y + .38) / .22) ** 2) + .6 * np.exp(-((a - .26) / .14) ** 2 - ((y + .36) / .2) ** 2); nose = np.clip(nose, 0, 1); amp = 1 - .6 * red; h = -(net * 1.8e-5 + pore * (1.6e-5 + 3.8e-5 * nose)) * amp; h *= 2.4; fine = h * 900; h += 1.2e-5 * fog(rng, n, 1.6) + 1.6e-5 * fog(rng, n, 7)
    line = np.zeros((n, n), np.float32); wob = .010 * fog(rng, n, 70); xw, yw = x + wob, y + .8 * .012 * fog(rng, n, 80)

    def fold(d, w, s): nonlocal line; line = np.maximum(line, s * np.exp(-(d / w) ** 2))
    fr = (z > -.45)
    for k, (fy, s) in enumerate(((.325, .55), (.395, .9), (.475, .8), (.555, .5))): fold(yw - (fy + .035 * np.cos(x * 7 + k) - .10 * a * a), .0085, s * sm(.50 - .05 * k, .25, np.abs(x + .04 * (-1) ** k)) * fr)
    for sx, s in ((-.050, .9), (.040, .65)): fold(xw - sx - .10 * (y - .17) * np.sign(sx), .011, .6 * s * sm(.08, .13, y) * sm(.30, .22, y) * fr)
    for side in (1, -1):
        b = x * side
        for k, (sl, s) in enumerate(((.38, .7), (.08, 1.), (-.26, .9), (-.62, .6))): t = b - .475 - .008 * k; fold((yw + .02 - sl * t * (1 + .2 * side * (k - 1))) / np.sqrt(1 + sl * sl), .0065, s * sm(.0, .03, t) * sm(.20 + .02 * side * (k % 2), .07, t))
        for k, s in enumerate((.9, .6, .35)): fold(yw + .125 + .045 * k - (.40 + .1 * k) * (b - .30) ** 2 * 1.6, .010, .7 * s * sm(.13, .2, b) * sm(.47, .36, b))
    line += .30 * red * np.clip(np.cos((x + .01 * fog(rng, n, 12)) * 330) * .5 + .5 - .25, 0, 1) * 1; h -= line * 9e-5; C = C * (1 - .075 * np.clip(line, 0, 1)[..., None] * [.8, 1, 1.05]); C = C * (1 + np.clip(fine, -.09, .0)[..., None] * [.8, 1, 1.1])
    # ---- hair that lies in the skin: shade first, then single strokes ----
    B, t, W = hairs.beard(P0), hairs.tash(P0), hairs.brows(P0); B, t, W = [np.where(on, q, 0) for q in (B, t, W)]; B = B * np.where(y < -.95, sm(.52, .97, blur(on.astype(np.float32), 42 * n / 2048)), 1);      # it thins out before the seam with the throat
    mask = np.maximum(np.maximum(B * .80, t * .75), W * .5); patch = np.clip(1 + .22 * fog(rng, n, 18), .5, 1.4); shade = np.clip(mask * patch, 0, 1)[..., None] * .62; C = C * (1 - shade) + shade * np.array([.20, .165, .145])
    dX = np.gradient(blur(np.nan_to_num(P, nan=0), 1.5), axis=1); dY = np.gradient(blur(np.nan_to_num(P, nan=0), 1.5), axis=0); px, py = np.linalg.norm(dX, axis=-1), np.linalg.norm(dY, axis=-1); print('  a point on the cheek, mm', (np.median(px[cheek]) * scale * 1e3).round(3), (np.median(py[cheek]) * scale * 1e3).round(3)); big = Image.new('LA', (2 * n, 2 * n), (20, 0)); dr = ImageDraw.Draw(big)
    for kind, w, count, L in (('beard', B, 30000, (.030, .055)), ('tash', t, 6000, (.035, .06)), ('brows', W, 5200, (.05, .08))):
        yy, xx = np.nonzero(w > .05); k = rng.integers(0, len(yy), count * 2); k = k[rng.random(len(k)) < w[yy[k], xx[k]] ** 1.3 * .9][:count]; yy, xx = yy[k], xx[k]; G = hairs.way(P0[yy, xx], kind); G = unit(G + rng.normal(0, .22, G.shape)); u = (G * dX[yy, xx]).sum(-1) / np.maximum(px[yy, xx] ** 2, 1e-9); v = (G * dY[yy, xx]).sum(-1) / np.maximum(py[yy, xx] ** 2, 1e-9); l = rng.uniform(*L, len(yy)); grey = rng.random(len(yy)) < greys(P0[yy, xx], hairs) * (0 if kind == 'brows' else 1)
        for i in range(len(yy)):
            e = np.array([u[i], v[i]]) * l[i]; r = np.hypot(*e)
            if 2 < r < 90: s = np.array([xx[i], yy[i]]) * 2; dr.line([tuple(s), tuple(s + e * 1.1), tuple(s + e * 2 + rng.normal(0, 1.5, 2))], fill=(165 if grey[i] else int(rng.uniform(16, 50)), int(rng.uniform(70, 190))), width=int(rng.choice([1, 2, 2])))
    s = np.asarray(big.resize((n, n), Image.LANCZOS), np.float32) / 255; al = s[..., 1:]; C = C * (1 - al) + al * s[..., :1] * [1.0, .88, .78]
    oc = np.maximum(np.nan_to_num(oc, nan=1.)[..., 0], .55 * sm(.74, .80, a))[..., None]; C = C * np.power(np.clip(oc * 1.12, 0, 1), [.38, .55, .62]); deep = sm(-.55, -.9, z) * .0
    C = np.where(on[..., None], C, TONE * .8).astype(np.float32)
    # the lining of the mouth has a strip of its own at the right edge: light at the lips, dark within
    strip = np.s_[:, int(n * .965):]; g = np.linspace(0, 1, n)[:, None, None]; C[strip] = np.array([.50, .22, .19]) * (1 - sm(.12, .9, g)) + np.array([.14, .045, .04]); h = np.where(on, h, 0); h[strip] = 0
    gx, gy = np.gradient(h, axis=1), np.gradient(h, axis=0); px, py = np.maximum(px * scale, 4e-5), np.maximum(py * scale, 4e-5); N = unit(np.stack([-gx / px, gy / py, np.ones_like(h)], -1)); N[~on] = [0, 0, 1]
    shiny = np.clip(.9 * np.exp(-(a / .12) ** 2 - ((y + .35) / .3) ** 2) + .7 * np.exp(-(a / .35) ** 2 - ((y - .42) / .16) ** 2), 0, 1); R = .56 - .13 * shiny + .05 * net + .05 * fog(rng, n, 30) * .4; R = R * (1 - red) + .42 * red; R = R * (1 - mask) + .78 * mask; R[strip] = .92
    return np.clip(C, 0, 1), N, np.clip(R, .2, 1), P0, on


def greys(M, hairs):
    """Share of grey among the hairs: most beside the chin and before the ears."""
    x, y = np.abs(M[..., 0]), M[..., 1] - hairs.my; return np.clip(.15 + .62 * np.exp(-((x - .20) / .11) ** 2 - ((y + .42) / .20) ** 2) + .30 * sm(.35, .8, y) + .12 * sm(.35, .6, x), 0, .8)
