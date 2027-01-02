"""Yousef, the protocol officer before the Governor's House: a head from MakeHuman on a body from Rocketbox. See README.md beside this file.
  python3 build.py --mh <makehuman/data> --rocketbox <clone of microsoft-rocketbox> [--out assets/people] [--debug folder]
Lengths of the head are MakeHuman's (decimetres, y up, face to +z) until place() brings them to where the eyes of the body are, in metres."""
import argparse, os
import numpy as np
from PIL import Image, ImageFilter
from mesh import *
from man import Man

here = os.path.dirname(os.path.abspath(__file__)); ap = argparse.ArgumentParser(); ap.add_argument('--mh', required=True); ap.add_argument('--rocketbox', required=True); ap.add_argument('--out', default=here + '/../../assets/people'); ap.add_argument('--people', default=here + '/../../assets/people'); ap.add_argument('--debug'); ap.add_argument('--clay', action='store_true'); A = ap.parse_args(); rng = np.random.default_rng(45)

# ---- who he is: shares of MakeHuman's targets ----
MACRO = {'caucasian-male-young': .42, 'caucasian-male-old': .28, 'african-male-young': .09, 'african-male-old': .07, 'asian-male-young': .08, 'asian-male-old': .06, 'universal-male-young-averagemuscle-averageweight': .52, 'universal-male-old-averagemuscle-averageweight': .30, 'universal-male-old-averagemuscle-maxweight': .18}
FACE = {'nose/nose-hump-incr': .28, 'nose/nose-scale-depth-decr': .10, 'nose/nose-scale-vert-incr': .04, 'nose/nose-point-up': .10, 'nose/nose-width2-incr': .25, 'nose/nose-width3-incr': .12, 'nose/nose-point-width-incr': .4, 'nose/nose-volume-incr': .2, 'nose/nose-nostrils-angle-down': .2,
        'eyebrows/eyebrows-trans-forward': .35, 'eyebrows/eyebrows-trans-up': .30, 'forehead/forehead-trans-backward': .25, 'head/head-age-incr': .08, 'head/head-rectangular': .35, 'head/head-oval': .2, 'head/head-fat-incr': .30,
        'chin/chin-width-incr': .25, 'chin/chin-prominent-incr': .4, 'chin/chin-height-incr': .05, 'chin/chin-jaw-drop-incr': .05, 'neck/neck-double-incr': .25, 'mouth/mouth-laugh-lines-in': .45, 'mouth/mouth-scale-horiz-incr': .3, 'mouth/mouth-lowerlip-volume-incr': .1, 'mouth/mouth-upperlip-volume-decr': .15, 'mouth/mouth-philtrum-volume-incr': .1, 'mouth/mouth-angles-up': .12,
        'eyes/*-eye-scale-decr': .30, 'eyes/*-eye-bag-incr': .30, 'eyes/*-eye-bag-out': .2, 'eyes/*-eye-eyefold-down': .18, 'eyes/*-eye-corner1-down': .18, 'eyes/*-eye-push1-in': .2, 'eyes/*-eye-height2-decr': .12, 'cheek/*-cheek-bones-incr': .25, 'cheek/*-cheek-volume-incr': .15, 'cheek/*-cheek-trans-down': .15,
        # no face is the same on both sides
        'asym/asym-brown-1-l': .30, 'asym/asym-eye-4-r': .25, 'asym/asym-eye-7-l': .22, 'asym/asym-nose-1-r': .30, 'asym/asym-nose-4-l': .25, 'asym/asym-mouth-1-l': .30, 'asym/asym-jaw-1-r': .35, 'asym/asym-cheek-1-l': .30, 'asym/asym-temple-2-r': .2, 'mouth/mouth-trans-out': .05}
