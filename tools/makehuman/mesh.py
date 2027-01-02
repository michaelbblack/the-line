"""Mesh helpers of the MakeHuman build: subdivision, normals, painting into a picture, ambient light, and a small .glb reader and writer. Needs numpy and Pillow only."""
import io, json, struct
import numpy as np


def sm(a, b, t):
    """Smooth step from 0 at a to 1 at b (a may be the greater)."""
    q = np.clip((t - a) / (b - a), 0, 1)
    return q * q * (3 - 2 * q)


def unit(n): return n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12)


def tris_of(Q): return np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])


def normals(P, Q):
    """Smooth normals of a mesh of quads (or triangles), weighted by area."""
    a = P[Q]; n = np.cross(a[:, 2] - a[:, 0], a[:, -1] - a[:, 1]) if Q.shape[1] == 4 else np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0])
    o = np.zeros_like(P); np.add.at(o, Q.ravel(), np.repeat(n, Q.shape[1], 0)); return unit(o)


def catmull(Q, n):
    """One Catmull-Clark step over quads. Returns the new quads and a function that carries any values at the corners over: it is linear, so a morph's shifts go through it as they are."""
    E = np.sort(np.stack([Q, np.roll(Q, -1, 1)], -1).reshape(-1, 2), 1); e, inv, cnt = np.unique(E, axis=0, return_inverse=True, return_counts=True); inv = inv.reshape(-1, 4); m, f = len(e), len(Q)
    edge = cnt[:, None] == 1; be = e[cnt == 1]; bound = np.zeros(n, bool); bound[be.ravel()] = True; val = np.zeros(n); np.add.at(val, e.ravel(), 1); val = np.maximum(val, 1)[:, None]
    eb, ev = bound[:, None], np.zeros(n); np.add.at(ev, be.ravel(), 1)

    def go(X):
        X = np.asarray(X, float); X = X.reshape(n, -1); F = X[Q].mean(1); mid = X[e].mean(1); s = np.zeros((m, X.shape[1])); np.add.at(s, inv.ravel(), np.repeat(F, 4, 0)); ep = np.where(edge, mid, (mid * 2 + s) / 4)
        qf, r, rb = np.zeros_like(X), np.zeros_like(X), np.zeros_like(X); np.add.at(qf, Q.ravel(), np.repeat(F, 4, 0)); [np.add.at(r, e[:, k], mid) for k in (0, 1)]; [np.add.at(rb, be[:, k], X[be].mean(1)) for k in (0, 1)]
        v = np.where(eb, np.where(ev[:, None] == 2, X * .5 + rb / 4, X), (qf / val + 2 * r / val + (val - 3) * X) / val); return np.concatenate([v, ep, F])
    a = n + inv; c = n + m + np.arange(f); new = np.stack([np.stack([Q[:, k], a[:, k], c, a[:, k - 1]], 1) for k in range(4)], 1).reshape(-1, 4); return new, go


def split_corners(U):
    """The same step for values that belong to the corners of a face (its place on a picture): plain halves, so seams stay seams. U: faces x 4 x k."""
    m = (U + np.roll(U, -1, 1)) / 2; c = U.mean(1); return np.stack([np.stack([U[:, k], m[:, k], c, m[:, k - 1]], 1) for k in range(4)], 1).reshape(-1, 4, U.shape[2])


def loop(T, n):
    """One Loop step over triangles, edges of the cloth kept: new triangles and the function that carries values over."""
    E = np.sort(np.stack([T, np.roll(T, -1, 1)], -1).reshape(-1, 2), 1); opp = np.roll(T, -2, 1).reshape(-1); e, inv, cnt = np.unique(E, axis=0, return_inverse=True, return_counts=True); inv = inv.ravel(); be = e[cnt != 2]; bound = np.zeros(n, bool); bound[be.ravel()] = True; val = np.zeros(n); np.add.at(val, e[:, 0], 1); np.add.at(val, e[:, 1], 1); beta = np.where(val == 3, 3 / 16, 3 / 8 / np.maximum(val, 1))[:, None]; bc = np.zeros(n); np.add.at(bc, be.ravel(), 1)

    def go(X):
        X = np.asarray(X, float).reshape(n, -1); o = np.zeros((len(e), X.shape[1])); np.add.at(o, inv, X[opp]); mid = X[e].mean(1); ep = np.where((cnt == 2)[:, None], mid * .75 + o / 8, mid); r = np.zeros_like(X); np.add.at(r, e[:, 0], X[e[:, 1]]); np.add.at(r, e[:, 1], X[e[:, 0]]); rb = np.zeros_like(X); np.add.at(rb, be[:, 0], X[be[:, 1]]); np.add.at(rb, be[:, 1], X[be[:, 0]])
        v = np.where(bound[:, None], np.where((bc == 2)[:, None], X * .75 + rb / 8, X), X * (1 - val[:, None] * beta) + r * beta); return np.concatenate([v, ep])
    k = n + inv.reshape(-1, 3); new = np.concatenate([np.stack([T[:, 0], k[:, 0], k[:, 2]], 1), np.stack([T[:, 1], k[:, 1], k[:, 0]], 1), np.stack([T[:, 2], k[:, 2], k[:, 1]], 1), k]); return new, go


