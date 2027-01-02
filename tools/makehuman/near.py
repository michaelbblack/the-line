"""The near figure: head with its morphs, eyes that turn, teeth, tongue, hair in tufts, ghutra, agal, thobe and hands."""
import os
import numpy as np
from PIL import Image
from mesh import *
import paintskin as ps

WHITE = np.array([.80, .79, .765])      # the ghutra, linear


def lin(c): c = np.asarray(c, float); return np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def to8(a): return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))


class Scene:
    """Meshes on the skeleton of the crowd, written as the crowd's figures are: lying on the back in the file (z up the body), stood up by the bones."""
    def __init__(s, c, half=1.02):
        s.c = c; s.o = Out(); s.half = half; s.off = np.array([0, 0, .95]); J = c['J'].copy(); g = c['g']; nodes = [dict(n) for n in g.j['nodes']]; par = {k: i for i, n in enumerate(nodes) for k in n.get('children', [])}
        for side, e in (('L', c['eyeL']), ('R', c['eyeR'])):      # the eyes turn about their own middle
            b = c['bone'](f'Bip01 {side}Eye'); i = c['sk']['joints'][b]; J[b][:3, 3] = c['place'](e[None])[0]; nodes[i]['translation'] = (np.linalg.inv(c['W'][par[i]]) @ np.r_[J[b][:3, 3], 1])[:3].tolist()
        L = np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [0, 0, 0, 1]], float); Q = np.diag([half] * 3 + [1.]); Q[:3, 3] = s.off; M = np.linalg.inv(J) @ L @ Q; s.o.j['skins'] = [{'inverseBindMatrices': s.o.attr(M.transpose(0, 2, 1).reshape(-1, 16), np.float32, kind='MAT4'), 'joints': c['sk']['joints']}]
        s.hole = next(i for i, n in enumerate(nodes) if 'mesh' in n); s.nodes = nodes; s.tris = 0; s.first = True

    lie = staticmethod(lambda P: np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1))

    def prim(s, P, N, T, W, mat, uv=None, uv1=None, col=None, morphs=None, least=1.2e-4, fine=False):
        o = s.o; a = {'POSITION': o.attr((s.lie(P) - s.off) / s.half, np.int16, True, bounds=True), 'NORMAL': o.attr(s.lie(N), np.int16 if fine else np.int8, True)}
        for k, u in (('TEXCOORD_0', uv), ('TEXCOORD_1', uv1)):
            if u is not None: a[k] = o.attr(u, np.uint16, True) if u.min() >= 0 and u.max() <= 1 else o.attr(u, np.float32)
        if col is not None: a['COLOR_0'] = o.attr(np.clip(col, 0, 1), np.uint8, True) if col.shape[1] == 4 else o.attr(np.c_[np.clip(col, 0, 1), np.ones(len(col))], np.uint8, True)
        k = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, k, 1); w = w / w.sum(1, keepdims=True); w8 = np.round(w * 255).astype(int); w8[:, 0] += 255 - w8.sum(1); a['JOINTS_0'] = o.attr(np.where(w8 > 0, k, 0), np.uint8); a['WEIGHTS_0'] = o.attr(w8 / 255, np.uint8, True); p = {'attributes': a, 'indices': o.attr(T.ravel(), np.uint16 if len(P) < 65535 else np.uint32, kind='SCALAR'), 'material': mat}; s.tris += len(T)
        if morphs: p['targets'] = [{'POSITION': o.attr(s.lie(d) / s.half, np.int16, True, sparse=np.linalg.norm(d, axis=1) > least, bounds=True), 'NORMAL': o.attr(s.lie(n), np.int8, True, sparse=np.linalg.norm(n, axis=1) > .035)} for d, n in morphs]
        return p

    def material(s, name, **k): s.o.j['materials'].append({'name': name, **k}); return len(s.o.j['materials']) - 1

    def mesh(s, name, prims, targets=None):
        me = {'name': name, 'primitives': prims}
        if targets: me['extras'] = {'targetNames': targets}; me['weights'] = [0] * len(targets)
        s.o.j['meshes'].append(me); n = {'name': name, 'mesh': len(s.o.j['meshes']) - 1, 'skin': 0}
        if s.first: s.nodes[s.hole] = n; s.first = False
        else: s.nodes.append(n); s.nodes[0]['children'] = s.nodes[0]['children'] + [len(s.nodes) - 1]

    def save(s, path): s.o.j['nodes'] = s.nodes; s.o.j['scenes'] = [{'nodes': [0]}]; s.o.j['scene'] = 0; n = s.o.save(path); print(os.path.basename(path), n // 1024, 'kB', s.tris, 'triangles'); return n


def cut(Q, U): T = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]); return T, np.concatenate([U[:, [0, 1, 2]], U[:, [0, 2, 3]]])