TWO = lambda n, w: {'Left' + n: w, 'Right' + n: w}; SIDES = lambda n, w: {'MouthLeft' + n: w, 'MouthRight' + n: w}
# what his face can do: mixes of MakeHuman's face pose units
MORPHS = {
    'blinkLeft': {'LeftUpperLidClosed': 1.0, 'LeftLowerLidUp': .16}, 'blinkRight': {'RightUpperLidClosed': 1.0, 'RightLowerLidUp': .16},
    'squint': {**TWO('LowerLidUp', .75), **TWO('UpperLidClosed', .18), **TWO('CheekUp', .7)}, 'wide': TWO('UpperLidOpen', .5),
    'browInnerUp': TWO('InnerBrowUp', .7), 'browOuterUp': {**TWO('OuterBrowUp', .7), **TWO('InnerBrowUp', .2)}, 'browDown': {**TWO('BrowDown', 1), 'NoseWrinkler': .25},
    'smile': {**SIDES('PullUp', 1.05), **SIDES('PullSide', .7), **TWO('CheekUp', 1.1), 'NasolabialDeepener': .7, **TWO('LowerLidUp', .4)}, 'smirk': {'MouthLeftPullUp': 1.1, 'MouthLeftPullSide': .7, 'MouthRightPullSide': .2, 'LeftCheekUp': .8, 'RightCheekUp': .2, 'LeftLowerLidUp': .4, 'RightLowerLidUp': .15, 'NasolabialDeepener': .4},
    'lipsClosed': {'lowerLipUp': .35, 'lowerLipBackward': .5, 'UpperLipBackward': .5}, 'jawOpen': {'JawDrop': 1, 'UpperLipUp': .3},
    'viseme_aa': {'JawDrop': .62, 'lowerLipDown': .25, 'UpperLipUp': .6}, 'viseme_E': {'JawDrop': .30, **SIDES('PullSide', .40), 'lowerLipDown': .25, 'UpperLipUp': .6}, 'viseme_I': {'JawDrop': .14, **SIDES('PullSide', .6), 'lowerLipDown': .30, 'UpperLipUp': .6},
    'viseme_O': {'JawDrop': .45, 'LipsKiss': .75, 'lowerLipForward': .35, 'UpperLipForward': .35}, 'viseme_U': {'JawDrop': .16, 'LipsKiss': 1.1, 'lowerLipForward': .6, 'UpperLipForward': .6},
    'viseme_PP': {'lowerLipUp': .55, 'lowerLipBackward': .7, 'UpperLipBackward': .6}, 'viseme_FF': {'JawDrop': .05, 'lowerLipUp': .55, 'lowerLipBackward': 1.0, 'UpperLipUp': .55}, 'viseme_TH': {'JawDrop': .22, 'TongueOut': .30, 'lowerLipDown': .15, 'UpperLipUp': .25}, 'viseme_SS': {'JawDrop': .08, **SIDES('PullSide', .30), 'lowerLipDown': .40, 'UpperLipUp': .45},
}
REST = {'lowerLipUp': .22, 'UpperLipForward': .08, **TWO('InnerBrowUp', .30), **TWO('OuterBrowUp', .25), **SIDES('PullUp', .10), **SIDES('PullSide', .05), **TWO('LowerLidUp', .06), **TWO('UpperLidOpen', .16)}      # at rest: lips closed, a friendly look
m = Man(A.mh, MACRO, FACE); m.V += m.pose(REST); V = m.V; eyeL, eyeR = m.joint('eye.L____head'), m.joint('eye.R____head'); mid = (eyeL + eyeR) / 2; still = sm(.47, .27, V[:, 1:2] - mid[1]); shifts = {n: m.pose(u) * still for n, u in MORPHS.items()}      # what lies under the cloth keeps still

# ---- the body he stands on ----
BODY = 'Male_Adult_19'; g = Glb(f'{A.people}/{BODY}.glb'); W = g.worlds(); sk = g.j['skins'][0]; names = [g.j['nodes'][i]['name'] for i in sk['joints']]; J = np.stack([W[i] for i in sk['joints']]); inv = g.get(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); S0 = J @ inv; bone = names.index
at = lambda n: J[bone(n)][:3, 3]


def part(p):
    """One part of the body at rest, in metres, standing, face to +z."""
    a = p['attributes']; w = g.get(a['WEIGHTS_0']).astype(float); w /= w.sum(1, keepdims=True); j = g.get(a['JOINTS_0']).astype(int); M = (S0[j] * w[..., None, None]).sum(1); P = g.get(a['POSITION']).astype(float); N = g.get(a['NORMAL']).astype(float)
    full = np.zeros((len(P), len(names))); np.put_along_axis(full, j, 0, 1); [np.add.at(full, (np.arange(len(P)), j[:, k]), w[:, k]) for k in range(4)]
    return {'P': (M[:, :3, :3] @ P[..., None])[..., 0] + M[:, :3, 3], 'N': unit((M[:, :3, :3] @ N[..., None])[..., 0]), 'U': g.get(a['TEXCOORD_0']).astype(float), 'W': full, 'T': g.get(p['indices']).reshape(-1, 3).astype(int)}


