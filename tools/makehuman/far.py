"""The same man for everything beyond a few steps: one figure of three sheets of 512 points, like the rest of the crowd, made from the near one so that nobody else seems to stand there."""
import heapq
import numpy as np
from PIL import Image
from mesh import *
import paintskin as ps
from near import Scene, clear, cloth_shape, folds, ball, lin, to8, tuck, eyeball, WHITE


def thin(P, T, lock, weigh, goal):
    """Fewer triangles: again and again the edge goes whose loss changes the shape least (Garland and Heckbert), one end moved onto the other, so its place on the picture stays true."""
    T = T.copy(); K = np.zeros((len(P), 4, 4)); n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); A = np.linalg.norm(n, axis=1); n = n / (A[:, None] + 1e-12); p = np.c_[n, -(n * P[T[:, 0]]).sum(1)]; q = p[:, :, None] * p[:, None] * A[:, None, None]; [np.add.at(K, T[:, k], q) for k in range(3)]
    at = [set() for _ in P]; [at[v].add(i) for i, t in enumerate(T) for v in t]; alive = np.ones(len(T), bool); age = np.zeros(len(P), int); H = np.c_[P, np.ones(len(P))]; cost = lambda a, b: float(H[b] @ (K[a] + K[b]) @ H[b]) * weigh[a] + 1e-9 * weigh[a] * float(((P[a] - P[b]) ** 2).sum()) ; heap = []

    def push(a): [heapq.heappush(heap, (cost(a, b), a, b, age[a], age[b])) for b in {v for i in at[a] for v in T[i]} - {a} if not lock[a]]
    [push(a) for a in range(len(P))]; left = len(T)
    while heap and left > goal:
        _, a, b, x, y = heapq.heappop(heap)
        if x != age[a] or y != age[b] or not at[a]: continue
        both = at[a] & at[b]; bad = len({v for i in at[a] for v in T[i]} & {v for i in at[b] for v in T[i]} - {a, b}) > 2
        for i in at[a] - both:
            t = P[T[i]]; u = P[np.where(T[i] == a, b, T[i])]; m, w = np.cross(t[1] - t[0], t[2] - t[0]), np.cross(u[1] - u[0], u[2] - u[0]); bad |= m @ w < .3 * np.linalg.norm(m) * np.linalg.norm(w)
        if bad: continue
        for i in both: alive[i] = False; left -= 1; [at[v].discard(i) for v in T[i]]
        for i in list(at[a]): T[i] = np.where(T[i] == a, b, T[i]); at[b].add(i)
        at[a] = set(); K[b] += K[a]; age[a] += 1; near = {v for i in at[b] for v in T[i]}
        for v in near: age[v] += 1
        for v in near: push(v)
    return T[alive]