def layout(c):
    """From MakeHuman's picture, where the face lies on its side, to one of his own, upright and with most room for the middle of the face."""
    U = c['low']['U'][c['low']['in'] == 0]; c0, c1 = U[..., 1].min(), U[..., 1].max(); d0, d1 = U[..., 0].min(), U[..., 0].max(); mid = .5 * (c0 + c1)

    def f(U, inn, P):
        t = np.clip((U[..., 1] - mid) / (c1 - mid), -1, 1); x = .5 + .5 * t * (1.3 - .3 * t * t); y = (U[..., 0] - d0) / (d1 - d0); o = np.stack([.005 + x * .95, .005 + np.clip(y, 0, 1) * .99], -1); w = np.broadcast_to(inn.reshape(-1, *[1] * (o.ndim - 2)), o.shape[:-1])
        z = np.clip((-.18 - P[..., 2]) / .85, .02, .98); o = np.where((w == 1)[..., None], np.stack([np.full(z.shape, .985), z], -1), o)      # the throat below the seam of MakeHuman's sheet: unrolled into the free corner at the foot
        th = np.arctan2(P[..., 0], P[..., 2] + .95); th0 = th[:, :1]; th = th0 + (th - th0 + np.pi) % (2 * np.pi) - np.pi; return np.where((w == 2)[..., None], np.stack([.012 + .2 * np.clip(th / (2 * np.pi) + .5, 0, 1), .865 + .125 * np.clip((-.5 - P[..., 1]) / 1.6, 0, 1)], -1), o)
    return f


def cloth_shape(P):
    """The ghutra of the library hangs close before the face: here it is laid back beside the cheeks, so that he can be seen from the side."""
    P = P.copy(); x, y, z = P.T; side = sm(.045, .075, np.abs(x)); k = side * sm(1.735, 1.66, y) * sm(1.30, 1.46, y); front = .045 - .03 * sm(1.66, 1.5, y); P[:, 2] = np.where(z > front, z + k * ((front + (z - front) * .30) - z), z); P[:, 0] += np.sign(x) * .012 * k * sm(.0, .06, z); return P


def folds(P):
    """Hanging folds, for both layers of the cloth alike."""
    x, y, z = P.T; c = np.array([0, -.01]); dx, dz = x - c[0], z - c[1]; r = np.hypot(dx, dz) + 1e-6; th = np.arctan2(dx, dz); dn = sm(1.74, 1.50, y); s = np.sin(th * 11 + 2.2 * np.sin(y * 9 + th * 2)) * .6 + np.sin(th * 23 + 3 * np.sin(y * 6 - th * 3) + 1) * .4; a = (.0005 + .0062 * dn) * sm(1.02, 1.15, y); q = P.copy(); q[:, 0] += dx / r * s * a; q[:, 2] += dz / r * s * a
    brow = sm(1.725, 1.738, y) * sm(1.775, 1.755, y) * (z > .05); q[:, 2] += brow * (.0055 * np.exp(-(x / .007) ** 2) - .0022 * np.exp(-((np.abs(x) - .016) / .008) ** 2)); q[:, 1] += brow * .004 * np.exp(-(x / .012) ** 2)
    top = sm(1.765, 1.785, y); pl = np.abs(np.sin(th * 9 + 1.4 * np.sin(th * 3 + y * 40))) ** .6 - .6 + .5 * np.sin(x * 130 + z * 60 + 2 * np.sin(z * 50)); q += unit(np.c_[dx, 0 * dx + .04, dz]) * (top * pl * .0028)[:, None]
    for f, A, w in ((34, .0016, (1, .35, .6)), (61, .0009, (.5, -.6, 1))):      # creases that run any way, as in cloth that has been worn since the morning
        t = f * (x * w[0] + y * w[1] + z * w[2]) + 1.9 * np.sin(f * .55 * (y - .6 * x) + 1) + 1.3 * np.sin(f * .4 * (z + .5 * y)); q += unit(np.c_[dx, 0 * dx, dz]) * ((1 - 2 * np.abs(np.sin(t)) ** .7) * A * sm(1.1, 1.3, y) * (1 - .8 * brow))[:, None]
    return q


def clear(P, T, Pb, Nb):
    """The cloth lies on the shoulders, never in them: a layer that is too near to the thobe is lifted, the outer one a little more."""
    N = normals(P, T); k = Pb[:, 1] > 1.0; B, n = Pb[k], Nb[k]; up = np.zeros(len(P)); dirs = np.zeros_like(P)
    for i in range(0, len(P), 512):
        d = ((P[i:i + 512, None] - B[None]) ** 2).sum(-1); j = np.argsort(d, 1)[:, :6]; w = 1 / (np.take_along_axis(d, j, 1) + 1e-5); w /= w.sum(1, keepdims=True); m = unit((n[j] * w[..., None]).sum(1)); h = (((P[i:i + 512, None] - B[j]) * n[j]).sum(-1) * w).sum(1); near = sm(.065, .03, np.sqrt(d.min(1))) * sm(1.56, 1.50, P[i:i + 512, 1]); want = np.where((N[i:i + 512] * m).sum(1) > 0, .0105, .0055); up[i:i + 512] = near * np.clip(want - h, 0, .035); dirs[i:i + 512] = m
    for _ in range(3): s, c = up.copy(), np.ones(len(P)); [(np.add.at(s, T[:, a], up[T[:, b]]), np.add.at(c, T[:, a], 1)) for a, b in ((0, 1), (1, 2), (2, 0), (1, 0), (2, 1), (0, 2))]; up = np.maximum(up, s / c)
    return P + dirs * up[:, None]


def smooth(part, times, shape=None):
    """Rounds off a part of the library: welded, divided, and its picture and bones carried along."""
    first, w = weld(part['P']); T = w[part['T']]; U = part['U'][part['T']]; ok = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); T, U = T[ok], U[ok]; P, W = part['P'][first], part['W'][first]
    if shape: P = shape(P)
    for _ in range(times): n = len(P); T, go = loop(T, n); P, W = go(P), go(W); m = (U + np.roll(U, -1, 1)) / 2; U = np.concatenate([np.stack([U[:, 0], m[:, 0], m[:, 2]], 1), np.stack([U[:, 1], m[:, 1], m[:, 0]], 1), np.stack([U[:, 2], m[:, 2], m[:, 1]], 1), m])
    return P, T, U, W