def yoke(B, cols=14, rows=5):
    """The library leaves the thobe open where its own head cloth hides it, from the collar over the shoulders. Ours hangs wider, so that part is made here: cloth between the edge of the hole and the neck."""
    P, U, W = B['P'], B['U'], B['W']; first, w = weld(P); T = w[B['T']]; E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); S = {tuple(e) for e in E.tolist()}; go = {b: a for a, b in S if (b, a) not in S and a != b}
    k = next(i for i in go if P[first[i], 1] > 1.55); ring = [k]
    while go[ring[-1]] != k: ring.append(go[ring[-1]])
    ring = first[np.array(ring)]; Q = P[ring]; add = [[], [], []]; tris = []; n0 = len(P)

    def put(p, u, wt): [a.append(v) for a, v in zip(add, (p, u, wt))]; return n0 + len(add[0]) - 1

    def along(ids, t): q = P[ids]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; return s / s[-1]
    def at_t(ids, s, t, X): return np.stack([np.interp(t, s, X[ids][:, c]) for c in range(X.shape[1])], -1)
    for side in (1, -1):
        r = np.arange(len(ring)); low = r[np.argmin(np.hypot(Q[:, 0] - side * .120, Q[:, 1] - 1.296))]; far_ = r[np.argmin(np.linalg.norm(Q - [side * .217, 1.477, -.023], axis=1))]; back = r[np.argmin(np.linalg.norm(Q - [0, 1.325, -.133], axis=1))]; top = r[np.argmin(np.linalg.norm(Q - [side * .072, 1.53, .021], axis=1))]
        def walk(a, b):
            n = len(ring); f = [(a + i) % n for i in range((b - a) % n + 1)]; g = [(a - i) % n for i in range((a - b) % n + 1)]; return ring[f if len(f) < len(g) else g]
        edge, o1, o2 = walk(low, top), walk(low, far_), walk(far_, back); se, s1, s2 = along(edge, 0), along(o1, 0), along(o2, 0)
        # inner line: up the edge of the front, then round the neck behind; outer line: the shoulder seam, then the back. Both reach their corner at .5
        ue = U[edge]; out = np.sign(ue[:, 0].mean() - .5) * .012; grid = []; tip = P[edge[-1]]; c = np.array([0, tip[2] - .058]); a0 = np.arctan2(tip[0], tip[2] - c[1]); R = np.hypot(tip[0], tip[2] - c[1])
        for i, t in enumerate(np.r_[np.linspace(0, .5, cols), np.linspace(.5, 1, cols)[1:]]):
            if t <= .5: pi, wi, ui = at_t(edge, se, 2 * t, P), at_t(edge, se, 2 * t, W), at_t(edge, se, 2 * t, U); po, wo = at_t(o1, s1, 2 * t, P), at_t(o1, s1, 2 * t, W)
            else: q = 2 * t - 1; a = a0 + (side * np.pi - a0) * q; pi = np.array([np.sin(a) * R, tip[1] + .010 * np.sin(np.pi * q / 2), c[1] + np.cos(a) * R]); wi, ui = W[edge[-1]], U[edge[-1]]; po, wo = at_t(o2, s2, q, P), at_t(o2, s2, q, W)
            d = np.linalg.norm(po - pi); n = unit(np.array([(pi + po)[0] * .6, 1.2 * min(1, t * 2), .9 - 1.5 * t])); grid.append([put(pi + (po - pi) * f + n * (d * .10 * np.sin(np.pi * f) - .005 * (f < 0 or f > 1)), ui + [out * (i > 0), 0], wi * (1 - f) + wo * f) for f in np.linspace(-.07, 1.05, rows + 2)])      # its edges go under the old cloth, so that no slit can open between the two
        g = np.array(grid); q = np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 4); tris.append(tris_of(q if side < 0 else q[:, ::-1]))
        band = np.array([[put(np.array([np.sin(a) * (R - .0015 - .004 * f), 1.522 + (.033 + .016 * np.sin(np.pi * q / 2)) * f, c[1] + np.cos(a) * (R - .0015 - .004 * f)]), U[edge[-1]] + [out, 0], W[edge[-1]]) for f in (0, .5, .94, 1)] for q in np.linspace(-.03, 1, cols) for a in [a0 + (side * np.pi - a0) * q]])      # the collar goes on round the neck
        q = np.stack([band[:-1, :-1], band[1:, :-1], band[1:, 1:], band[:-1, 1:]], -1).reshape(-1, 4); tris.append(tris_of(q if side > 0 else q[:, ::-1]))
    tris = np.concatenate(tris); X = np.r_[P, np.array(add[0])]; f = np.cross(X[tris[:, 1]] - X[tris[:, 0]], X[tris[:, 2]] - X[tris[:, 0]]); tris = tris[np.linalg.norm(f, axis=1) > 1e-9]; N = normals(X[:n0], B['T']); return {'P': X, 'U': np.r_[U, np.array(add[1])], 'W': np.r_[W, np.array(add[2])], 'T': np.r_[B['T'], tris], 'N': np.r_[B['N'], normals(X, tris)[n0:]]}