def weld(P, tol=1e-5):
    """Corners at the same place become one: (kept corner for each new one, new index of each old one)."""
    _, first, inv = np.unique(np.round(P / tol).astype(np.int64), axis=0, return_index=True, return_inverse=True); return first, inv.ravel()


def corners(T, U):
    """Splits corners wherever their place on the picture differs. T: tris x 3, U: tris x 3 x 2 -> source corner, uv, indices."""
    k = np.concatenate([T.reshape(-1, 1), np.round(U.reshape(-1, U.shape[-1]) * 32768).astype(np.int64)], 1); _, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); return T.reshape(-1)[first], U.reshape(-1, U.shape[-1])[first], inv.reshape(-1, 3)


def paint(shape, UV, T, *vals):
    """Draws values at corners into pictures (v down), a little over the edges. UV: corners x 2, T: tris x 3, vals: corners x k. Returns pictures, NaN where nothing is."""
    H, W = shape; A = np.concatenate([v.reshape(len(UV), -1) for v in vals], 1); out = np.full((H, W, A.shape[1]), np.nan, np.float32); S = np.array([W, H]); far = np.full((H, W), 9., np.float32)
    for t in T:
        p = UV[t] * S; lo = np.maximum(np.floor(p.min(0)).astype(int) - 2, 0); hi = np.minimum(np.ceil(p.max(0)).astype(int) + 3, S); d, e = p[1] - p[0], p[2] - p[0]; q = d[0] * e[1] - d[1] * e[0]
        if abs(q) < 1e-9 or (hi <= lo).any(): continue
        y, x = np.mgrid[lo[1]:hi[1], lo[0]:hi[0]]; X, Y = x + .5 - p[0][0], y + .5 - p[0][1]; b = (X * e[1] - Y * e[0]) / q; c = (d[0] * Y - d[1] * X) / q; out_by = np.maximum(np.maximum(-b, -c), b + c - 1) * np.sqrt(abs(q)); m = (out_by < 2.5) & (out_by < far[y, x]); b, c, y, x = b[m][:, None], c[m][:, None], y[m], x[m]; far[y, x] = np.maximum(out_by[m], 0); out[y, x] = A[t[0]] * (1 - b - c) + A[t[1]] * b + A[t[2]] * c
    r, i = [], 0
    for v in vals: k = v.reshape(len(UV), -1).shape[1]; r.append(out[..., i:i + k]); i += k
    return r


def sky(P, N, tri, rays=64, reach=.35, bias=.0015):
    """How much of the sky in front of each corner is open (1 = all), by rays against triangles in metres."""
    a = np.arange(rays) * 2.39996; z = np.sqrt((np.arange(rays) + .5) / rays); D = np.stack([np.sqrt(1 - z * z) * np.cos(a), np.sqrt(1 - z * z) * np.sin(a), z], 1); A, B, C = tri[:, 0].astype(np.float32), (tri[:, 1] - tri[:, 0]).astype(np.float32), (tri[:, 2] - tri[:, 0]).astype(np.float32); mid = tri.mean(1); rad = np.linalg.norm(tri - mid[:, None], axis=2).max(1); out = np.ones(len(P))
    for i in range(len(P)):
        n = N[i]; u = unit(np.cross(n, [0, 1, 0] if abs(n[1]) < .9 else [1, 0, 0])); w = np.cross(n, u); r = (D[:, :1] * u + D[:, 1:2] * w + D[:, 2:] * n).astype(np.float32); o = (P[i] + n * bias).astype(np.float32); v = mid - o; near = (np.linalg.norm(v, axis=1) < reach + rad) & (v @ n > -rad); a, b, c = A[near], B[near], C[near]
        if not len(a): continue
        h = np.cross(r[:, None], c[None]); det = (b[None] * h).sum(-1); det = np.where(np.abs(det) < 1e-12, 1e-12, det); s = o - a; bu = (s[None] * h).sum(-1) / det; q = np.cross(s, b); bv = (r[:, None] * q[None]).sum(-1) / det; t = (c * q).sum(-1)[None] / det
        hit = (bu >= 0) & (bv >= 0) & (bu + bv <= 1) & (t > 0) & (t < reach); d = np.where(hit, t, reach).min(1); out[i] = (d / reach).mean()
    return out