def bands(part):
    """Triangles of the agal within the sheet of the ghutra (it lies at the top of the picture)."""
    first, w = weld(part['P']); up = np.arange(len(part['U'])); T = part['T']
    def root(i):
        while up[i] != i: up[i] = up[up[i]]; i = up[i]
        return i
    for t in T: up[root(t[1])] = root(t[0]); up[root(t[2])] = root(t[0])
    r = np.array([root(i) for i in range(len(up))]); v = part['U'][:, 1]; dark = {k for k in np.unique(r) if v[r == k].mean() < .27}; return np.array([root(t[0]) in dark for t in T])


def agal(part, tri):
    """Two black cords, one on the other, along the band that the library has in their place."""
    P = part['P'][np.unique(part['T'][tri])]; c = np.array([P[:, 0].min() + P[:, 0].max(), P[:, 2].min() + P[:, 2].max()]) / 2; th = np.arctan2(P[:, 0] - c[0], P[:, 2] - c[1]); r = np.hypot(P[:, 0] - c[0], P[:, 2] - c[1]); B = []
    for a in np.linspace(-np.pi, np.pi, 24, endpoint=False): d = np.abs((th - a + np.pi) % (2 * np.pi) - np.pi) < .22; B.append([a, np.percentile(r[d], 72), P[d, 1].mean()])
    B = np.array(B); k = np.arange(0, 4); co = lambda v: [(v * np.cos(j * B[:, 0])).mean() * (1 if j == 0 else 2) for j in k]; si = lambda v: [(v * np.sin(j * B[:, 0])).mean() * 2 for j in k]; ev = lambda cs, a: sum(cs[0][j] * np.cos(j * a) + cs[1][j] * np.sin(j * a) for j in k); R, Y = (co(B[:, 1]), si(B[:, 1])), (co(B[:, 2]), si(B[:, 2])); return c, lambda a: ev(R, a), lambda a: ev(Y, a)


def under(part, band, ring):
    """The cloth goes on beneath the cords: the library's band, drawn in."""
    q = dict(part); P = part['P'].copy(); k = np.unique(part['T'][band]); c, R, Y = ring; a = np.arctan2(P[k, 0] - c[0], P[k, 2] - c[1]); r = np.hypot(P[k, 0] - c[0], P[k, 2] - c[1]); f = np.minimum(r, R(a) - .009) / r; P[k, 0] = c[0] + (P[k, 0] - c[0]) * f; P[k, 2] = c[1] + (P[k, 2] - c[1]) * f; q['P'] = P; return q


def cords(path, n=88, m=10, rad=.0068):
    c, R, Y = path; P, N, U, T = [], [], [], []
    for k, (dy, dr) in enumerate(((-.0064, .0005), (.0058, -.0006))):
        a = np.linspace(-np.pi, np.pi, n + 1); b = np.linspace(0, 2 * np.pi, m + 1); A, Bb = np.meshgrid(a, b, indexing='ij'); rr = R(A) + dr - .0050 + .0008 * np.sin(A * 2 + k); wob = .0008 * np.sin(A * 3 + 2 * k); out = np.stack([np.sin(A), 0 * A, np.cos(A)], -1); n3 = out * np.cos(Bb)[..., None] + np.array([0, 1, 0]) * np.sin(Bb)[..., None]; p = np.stack([c[0] + np.sin(A) * rr, Y(A) + dy + wob, c[1] + np.cos(A) * rr], -1) + n3 * rad; i = np.arange((n + 1) * (m + 1)).reshape(n + 1, m + 1) + sum(map(len, P)); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)[:, ::-1]; P.append(p.reshape(-1, 3)); N.append(n3.reshape(-1, 3)); U.append(np.stack([A / (2 * np.pi) * 60, Bb / (2 * np.pi) * 4], -1).reshape(-1, 2)); T.append(tris_of(q))
    P, N, U, T = map(np.concatenate, (P, N, U, T)); t = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); return P, N, T if (t * N[T[:, 0]]).sum() > 0 else T[:, ::-1], U


def normal_picture(h, k): gx, gy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; return to8(unit(np.stack([-gx, gy, np.ones_like(h)], -1)) * .5 + .5)