parts = {g.j['materials'][p['material']]['name'].split('_', 1)[1]: part(p) for p in g.j['meshes'][0]['primitives']}; parts['dressed'] = yoke(parts['body']); eW = (at('Bip01 LEye') + at('Bip01 REye')) / 2; K = .1 * 1.04
place = lambda P: eW + [0, 0, .004] + (P - mid) * K
headBone, neckBone = bone('Bip01 Head'), bone('Bip01 Neck')
old = parts['head']; oldW = old['W'].copy(); face = [i for i, n in enumerate(names) if i not in (headBone, neckBone) and 0 < oldW[:, i].max() and 'Spine' not in n and 'Clav' not in n]; oldW[:, headBone] += oldW[:, face].sum(1); oldW[:, face] = 0
print('body', {k: len(v['T']) for k, v in parts.items()}, 'eyes', eW.round(3), 'apart', np.linalg.norm(at('Bip01 LEye') - at('Bip01 REye')).round(4), 'his', np.linalg.norm(eyeL - eyeR) * K)


def like_old(P):
    """How neck and head share a corner: as on the head that was here before."""
    o = np.zeros((len(P), len(names)))
    for i in range(0, len(P), 512): d = ((P[i:i + 512, None] - old['P'][None]) ** 2).sum(-1); k = np.argsort(d, 1)[:, :4]; w = 1 / (np.take_along_axis(d, k, 1) + 1e-6); o[i:i + 512] = (oldW[k] * (w / w.sum(1, keepdims=True))[..., None]).sum(1)
    return o


# ---- the head: what the cloth leaves to be seen, and a little more ----
F, U = m.faces('body'); c = V[F].mean(1) - mid; N0 = m.joint('neck01____head') - mid; par = {}
isl = (U.mean(1)[:, 0] > .6) & (U.mean(1)[:, 1] > .13)      # the piece of the picture with face, neck and scalp; what else lies near the mouth is its inside
torso = (U.mean(1)[:, 0] < .5) & (U.mean(1)[:, 1] > .5) & (c[:, 1] > N0[1] - .78) & (np.hypot(c[:, 0], c[:, 2] - N0[2] - .1) < np.where(c[:, 1] < N0[1] - .3, .92, 1.3)); keep = (isl | torso) & (c[:, 1] > N0[1] - .78) & (c[:, 1] < .60) & (np.abs(c[:, 0]) < np.where(c[:, 1] < N0[1], .95, 1.0)) & (c[:, 2] > np.where(c[:, 1] > -.45, -1.05, -2)); inside = ~isl & ~torso & (c[:, 1] > -1.35) & (c[:, 1] < 0) & (c[:, 2] > -.95) & (np.abs(c[:, 0]) < .5)
Fh, Uh = np.concatenate([F[keep], F[inside]]), np.concatenate([U[keep], U[inside]]); inn = np.r_[np.where(torso[keep], 2, 0), np.ones(inside.sum(), int)]; used, q = np.unique(Fh, return_inverse=True); Q0 = q.reshape(-1, 4); Q1, go = catmull(Q0, len(used))
low = {'P': V[used], 'Q': Q0, 'U': Uh, 'in': inn}; P1 = go(V[used]); U1 = split_corners(Uh); in1 = np.repeat(inn, 4); D1 = {n: go(d[used]) for n, d in shifts.items()}; print('head quads', len(Q0), '->', len(Q1), 'inside the mouth', (inn == 1).sum(), 'neck', (inn == 2).sum())
ctx = dict(A=A, m=m, mid=mid, K=K, place=place, parts=parts, at=at, bone=bone, names=names, W=W, like_old=like_old, headBone=headBone, low=low, near={'P': P1, 'Q': Q1, 'U': U1, 'in': in1, 'D': D1}, shifts=shifts, MORPHS=MORPHS, rng=rng, J=J, g=g, sk=sk, eyeL=eyeL, eyeR=eyeR, eW=eW, BODY=BODY)

import near, far
scene = near.build(ctx); far.build(ctx, scene)