# ---- .glb ----
KIND = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; WIDTH = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


class Glb:
    def __init__(s, path):
        b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.j = json.loads(b[20:20 + n]); s.b = b[28 + n:]

    def get(s, i):
        a = s.j['accessors'][i]; v = s.j['bufferViews'][a['bufferView']]; t = KIND[a['componentType']]; w = WIDTH[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or w * np.dtype(t).itemsize
        x = np.stack([np.frombuffer(s.b, t, w, o + k * st) for k in range(a['count'])]) if st != w * np.dtype(t).itemsize else np.frombuffer(s.b, t, w * a['count'], o).reshape(-1, w)
        return np.maximum(x / np.iinfo(t).max, -1) if a.get('normalized') else x

    def worlds(s):
        """Where every node stands at rest."""
        N = s.j['nodes']; W = [None] * len(N); kids = {c for n in N for c in n.get('children', [])}

        def walk(i, M):
            n = N[i]; L = np.eye(4)
            if 'matrix' in n: L = np.array(n['matrix'], float).reshape(4, 4).T
            else:
                x, y, z, w = n.get('rotation', [0, 0, 0, 1]); R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]); L[:3, :3] = R * np.array(n.get('scale', [1, 1, 1])); L[:3, 3] = n.get('translation', [0, 0, 0])
            W[i] = M @ L; [walk(c, W[i]) for c in n.get('children', [])]
        [walk(i, np.eye(4)) for i in range(len(N)) if i not in kids]; return W


class Out:
    """Writes a .glb: whole numbers for places and normals, and for a morph only the corners that move."""
    def __init__(s): s.j = {'asset': {'version': '2.0', 'generator': 'tools/makehuman'}, 'accessors': [], 'bufferViews': [], 'meshes': [], 'materials': [], 'textures': [], 'images': [], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}], 'extensionsUsed': ['EXT_texture_webp', 'KHR_mesh_quantization'], 'extensionsRequired': ['EXT_texture_webp', 'KHR_mesh_quantization']}; s.b = bytearray()

    def view(s, raw, stride=None, target=None):
        while len(s.b) % 4: s.b.append(0)
        v = {'buffer': 0, 'byteOffset': len(s.b), 'byteLength': len(raw)}
        if stride: v['byteStride'] = stride
        if target: v['target'] = target
        s.b += raw; s.j['bufferViews'].append(v); return len(s.j['bufferViews']) - 1

    def attr(s, x, t, norm=False, kind=None, sparse=None, bounds=False):
        x = np.asarray(x); w = 1 if x.ndim == 1 else x.shape[1]; x = x.reshape(len(x), w)
        if norm: x = np.round(np.clip(x, -1, 1) * np.iinfo(t).max)
        x = x.astype(t); pad = -(w * x.itemsize) % 4 if kind != 'SCALAR' else 0
        code = next(k for k, v in KIND.items() if v == t); a = {'componentType': code, 'count': len(x), 'type': kind or {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4'}[w]}
        if norm: a['normalized'] = True
        if bounds: a['min'], a['max'] = x.min(0).tolist(), x.max(0).tolist()
        if sparse is not None:
            i = np.flatnonzero(sparse)
            if len(i): a['sparse'] = {'count': len(i), 'indices': {'bufferView': s.view(i.astype(np.uint16).tobytes()), 'componentType': 5123}, 'values': {'bufferView': s.view(x[i].tobytes())}}
        else:
            y = np.zeros((len(x), w + pad // x.itemsize), t); y[:, :w] = x; a['bufferView'] = s.view(y.tobytes(), y.shape[1] * x.itemsize if kind != 'SCALAR' and kind != 'MAT4' else None, 34963 if kind == 'SCALAR' else None if kind == 'MAT4' else 34962)
        s.j['accessors'].append(a); return len(s.j['accessors']) - 1

    def picture(s, im, name, q=85, sampler=0, **kw):
        f = io.BytesIO(); im.save(f, 'webp', quality=q, method=6, **kw); s.j['images'].append({'name': name, 'mimeType': 'image/webp', 'bufferView': s.view(f.getvalue())}); s.j['textures'].append({'sampler': sampler, 'extensions': {'EXT_texture_webp': {'source': len(s.j['images']) - 1}}}); print('  picture', name, im.size, len(f.getvalue()) // 1024, 'kB'); return len(s.j['textures']) - 1

    def save(s, path):
        s.j['buffers'] = [{'byteLength': len(s.b)}]; j = json.dumps({k: v for k, v in s.j.items() if v != []}, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); b = bytes(s.b) + b'\0' * (-len(s.b) % 4)
        open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(b)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(b), b'BIN\0') + b); return 28 + len(j) + len(b)