def build(c, near):
    S = Scene(c); o = S.o; lo = c['low']; J = c['J']; rng = np.random.default_rng(3); tex = lambda i: {'index': i}; enc = lambda a: np.where(a < .0031308, a * 12.92, 1.055 * np.clip(a, 0, None) ** (1 / 2.4) - .055)
    flat = lambda n, im, q=84: S.material(n, pbrMetallicRoughness={'baseColorTexture': tex(o.picture(im, n, q)), 'metallicFactor': 0, 'roughnessFactor': .75})
    # head: without the mouth's inside and what the cloth hides for good
    P = tuck(c, c['place'](lo['P'])); M = lo['P'] - c['mid']; vis = c['ao_low'] > .035; ok = (lo['in'] != 1) & vis[lo['Q']].any(1); Q = lo['Q'][ok]; U = c['fit'](lo['U'], lo['in'], M[lo['Q']])[ok]; T, TU = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]), np.concatenate([U[:, [0, 1, 2]], U[:, [0, 2, 3]]]); s, uv, ti = corners(T, TU); N = normals(P, lo['Q'])[s]; P, M = P[s], M[s]; e = {}; [e.__setitem__(tuple(sorted(x)), e.get(tuple(sorted(x)), 0) + 1) for t in ti for x in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0]))]; edge = np.zeros(len(P), bool); edge[[v for k, n in e.items() if n == 1 for v in k]] = True
    w = 1 + 7 * np.exp(-((np.abs(M[:, 0]) - .28) / .2) ** 2 - ((M[:, 1]) / .16) ** 2) + 5 * np.exp(-(M[:, 0] / .3) ** 2 - ((M[:, 1] + .6) / .3) ** 2); w = np.where(M[:, 2] < -.5, .15, w); lids = np.minimum(*[np.linalg.norm(M - (e - c['mid']), axis=1) for e in (c['eyeL'], c['eyeR'])]); n0 = len(ti); ti = thin(P, ti, edge | (lids < .185) & (M[:, 2] > .02), w, 2560); print('far head', n0, '->', len(ti))
    C = c['skin'].copy(); n = C.shape[0]; h = c['hairs']; pu = paint((512, 512), uv, corners(T, TU)[2], M)[0]; on = ~np.isnan(pu[..., 0]); p = np.nan_to_num(pu, nan=9.); k = n // 512; C = lin(C).reshape(512, k, 512, k, 3).mean((1, 3)); cover = np.maximum(np.maximum(.58 * h.beard(p), .78 * h.tash(p)), .62 * h.brows(p)) * on; gy = .55 * ps.greys(p, h) * (h.brows(p) < .05); hair = lin(np.array([.115, .092, .078])) * (1 - gy[..., None]) + lin(np.array([.60, .585, .56])) * gy[..., None]; C = C * (1 - cover[..., None]) + hair * .95 * cover[..., None]
    for ce in (c['eyeL'], c['eyeR']): d = np.linalg.norm(p - (ce - c['mid']) - [0, 0, 0], axis=-1); up = (p[..., 1] > ce[1] - c['mid'][1] - .01); C = np.where((on & (d < .170) & (p[..., 2] > -.02))[..., None], C * np.where(up, .35, .7)[..., None], C)
    eye = Image.fromarray((np.clip(eyeball(rng), 0, 1) * 255).astype(np.uint8)).resize((40, 40), Image.LANCZOS); im = to8(enc(C)); im.paste(eye, (226, 2)); parts = [(P, N, ti, c['like_old'](P), uv)]
    for side, ce in (('L', c['eyeL']), ('R', c['eyeR'])): R = .148 * c['K']; pe, ne, te, ue = ball(np.zeros(3), R, 6, 10); wt = np.zeros((len(pe), J.shape[0])); wt[:, c['bone'](f'Bip01 {side}Eye')] = 1; pe = pe + J[c['bone'](f'Bip01 {side}Eye')][:3, 3] + [0, 0, .0003]; parts.append((pe, ne, te, wt, (ue * 38 + [227, 3]) / 512))
    off = np.cumsum([0] + [len(q[0]) for q in parts]); cat = lambda i: np.concatenate([q[i] for q in parts]); head = (cat(0), cat(1), np.concatenate([q[2] + k for q, k in zip(parts, off)]), cat(3), cat(4)); used, inv = np.unique(head[2], return_inverse=True); head = (head[0][used], head[1][used], inv.reshape(-1, 3), head[3][used], head[4][used])
    # the ghutra in the library's own pieces, its sheet painted from the near one
    kef, band = c['parts']['keffiyeh'], c['band']; f0, w0 = weld(kef['P']); X = clear(folds(cloth_shape(kef['P'][f0])), w0[kef['T']], *c['under'])[w0]; X[np.unique(kef['T'][band])] = kef['P'][np.unique(kef['T'][band])]; first, wi = weld(X); ok = np.array([len(set(t)) == 3 for t in wi[kef['T']]]); NX = normals(X[first], wi[kef['T']][ok])[wi]; Pc, Tc, Uc, ao = c['cloth']; s, uc, tc = corners(Tc, Uc); col = WHITE * np.power(ao[:, None], [.80, .74, .68]); pic = enc(np.nan_to_num(paint((512, 512), uc, tc, col[s])[0], nan=.6)); bu, bt = np.unique(kef['T'][band], return_inverse=True); ring = paint((512, 512), kef['U'][bu] % 1, bt.reshape(-1, 3), np.ones(len(bu)))[0][..., 0]; yy = np.mgrid[0:512, 0:512][0]; r = ~np.isnan(ring); y0, y1 = np.nonzero(r.any(1))[0][[0, -1]]; t = (yy - y0) / (y1 - y0) * 2 % 1; pic = np.where(r[..., None], (.05 + .10 * np.sin(np.pi * t))[..., None], pic)
    body = c['parts']['dressed']; mats = [flat('host_body', c['sheet'].resize((512, 512), Image.LANCZOS), 82), flat('host_keffiyeh', to8(pic), 82), flat('host_head', im, 88)]
    S.mesh('host', [S.prim(body['P'], body['N'], body['T'], body['W'], mats[0], body['U']), S.prim(X, NX, kef['T'], kef['W'], mats[1], kef['U']), S.prim(*head[:4], mats[2], head[4])]); S.save(c['A'].out + '/Yousef_far.glb')