def eyeball(rng, n=1024, side=1):
    """An eye seen from the front: how far a point lies from the middle of the iris tells its angle. Dark brown, and no whiter than eyes are."""
    y, x = (np.mgrid[0:n, 0:n] + .5) / n * 2 - 1; r = np.hypot(x, y); th = np.arctan2(y, x); ang = np.clip(r, 0, 1) ** 1.25 * 100; IR = 23.5; q = ang / IR; fib = sum(np.cos(th * k + rng.uniform(0, 6.28) + 1.5 * np.sin(q * 5 + k)) * rng.uniform(.3, 1) for k in (23, 37, 53, 71, 97, 131)) / 3.2
    veil = ps.fog(rng, n, 40); W = np.stack([.735 + .012 * veil, .675 + .016 * veil, .615 + .02 * veil], -1); W = W * (1 - .22 * sm(38, 80, ang)[..., None] * [.35, 1, 1.15]); vein = np.zeros((n, n), np.float32)
    for k in range(46):
        a = rng.choice([0, np.pi]) + rng.normal(0, .55); d = rng.uniform(60, 78); w = rng.uniform(.5, 1.2)
        for _ in range(int(rng.uniform(25, 75))): R = (d / 100) ** .8; cx, cy = R * np.cos(a), R * np.sin(a); i, j = int((cy + 1) / 2 * n), int((cx + 1) / 2 * n); vein[i - 3:i + 4, j - 3:j + 4] += np.exp(-((y[i - 3:i + 4, j - 3:j + 4] - cy) ** 2 + (x[i - 3:i + 4, j - 3:j + 4] - cx) ** 2) * (n / 2 / w) ** 2) * .5; d -= .55; a += rng.normal(0, .016); w *= .985
    W = W * (1 - .22 * np.clip(vein, 0, 1)[..., None] * [.15, 1, 1]); I = np.array([.115, .068, .042]) * (1 + .38 * fib[..., None]) * (1 + 1.0 * np.exp(-((q - .52) / .12) ** 2))[..., None]; I = I * (1 - .78 * sm(.74, 1.0, q))[..., None]; I = I * (.72 + .6 * sm(-.3, .8, y / (IR / 100) ** .8))[..., None]; I = np.where((q < .36)[..., None], .012, I * sm(.34, .42, q)[..., None] + .012); k = sm(.93, 1.08, q)[..., None]; C = I * (1 - k) + W * k
    lidk = 1 - .62 * sm(-.10, -.46, y + .10 * x * x) - .22 * sm(.16, .55, y); C = C * lidk[..., None] ** np.array([.85, 1, 1.05]); spot = np.exp(-(((x + .10) / .034) ** 2 + ((y + .045) / .040) ** 2) ** 2) + .25 * np.exp(-(((x - .10) / .05) ** 2 + ((y - .10) / .025) ** 2) ** 2); C = C * (1 - .85 * spot[..., None]) + np.array([.80, .83, .86]) * .85 * spot[..., None]; return np.clip(C, 0, 1)      # a window's light that no scene is sure to give


