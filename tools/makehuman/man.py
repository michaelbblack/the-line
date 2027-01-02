"""The shape of a man from MakeHuman's own parts: base mesh, targets, pose units, and the small meshes (eyes, teeth, tongue, lashes) that follow it."""
import json
import numpy as np


class Man:
    def __init__(s, data, macro, detail):
        s.D = data + '/'; s.T = np.load(s.D + 'targets.npz'); B = s.B = np.load(s.D + '3dobjs/base.npz'); s.V = B['coord'].astype(float).copy(); names = b''.join(B['fgstr']).decode(); ix = list(B['fgidx']) + [len(names)]; s.groups = [names[ix[i]:ix[i + 1]] for i in range(len(ix) - 1)]
        for n, w in macro.items(): s.add('macrodetails/' + n, w)
        for n, w in detail.items():
            for m in ([n.replace('*', 'l'), n.replace('*', 'r')] if '*' in n else [n]): s.add(m, w)
        r = json.load(open(s.D + 'rigs/default.mhskel')); s.joints = r['joints']; s.rig = r['bones']; s.weights = json.load(open(s.D + 'rigs/default_weights.mhw'))['weights']; s.read_units()

    def add(s, n, w):
        k = 'targets/' + n; v = s.T[k + '.vector']; s.V[s.T[k + '.index']] += w * v.astype(float) * (1e-3 if v.dtype.kind == 'i' else 1)

    def faces(s, g): m = s.B['group'] == s.groups.index(g); return s.B['fvert'][m].astype(int), s.B['texco'][s.B['fuvs'][m]].astype(float)
    def centre(s, g): return s.V[np.unique(s.faces(g)[0])].mean(0)
    def joint(s, j): return s.V[s.joints[j]].mean(0)

    def read_units(s):
        """Pose units: one turn per face bone for every unit, about axes that stand z up in the file."""
        names = json.load(open(s.D + 'poseunits/face-poseunits.json'))['framemapping']; ch, stack, name = [], [], None; lines = open(s.D + 'poseunits/face-poseunits.bvh').read().split('\n'); m = lines.index('MOTION')
        for l in lines[:m]:
            w = l.split()
            if not w: continue
            if w[0] in ('ROOT', 'JOINT'): name = w[1]
            elif w[0] == 'CHANNELS': ch += [(name, c) for c in w[2:]]
        rows = np.array([[float(x) for x in l.split()] for l in lines[m + 3:] if l.strip()]); C = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float); s.units = {}

        def turn(a, t): c, q = np.cos(t), np.sin(t); return np.array({'X': [[1, 0, 0], [0, c, -q], [0, q, c]], 'Y': [[c, 0, q], [0, 1, 0], [-q, 0, c]], 'Z': [[c, -q, 0], [q, c, 0], [0, 0, 1]]}[a])
        for f, n in enumerate(names):
            R = {}
            for (b, c), v in zip(ch, rows[f]):
                if c.endswith('rotation'): R[b] = R.get(b, np.eye(3)) @ turn(c[0], np.radians(v))
            s.units[n] = {b: C @ M @ C.T for b, M in R.items()}
        rest = s.units[names[0]]
        for n in names[1:]: s.units[n] = {b: M @ rest[b].T for b, M in s.units[n].items() if not np.allclose(M, rest[b], atol=1e-5)}

    def pose(s, units):
        """Shift of every corner under a mix of pose units {name: weight}."""
        rot = {}
        for u, w in units.items():
            for b, M in s.units[u].items():      # a part of a turn: about the same axis, by a part of the angle
                a = np.arccos(np.clip((np.trace(M) - 1) / 2, -1, 1)); ax = np.array([M[2, 1] - M[1, 2], M[0, 2] - M[2, 0], M[1, 0] - M[0, 1]]); l = np.linalg.norm(ax)
                if l > 1e-9: rot[b] = rot.get(b, np.zeros(3)) + ax / l * a * w
        G = {}

        def world(b):
            if b in G: return G[b]
            h = s.joint(s.rig[b]['head']); p = s.rig[b]['parent']; P = world(p) if p else np.eye(4); v = rot.get(b, np.zeros(3)); a = np.linalg.norm(v); K = np.zeros((3, 3))
            if a > 1e-9: x, y, z = v / a; K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
            R = np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K; M = np.eye(4); M[:3, :3] = R; M[:3, 3] = h - R @ h; G[b] = P @ M; return G[b]
        d = np.zeros_like(s.V); tot = np.zeros(len(s.V)); head = world('head')
        for b, iw in s.weights.items():
            if b not in s.rig or not iw: continue
            M = np.linalg.inv(head) @ world(b); i = np.array([q[0] for q in iw]); w = np.array([q[1] for q in iw]); tot[i] += w
            if not np.allclose(M, np.eye(4)): d[i] += w[:, None] * (s.V[i] @ M[:3, :3].T + M[:3, 3] - s.V[i])
        return d / np.maximum(tot, 1e-9)[:, None]

    def small(s, path, V=None):
        """A small mesh that follows the body: (places, quads, uv per corner of each quad)."""
        V = s.V if V is None else V; z = np.load(s.D + path + '.npz'); sc = np.ones(3); O = []; on = False
        for l in open(s.D + path + '.mhclo'):
            w = l.split()
            if not w or w[0] == '#': continue
            if w[0] in ('x_scale', 'y_scale', 'z_scale'): k = 'xyz'.index(w[0][0]); sc[k] = abs(s.V[int(w[1])][k] - s.V[int(w[2])][k]) / float(w[3])
            elif w[0] == 'verts': on = True
            elif on and w[0].lstrip('-').isdigit(): i = [int(q) for q in w[:3]] if len(w) > 1 else [int(w[0])] * 3; c = [float(q) for q in w[3:9]] if len(w) > 1 else [1, 0, 0, 0, 0, 0]; O.append(i + c)
            elif on: on = False
        O = np.array(O); i = O[:, :3].astype(int); return (V[i] * O[:, 3:6, None]).sum(1) + O[:, 6:9] * sc, z['fvert'].astype(int), z['texco'][z['fuvs']].astype(float)