def ball(c0, R, rings=20, seg=30, IR=23.5):
    ang = np.radians(np.r_[np.linspace(0, IR * 1.25, rings // 2), np.linspace(IR * 1.25, 100, rings - rings // 2 + 1)[1:]]); th = np.linspace(0, 2 * np.pi, seg + 1); a, t = np.meshgrid(ang, th, indexing='ij'); d = np.degrees(a); rr = R * (1 + .052 * sm(IR * 1.15, IR * .25, d) - .0); D = np.stack([np.sin(a) * np.cos(t), np.sin(a) * np.sin(t), np.cos(a)], -1); P = D * rr[..., None]; i = np.arange(P[..., 0].size).reshape(a.shape); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); e = np.gradient(rr, axis=0) / np.maximum(np.gradient(a, axis=0), 1e-9) / rr; N = unit(D - e[..., None] * np.stack([np.cos(a) * np.cos(t), np.cos(a) * np.sin(t), -np.sin(a)], -1)); rad = (d / 100) ** .8; U = np.stack([rad * np.cos(t), -rad * np.sin(t)], -1) * .5 + .5; T = tris_of(q); P = P.reshape(-1, 3); keep = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) > 1e-12; return P + c0, N.reshape(-1, 3), T[keep], U.reshape(-1, 2)


def tufts(rng, n, P, T, N, M, w, way, size, width, lift, D, hairs, grey, tile, scale):
    """Small cards of hair, each rooted in a triangle of the skin and carried along by its morphs."""
    A = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); d = w[T].mean(1); d = d * (d > .10); pr = A * d; t = T[rng.choice(len(T), n, p=pr / pr.sum())]; b = rng.random((n, 2)); b = np.where(b.sum(1, keepdims=True) > 1, 1 - b, b); b = np.c_[1 - b.sum(1), b]; mix = lambda X: (X[t] * b[..., None]).sum(1); p, nn, mm, dd = mix(P), unit(mix(N)), mix(M), (w[t] * b).sum(1); ok = rng.random(n) < np.clip(dd * 1.5, 0, 1); t, b, p, nn, mm, dd = t[ok], b[ok], p[ok], nn[ok], mm[ok], dd[ok]; n = len(p); g = way(mm) + rng.normal(0, .20, (n, 3)); g = unit(g - nn * (g * nn).sum(1, keepdims=True)); s = np.cross(nn, g); s = unit(s + nn * rng.normal(0, .55, (n, 1))); L = rng.uniform(*size, n) * (.55 + .45 * np.clip(dd, 0, 1)) * scale; wd = rng.uniform(*width, n) * scale; lf = rng.uniform(*lift, n)[:, None]
    root = p - nn * .0004 - g * .0006; tip = root + unit(g + nn * lf * .35)[:] * L[:, None] + nn * lf * L[:, None] * .45; Pq = np.stack([root - s * wd[:, None] / 2, root + s * wd[:, None] / 2, tip + s * wd[:, None] * .45, tip - s * wd[:, None] * .45], 1); k = rng.integers(0, tile, n); u0, v0 = (k % 8) / 16, (k // 8) * .25; e = .002; uq = np.stack([np.c_[u0 + e, v0 + e], np.c_[u0 + 1 / 16 - e, v0 + e], np.c_[u0 + 1 / 16 - e, v0 + .25 - e], np.c_[u0 + e, v0 + .25 - e]], 1)
    gy = rng.random(n) < grey(mm, hairs); sh = rng.uniform(.7, 1.35, n)[:, None]; col = np.where(gy[:, None], lin([.60, .585, .56]) * sh, lin([.115, .092, .078]) * sh); Nq = unit(nn[:, None] + g[:, None] * .25 + s[:, None] * np.array([-.35, .35, .35, -.35])[None, :, None]); i = np.arange(n)[:, None] * 4; Tq = np.concatenate([i + [0, 1, 2], i + [0, 2, 3]]); carry = lambda X: np.repeat((X[t] * b[..., None]).sum(1), 4, 0)
    return Pq.reshape(-1, 3), Nq.reshape(-1, 3), Tq, uq.reshape(-1, 2), np.repeat(np.c_[col, np.ones(n)], 4, 0), {k: carry(v) for k, v in D.items()}


def hair_picture(rng, data):
    """Left: sixteen tufts. Right: MakeHuman's lashes. White strands, coloured at the corners; tips thin out."""
    from PIL import ImageDraw
    S = 3; a = Image.new('L', (512 * S, 256 * S), 0); d = ImageDraw.Draw(a)
    for k in range(16):
        x0, y0 = (k % 8) * 64 * S, (k // 8) * 128 * S
        for _ in range(9 if k < 8 else 6):
            x = x0 + rng.uniform(8, 56) * S; lean = rng.normal(0, 5) * S; l = rng.uniform(.6, .97) * 128 * S; w = rng.uniform(2.2, 3.6) * S; n = 14; q = [(x + lean * (i / n) ** 1.7, y0 + l * i / n) for i in range(n + 1)]; v = int(rng.uniform(190, 255))
            for i in range(n): d.line([q[i], q[i + 1]], fill=v, width=max(1, int(w * (1 - .8 * (i / n) ** 1.5))))
    a = np.asarray(a.resize((512, 256), Image.LANCZOS)); o = np.zeros((512, 1024, 4), np.uint8); o[..., :3] = 255; o[:256, :512, 3] = a; ramp = np.tile(np.linspace(0, 1, 128), 2)[:, None]; o[:256, :512, :3] = (255 * (.62 + .38 * ramp))[..., None]
    l = Image.open(data + '/eyelashes/eyelashes01/eyelashes01.png').convert('RGBA').resize((512, 512), Image.LANCZOS); o[:, 512:, 3] = np.asarray(l)[..., 3] * np.where(np.arange(512) < 258, .9, .45)[:, None]; return Image.fromarray(o, 'RGBA')


def build(c):
    A, m, K, place, rng = c['A'], c['m'], c['K'], c['place'], c['rng']; S = Scene(c); nr, lo = c['near'], c['low']; J, head = c['J'], c['headBone']; names = list(c['MORPHS']); dbg = A.debug; hairs = ps.Hairs(m, c['mid']); c['hairs'] = hairs
    # cloth first: it shades the face
    kef = c['parts']['keffiyeh']; band = bands(kef); c['band'] = band; ring = agal(kef, band); c['agal'] = ring; cl = under(kef, band, ring); Pc, Tc, Uc, Wc = smooth(cl, 2, cloth_shape); body = c['parts']['body']; Pb, Tb, Ub, Wb = smooth(body, 1); Nb = normals(Pb, Tb); Pc = clear(folds(Pc), Tc, Pb, Nb); Nc = normals(Pc, Tc); Pa, Na, Ta, Ua = cords(ring); print('cloth', len(Tc), 'cords', len(Ta))
    c['under'] = Pb, Nb
    # the head
    P, Q, D = tuck(c, place(nr['P'])), nr['Q'], {k: v * K for k, v in nr['D'].items()}; M = nr['P'] - c['mid']; Nh = normals(P, Q); lp = tuck(c, place(lo['P'])); clp, clt, _, _ = smooth(cl, 0, cloth_shape); tri = np.concatenate([lp[tris_of(lo['Q'])], clp[clt], body['P'][body['T']][body['P'][body['T']].mean(1)[:, 1] > 1.3]]); ao_low = sky(lp, normals(lp, lo['Q']), tri, 72, .22); m2, go = catmull(lo['Q'], len(lp)); ao = go(ao_low)[:, 0]; c['ao_low'] = ao_low
    fit = layout(c); U = fit(nr['U'], nr['in'], M[Q]); T, TU = cut(Q, U); _, Uo = cut(Q, nr['U']); inn = np.tile(nr['in'] == 1, 2); c['fit'] = fit
    if A.clay: C = np.full((64, 64, 3), .6); Nn = np.tile(np.array([0, 0, 1.]), (64, 64, 1)); R = np.full((64, 64), .6)
    else: s, uv, ti = corners(T[~inn], np.concatenate([TU[~inn], Uo[~inn]], -1)); C, Nn, R, P0, on = ps.skin(rng, A.mh, 2048, uv[:, :2], uv[:, 2:], ti, M[s], Nh[s], ao[s], hairs, K)
    c['skin'] = C
    if dbg: to8(C).save(dbg + '/skin.png'); to8(Nn * .5 + .5).save(dbg + '/skin_n.png'); to8(R).save(dbg + '/skin_r.png')
    o = S.o; tex = lambda i: {'index': i}; s, uv, ti = corners(T, TU); nm = {k: normals(P + d, Q) - Nh for k, d in D.items()}
    half = lambda a: to8(a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, -1).mean((1, 3)).squeeze()); mr = np.stack([np.ones_like(R), R, np.zeros_like(R)], -1)
    skin = S.material('host_skin', pbrMetallicRoughness={'baseColorTexture': tex(o.picture(to8(C), 'skin', 90)), 'metallicRoughnessTexture': tex(o.picture(half(mr), 'sheen', 70)), 'metallicFactor': 0, 'roughnessFactor': 1}, normalTexture={'index': o.picture(to8(Nn * .5 + .5), 'pores', 82), 'scale': 1.0}); WH = c['like_old'](P); WH[nr_in(nr)] = 0; WH[nr_in(nr), head] = 1
    S.mesh('host_head', [S.prim(P[s], Nh[s], ti, WH[s], skin, uv, fine=True, morphs=[(D[k][s], nm[k][s]) for k in names])], names); n_head = S.tris
    # hair
    Mh = M; skinT = T[~inn]; Nn3 = Nh; W = {'brows': hairs.brows(Mh), 'beard': hairs.beard(Mh), 'tash': hairs.tash(Mh)}; hp = []; none = lambda a, b: np.full(len(a), .03)
    for kind, n, size, width, lift, gy in (('beard', 2700, (.0055, .0095), (.0022, .0036), (.10, .38), ps.greys), ('tash', 800, (.0060, .0090), (.0020, .0032), (.10, .35), ps.greys), ('brows', 560, (.0065, .0105), (.0018, .0030), (.06, .26), none)): hp.append(tufts(rng, n, P, skinT, Nn3, Mh, W[kind], lambda q, k=kind: hairs.way(q, k), size, width, lift, D, hairs, gy, 16, 1.))
    X, QL, UL = m.small('eyelashes/eyelashes01/eyelashes01'); TL, UT = cut(QL, UL); sl, ul, tl = corners(TL, UT); XP = place(X) + [0, -.0001, .0005]; NL = normals(XP, QL); DL = {k: (m.small('eyelashes/eyelashes01/eyelashes01', m.V + c['shifts'][k])[0] - X) * K for k in names}; DL.update({k: lash_shut(c, X, k, nr) * K for k in ('blinkLeft', 'blinkRight')}); hp.append((XP[sl], unit(NL[sl] * .2 + [0, .3, 1]), tl, np.c_[.5 + np.clip(ul[:, 0], 0, 1) * .5, 1 - np.clip(ul[:, 1], 0, 1)], np.tile(np.r_[lin([.045, .035, .03]), 1], (len(sl), 1)), {k: v[sl] for k, v in DL.items()}))
    off = np.cumsum([0] + [len(h[0]) for h in hp]); cat = lambda i: np.concatenate([h[i] for h in hp]); hT = np.concatenate([h[2] + k for h, k in zip(hp, off)]); hair = S.material('host_hair', pbrMetallicRoughness={'baseColorTexture': tex(o.picture(hair_picture(rng, A.mh), 'hair', 80, alpha_quality=90, exact=True)), 'metallicFactor': 0, 'roughnessFactor': .82}, alphaMode='BLEND', doubleSided=True); HP = cat(0); Whair = np.zeros((len(HP), J.shape[0])); Whair[:, head] = 1; low_ = HP[:, 1] < at_(c, 'Bip01 Head')[1] + .02; Whair[low_] = c['like_old'](HP[low_])
    z3 = np.zeros((len(HP), 3)); S.mesh('host_hair', [S.prim(HP, cat(1), hT, Whair, hair, cat(3), col=cat(4), morphs=[(np.concatenate([h[5][k] for h in hp]), z3) for k in names], least=3.5e-4)], names)
    # eyes
    E = m.small('eyes/low-poly/low-poly')[0]; ey = to8(eyeball(rng)); ey.save(dbg + '/eye.png') if dbg else 0; eye = S.material('host_eye', pbrMetallicRoughness={'baseColorTexture': tex(o.picture(ey, 'eye', 88)), 'metallicFactor': 0, 'roughnessFactor': .06}, extensions={'KHR_materials_ior': {'ior': 1.9}}); o.j['extensionsUsed'].append('KHR_materials_ior'); pr = []
    for side, ce in ((1, c['eyeL']), (-1, c['eyeR'])):
        e = E[E[:, 0] * side > 0]; R0 = np.ptp(e[:, 0]) / 2; cc = np.array([(e[:, 0].min() + e[:, 0].max()) / 2, (e[:, 1].min() + e[:, 1].max()) / 2, 0]); cc[2] = e[:, 2].max() - R0 * 1.052; pe, ne, te, ue = ball(np.zeros(3), R0 * K); a, b = np.radians(1.2 * side), np.radians(5.5); Ry = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]) @ np.array([[1, 0, 0], [0, np.cos(b), -np.sin(b)], [0, np.sin(b), np.cos(b)]])      # the lids stand a little low about the ball: at rest the iris does too
        w = np.zeros((len(pe), J.shape[0])); w[:, c['bone'](f"Bip01 {'L' if side > 0 else 'R'}Eye")] = 1; pr.append((pe @ Ry.T + place(cc[None])[0], ne @ Ry.T, te, w, ue)); print('eye', R0, cc - ce)
    S.mesh('host_eyes', [S.prim(np.concatenate([p[0] for p in pr]), np.concatenate([p[1] for p in pr]), np.concatenate([pr[0][2], pr[1][2] + len(pr[0][0])]), np.concatenate([p[3] for p in pr]), eye, np.concatenate([p[4] for p in pr]))])
    # teeth and tongue
    im = Image.new('RGB', (1024, 512)); t = Image.open(A.mh + '/teeth/materials/teeth.png').convert('RGBA').resize((512, 512), Image.LANCZOS); bg = Image.new('RGBA', (512, 512), (120, 60, 55, 255)); bg.alpha_composite(t); im.paste(bg.convert('RGB'), (0, 0)); im.paste(Image.open(A.mh + '/tongue/tongue01/tongue01_diffuse.png').convert('RGB').resize((512, 512), Image.LANCZOS), (512, 0)); pr = []
    gap = (m.centre('helper-lower-teeth')[1] + m.centre('helper-upper-teeth')[1]) / 2; jaw = np.unique(m.faces('helper-lower-teeth')[0]); jaw = jaw[V3(m, jaw) > c['mid'][2] - .35]

    def seat(k, X, n=None):
        """Teeth a little behind where MakeHuman has them, the upper ones lower, so that a smile shows them and the chin does not; the tongue lies in the jaw and goes with it."""
        d = 0 if n is None else c['shifts'][n]; z = X[:, 2] - c['mid'][2]; Y = X.copy()
        if k == 0: up = X0[:, 1] > gap; Y[:, 0] *= .95; Y[:, 2] -= .035; Y[:, 1] += np.where(up, -.030, -.010)
        else: b = X0; Y = b.copy(); f = sm(-1.0, -.45, b[:, 2] - c['mid'][2]); Y[:, 1] = b[:, 1] - .065 * f - .03 * f * (b[:, 1] > b[:, 1].mean()); Y[:, 0] *= .92; Y[:, 2] -= .05 * f; Y = Y if n is None else Y + (X - b) * (.9 if n == 'viseme_TH' else 0) + (0 if n == 'viseme_TH' else d[jaw].mean(0)) * (.35 + .65 * f)[:, None]
        return Y
    for k, path in enumerate(('teeth/teeth_shape01/teeth_shape01', 'tongue/tongue01/tongue01')):
        X, QX, UX = m.small(path); X0 = X.copy(); S0 = seat(k, X); NX = normals(X, QX); z = X[:, 2] - c['mid'][2]
        if k == 0: f = X[QX].mean(1) - c['mid']; fn = NX[QX].mean(1); ax = np.c_[f[:, 0], 0 * f[:, 0], f[:, 2] + .62]; keep = (f[:, 2] > -.50) & ((fn * unit(ax)).sum(1) > -.25); QX, UX = QX[keep], UX[keep]
        TX, UT = cut(QX, UX); sx, ux, tx = corners(TX, UT); ux = np.c_[np.clip(ux[:, 0], 0, 1) * .498 + .001 + .5 * k, 1 - np.clip(ux[:, 1], 0, 1)]; dp = sm(-.62, -.12, z); col = (.04 + .46 * dp * (1 - .7 * sm(.10, .26, np.abs(S0[:, 0] - c['mid'][0]))))[:, None] * (np.array([1., .84, .62]) if k == 0 else np.array([.75, .48, .46])); DX = {n: (seat(k, m.small(path, m.V + c['shifts'][n])[0], n) - S0) * K for n in names}; pr.append((place(S0)[sx], NX[sx], tx, ux, col[sx], {n: v[sx] for n, v in DX.items()}))
    N2 = len(pr[0][0]); cat = lambda i: np.concatenate([p[i] for p in pr]); PP = cat(0); w = np.zeros((len(PP), J.shape[0])); w[:, head] = 1; mouth = S.material('host_mouth', pbrMetallicRoughness={'baseColorTexture': tex(o.picture(im, 'mouth', 80)), 'metallicFactor': 0, 'roughnessFactor': .28}); z3 = np.zeros((len(PP), 3)); S.mesh('host_mouth', [S.prim(PP, cat(1), np.concatenate([pr[0][2], pr[1][2] + N2]), w, mouth, cat(3), col=cat(4), morphs=[(np.concatenate([p[5][k] for p in pr]), z3) for k in names])], names); print('head, hair, eyes, mouth', n_head, S.tris)
    # ghutra and agal
    near_tri = np.concatenate([clp[clt], lp[tris_of(lo['Q'])], body['P'][body['T']]]); aoc = ao_cloth(Pc, Nc, Tc, near_tri); c['cloth'] = (Pc, Tc, Uc, aoc); i = np.linspace(0, 2 * np.pi, 256, endpoint=False); xx, yy = np.meshgrid(i, i); weave = np.where((np.sin(xx * 16) * np.sin(yy * 16)) > 0, np.abs(np.cos(xx * 16)), np.abs(np.cos(yy * 16))); th = np.arctan2(Pc[:, 0], Pc[:, 2] + .01); uw = np.stack([Pc[:, 0] + Pc[:, 2], Pc[:, 1] + .3 * (Pc[:, 2] - Pc[:, 0])], 1) / .016
    fab = S.material('host_ghutra', pbrMetallicRoughness={'metallicFactor': 0, 'roughnessFactor': .86}, normalTexture={'index': o.picture(normal_picture(weave, .9), 'weave', 80), 'scale': .5}); cord = S.material('host_agal', pbrMetallicRoughness={'baseColorFactor': [.010, .0095, .010, 1], 'metallicFactor': 0, 'roughnessFactor': .62}, normalTexture={'index': o.picture(normal_picture(np.abs(np.sin(xx * 2 + yy)) + .25 * np.sin(xx * 24 - yy * 8), 9.), 'cord', 80), 'scale': .8})
    S.mesh('host_ghutra', [S.prim(Pc, Nc, Tc, Wc, fab, uw, col=WHITE * np.power(aoc[:, None], [.80, .74, .68]))]); w = np.zeros((len(Pa), J.shape[0])); w[:, head] = 1; S.mesh('host_agal', [S.prim(Pa, Na, Ta, w, cord, Ua)])
    # thobe, hands, sandals
    im = body_sheet(A.rocketbox, C if not A.clay else None, 2048); c['sheet'] = im; s, uv, ti = corners(Tb, Ub - np.floor(Ub.mean(1, keepdims=True))); S.mesh('host_body', [S.prim(Pb[s], Nb[s], ti, Wb[s], S.material('host_body', pbrMetallicRoughness={'baseColorTexture': tex(o.picture(im.resize((1536, 1536), Image.LANCZOS), 'body', 80)), 'metallicFactor': 0, 'roughnessFactor': .8}), uv)])
    S.save(A.out + '/Yousef.glb'); return S


def tuck(c, P):
    """The throat goes down inside the collar of the thobe, the skull stays under the cloth."""
    B = c['parts']['body']['P']; n = at_(c, 'Bip01 Neck'); ax = np.array([0, n[2] + .012]); q = B[:, [0, 2]] - ax; rb = np.linalg.norm(q, axis=1); k = (B[:, 1] > 1.44) & (B[:, 1] < 1.60) & (rb < .085); tb = np.arctan2(q[k, 0], q[k, 1]); rb, yb = rb[k], B[k, 1]; A = np.linspace(-np.pi, np.pi, 25); H, R = [], []
    for a in A:
        for w in (.3, .6, 1.2, 4):
            d = np.abs((tb - a + np.pi) % (2 * np.pi) - np.pi) < w
            if d.any(): break
        h = yb[d].max(); H.append(h); R.append(rb[d & (yb > h - .012)].min())      # height and width of the collar all round
    print('  collar', np.round(H[::4], 3), np.round(R[::4], 3)); P = P.copy(); d = P[:, [0, 2]] - ax; r = np.linalg.norm(d, axis=1) + 1e-9; t = np.arctan2(d[:, 0], d[:, 1]); top, wide = np.interp(t, A, H), np.interp(t, A, R) - .005; k = sm(top + .030, top + .002, P[:, 1]); wide = wide - .012 * sm(top, top - .03, P[:, 1]); f = 1 - k * (1 - np.minimum(r, wide) / r); P[:, 0] = d[:, 0] * f; P[:, 2] = ax[1] + d[:, 1] * f
    h = np.array([0, 1.66, .0]); k = sm(1.728, 1.742, P[:, 1])[:, None]; return P + (h - P) * k * .075


def V3(m, i): return m.V[i, 2]


def lash_shut(c, X, k, nr):
    """The lashes go down with the edge of the lid on which they stand and end up hanging from it, clear of the cheek."""
    H, D = nr['P'], nr['D'][k]; near = np.where(np.linalg.norm(H - (c['eyeL'] + c['eyeR']) / 2, axis=1) < .9)[0]; out = np.zeros_like(X); side = 1 if k.endswith('Left') else -1
    for i in np.where((X[:, 0] - c['mid'][0]) * side > 0)[0]:
        d = np.linalg.norm(H[near] - X[i], axis=1); j = near[np.argsort(d)[:6]]; up = X[i, 1] > c['eyeL' if side > 0 else 'eyeR'][1] - .01; go = D[j[np.argmax(np.linalg.norm(D[j], axis=1))]] if up else D[j[0]]; f = up * sm(.04, .12, np.linalg.norm(go)); out[i] = (go + f * np.array([0, -.9 * d.min(), .35 * d.min() + .012]))
    return out


def nr_in(nr): b = np.zeros(len(nr['P']), bool); b[np.unique(nr['Q'][nr['in'] == 1])] = True; a = np.zeros(len(nr['P']), bool); a[np.unique(nr['Q'][nr['in'] != 1])] = True; return b & ~a
def at_(c, n): return c['J'][c['names'].index(n)][:3, 3]


def ao_cloth(P, N, T, tri):
    """Shade in the folds: two sides of thin cloth, so the lighter of both for a corner at the edge; taken at every corner of a coarser step and spread."""
    k = np.unique(np.r_[np.arange(0, len(P), 3)]); a = sky(P[k], N[k], tri, 40, .16, .006); o = np.ones(len(P)); w = np.zeros(len(P)); v = np.zeros(len(P)); w[k] = 1; v[k] = a
    for _ in range(14): nw, nv = w.copy(), v.copy(); [(np.add.at(nw, T[:, i], w[T[:, j]]), np.add.at(nv, T[:, i], v[T[:, j]])) for i, j in ((0, 1), (1, 2), (2, 0), (1, 0), (2, 1), (0, 2))]; s = np.maximum(nw, 1e-9); v, w = np.where(nw > 0, nv / s, 0), np.minimum(nw, 1.)
    return np.clip(v, .05, 1)


def body_sheet(rb, C, n):
    """The library's own sheet for the body: the hands take the tone of the face, the shade painted under the cloth loses its brown."""
    im = Image.open(f'{rb}/Assets/Avatars/Adults/Male_Adult_19/Textures/m250_body_color.tga').convert('RGB').resize((n, n), Image.LANCZOS); a = np.asarray(im, float) / 255; hsv = np.asarray(im.convert('HSV'), float) / 255; yy, xx = np.mgrid[0:n, 0:n] / n; H, Sa, Va = hsv[..., 0] * 360, hsv[..., 1], hsv[..., 2]; hand = (yy > .8) & ((xx < .27) | (xx > .73)) & (H < 45) & (Sa > .2); tone = ps.TONE * [.97, .95, .94]
    a = np.where(hand[..., None], np.clip(a * tone / np.median(a[hand], 0), 0, 1), a); cloth = (Sa < .28) & (Va > .12) & (yy < .9) & ~hand; g = a.mean(-1, keepdims=True); a = np.where(cloth[..., None], g * [1.0, .99, .965], a); return to8(a)
