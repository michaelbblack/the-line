// How a person stands and looks: breath, weight, eyes, head, a hand. `createLife` decides, once a frame, where everything is going;
// `applyLife` puts it on a figure. Near and far figure get the same pose from the same numbers, so they can change places.
import * as THREE from 'three';
import { FACES } from './host-face.js';

const { PI, sin, cos, atan2, hypot, exp, abs, max } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => atan2(sin(a), cos(a)), ease = (dt, r) => 1 - exp(-dt * r);
const NECK_YAW = 1.05, NECK_UP = .38, EYE_YAW = .5, EYE_UP = .3;      // as far as neck and eyes go, in radians

/** home: the way he faces when nobody is there (0 is +z). r: random source (core/rng.js). eye: height of the eyes. */
export function createLife({ home, r, eye = 1.65, sights = [] }) {
  const S = { time: r() * 2.7, yaw: home, head: 0, nod: 0, tilt: 0, eyeYaw: 0, eyeUp: 0, near: 0, lean: 0, leanZ: 0, breath: 0, point: 0, pointYaw: home, hand: 0, beat: 0, weights: {}, seen: 9 };
  let turn = 0, look = null, lookT = 0, jump = 0, jx = 0, jy = 0, away = r.range(4, 8), awayT = 0, ax = 0, ay = 0, blink = r.range(1, 3), lid = 0, nodT = -1, sizeNod = .2, face = FACES.plain, faceT = 0, twitch = 0, upT = 0, headGoal = 0;
  const shape = {};
  S.nodNow = (k = .2) => { nodT = 0; sizeNod = k; };
  /** An expression by name, for some seconds or until the next. */
  S.express = (name, secs = 0) => { face = FACES[name] || FACES.plain; faceT = secs; };
  /**
   * who: { x, y, z } of the visitor's eyes from the spot where he stands, or null. o: { talking: in conversation, speaking, mouth: shapes of this moment, point: bearing or null, mind: false while he is not to look }
   */
  S.update = (dt, who, o) => {
    S.time += dt; const t = S.time, d = who ? hypot(who.x, who.z) : 99; S.seen = d;
    const to = who ? atan2(who.x, who.z) : 0, minds = who && d < (o.talking ? 7 : 6) && abs(wrap(to - home)) < (o.talking ? 2.3 : 1.9), pointing = o.point != null;
    // the body: turns on the spot a little, slowly, and only when the neck alone would have to work
    const goal = pointing ? home + clamp(wrap(o.point - home) * .72, -1.3, 1.3) : minds ? home + clamp(wrap(to - home), -1, 1) * (o.talking ? 1 : .55) : home;
    const off = wrap(goal - S.yaw); if (abs(off) > (o.talking || pointing ? .12 : .35)) turn = 1; if (abs(off) < .02) turn = 0; upT += ((turn ? clamp(off * 2.4, -1, 1) : 0) - upT) * ease(dt, 4); S.yaw += upT * .95 * dt;
    // where the eyes want to go
    let wantYaw, wantUp;
    lookT -= dt; away -= dt; awayT -= dt;
    if (pointing && o.pointT < 1.9) { wantYaw = wrap(o.point - S.yaw); wantUp = -.02; }
    else if (minds) {
      if ((jump -= dt) < 0) { const q = .03 / max(.7, d); jump = r.range(.35, o.speaking ? 1.3 : 2.1); const k = r(); jx = (k < .42 ? -1 : k < .84 ? 1 : 0) * q + r.range(-.25, .25) * q; jy = (k < .84 ? 0 : -1.9 * q) + r.range(-.2, .2) * q; }      // one eye, the other, the mouth
      if (away < 0) { awayT = r.range(.5, 1.2); away = awayT + (o.speaking ? r.range(3, 7) : r.range(5, 11)); ax = r.pick([-1, 1]) * r.range(.16, .34); ay = r.range(-.16, .1); }
      wantYaw = wrap(to - S.yaw) + jx; wantUp = atan2(who.y - eye, d) + jy; if (awayT > 0) { wantYaw += ax; wantUp += ay; }
    } else {
      if (lookT < 0 || !look) { lookT = r.range(2.5, 7.5); look = sights.length && r.chance(.75) ? r.pick(sights) : [home + r.range(-.8, .8), r.range(-.08, .06)]; }
      wantYaw = wrap(look[0] - S.yaw); wantUp = look[1];
    }
    wantYaw = clamp(wantYaw, -NECK_YAW - EYE_YAW, NECK_YAW + EYE_YAW); wantUp = clamp(wantUp, -.6, .55);
    // the head follows late and not all the way; while he only glances aside it stays nearly where it was
    const glance = minds && awayT > 0 ? .25 : 1, share = pointing ? .92 : .86; headGoal = clamp((wantYaw - (minds && awayT > 0 ? ax * (1 - glance) : 0)) * share, -NECK_YAW, NECK_YAW);
    S.head += (headGoal - S.head) * ease(dt, 4.2); S.up = (S.up || 0) + (clamp(wantUp * .7, -NECK_UP, NECK_UP) - (S.up || 0)) * ease(dt, 4.2);
    const ey = clamp(wantYaw - S.head, -EYE_YAW, EYE_YAW), eu = clamp(wantUp - S.up, -EYE_UP, EYE_UP), leap = abs(ey - S.eyeYaw) + abs(eu - S.eyeUp);
    if (leap > .28 && blink > .25 && r.chance(.5)) blink = 0; S.eyeYaw += (ey - S.eyeYaw) * ease(dt, 32); S.eyeUp += (eu - S.eyeUp) * ease(dt, 32); S.near = minds ? atan2(.031, max(.5, d)) : 0;
    // nods, tilt, breath, weight
    if (nodT >= 0) { nodT += dt / .75; if (nodT > 1) nodT = -1; } S.nod = nodT < 0 ? 0 : -sin(PI * nodT) * sizeNod * (1 - .25 * nodT);
    if (o.speaking) S.nod += -.022 * (1 + sin(t * 3.1)) * (.5 + .5 * sin(t * 1.3 + 1)); S.tilt += ((o.tilt || 0) + .03 * sin(t * .37 + 2) - S.tilt) * ease(dt, 2);
    S.breath = sin(t * 2 * PI / (o.speaking ? 3.1 : 4.3)); S.lean = sin(t * .23) * .6 + sin(t * .41 + 1.3) * .4; S.leanZ = sin(t * .19 + 2.1);
    S.point += ((pointing ? 1 : 0) - S.point) * ease(dt, pointing ? 3.4 : 2.6); if (pointing) S.pointYaw = o.point; S.hand += ((o.hand || 0) - S.hand) * ease(dt, 3.2); S.beat = sin(t * 2.6) * .6 + sin(t * 4.3 + .7) * .4;
    // the lids
    blink -= dt; if (blink < 0) { lid += dt / .19; if (lid >= 1) { lid = 0; blink = r.chance(.14) ? .09 : o.speaking ? r.range(1.3, 4) : r.range(2, 6.2); } } const shut = lid ? (lid < .35 ? lid / .35 : 1 - (lid - .35) / .65) : 0, low = clamp(-(S.eyeUp) * .9, 0, .3);
    // the face: an expression comes slowly and goes more slowly, the mouth is quick
    if (faceT > 0 && (faceT -= dt) <= 0) face = FACES.plain; if ((twitch -= dt) < 0) { twitch = r.range(2, 6); S.brow = r.chance(.5) ? r.range(.05, .22) : 0; }
    for (const k in shape) shape[k] = 0; for (const k in face) shape[k] = face[k] * (o.speaking && (k === 'smile' || k === 'smirk' || k === 'lipsClosed') ? .78 : 1); shape.browOuterUp = (shape.browOuterUp || 0) + (o.speaking ? S.brow || 0 : 0); if (o.mouth) for (const k in o.mouth) shape[k] = max(shape[k] || 0, o.mouth[k]);
    const w = S.weights; for (const k in shape) { const q = w[k] || 0; w[k] = q + (shape[k] - q) * ease(dt, k.startsWith('viseme') || k === 'jawOpen' ? 20 : shape[k] > q ? 5 : 2.6); }
    w.blinkLeft = w.blinkRight = max(shut, low); w.wide = (w.wide || 0) + (clamp(S.eyeUp * 3.5 + S.up * .9, 0, .9) - (w.wide || 0)) * ease(dt, 9); w.squint = (w.squint || 0) * (1 - w.wide * .6);      // the lids go up with the gaze as well as down
  };
  return S;
}

const Q = () => new THREE.Quaternion(), V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), qa = Q(), qb = Q(), qc = Q(), qi = Q(), qd = Q(), f = V(), n = V(), a = V(), b = V(), c = V(), dir = V(), side = V();
const TOUCHED = ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LEye', 'REye', 'R UpperArm', 'R Forearm', 'R Hand', ...[1, 2, 3, 4].flatMap(k => ['R Finger' + k, 'R Finger' + k + '1'])];
const FINGERS = [1, 2, 3, 4].map(k => ['R Finger' + k, 'R Finger' + k + '1', 'R Finger' + k + '2', (k - 2.5) * .05]), palm = new THREE.Vector3(), line = new THREE.Vector3();

/** Turn a bone by a rotation given in the world, whatever its own axes are. */
function turn(bone, q) { bone.parent.getWorldQuaternion(qb); qc.copy(qb).invert().multiply(q).multiply(qb); bone.quaternion.premultiply(qc); }
/** Swing a bone so that the next joint lies in direction `to`, by share w. */
function swing(bone, next, to, w) { if (w < .002) return; bone.getWorldPosition(a); next.getWorldPosition(b); b.sub(a).normalize(); qa.setFromUnitVectors(b, c.copy(to).normalize()); qd.slerpQuaternions(qi, qa, w); turn(bone, qd); }

export function rigOf(fig, clip) {
  const mixer = new THREE.AnimationMixer(fig.root); mixer.clipAction(clip).play(); fig.rig = { mixer, kept: TOUCHED.map(k => [fig.bones[k], fig.bones[k].quaternion.clone()]) }; return fig;
}
/** x, y, z: where the soles stand, in the coordinates of the picture. */
export function applyLife(fig, S, x, y, z) {
  const B = fig.bones, { mixer, kept } = fig.rig, root = fig.root; root.position.set(x, y - fig.foot, z); root.rotation.set(S.leanZ * .004, S.yaw, S.lean * .007, 'YXZ');
  for (const [o, q] of kept) o.quaternion.copy(q); mixer.setTime(S.time * .62); for (const [o, q] of kept) q.copy(o.quaternion);      // the mixer writes only what has changed, so it must find its own values again
  f.set(sin(S.yaw), 0, cos(S.yaw)); n.set(-f.z, 0, f.x);      // ahead, and the axis that lifts the gaze
  turn(B.Spine, qa.setFromAxisAngle(f, -S.lean * .012)); turn(B.Spine1, qa.setFromAxisAngle(n, S.breath * .006)); turn(B.Spine2, qa.setFromAxisAngle(n, S.breath * .008));
  const hy = S.head, hp = S.up + S.nod; turn(B.Neck, qa.setFromAxisAngle(n, hp * .35 - S.breath * .008)); turn(B.Neck, qa.setFromAxisAngle(UP, hy * .38));
  dir.copy(n).applyAxisAngle(UP, hy); turn(B.Head, qa.setFromAxisAngle(UP, hy * .62)); turn(B.Head, qa.setFromAxisAngle(dir, hp * .65)); side.copy(f).applyAxisAngle(UP, hy); turn(B.Head, qa.setFromAxisAngle(side, S.tilt));
  for (const [k, s] of [['LEye', -1], ['REye', 1]]) { turn(B[k], qa.setFromAxisAngle(dir, S.eyeUp)); turn(B[k], qa.setFromAxisAngle(UP, S.eyeYaw + s * S.near)); }
  // the right hand: shown open beside the words, or the whole arm towards a place
  const P = S.point, H = clamp(S.hand * 2.2, 0, 1) * (1 - P); if (P > .002 || H > .002) {
    const A = B['R UpperArm'], E = B['R Forearm'], W = B['R Hand'], F = B['R Finger2'];
    if (H > .002) { dir.copy(f).multiplyScalar(.30 + .05 * S.beat).addScaledVector(UP, -.93).addScaledVector(n, .22); swing(A, E, dir, H); dir.copy(f).multiplyScalar(.86).addScaledVector(UP, .10 + .30 * S.hand + .12 * S.beat).addScaledVector(n, .22 + .1 * S.beat); swing(E, W, dir, H); dir.y += .05; swing(W, F, dir, H);
      // the palm turns up and a little to the visitor, a third of it in the forearm; the fingers open
      const thumbwards = () => B['R Finger1'].getWorldPosition(a).sub(B['R Finger4'].getWorldPosition(b)); line.copy(dir).normalize();
      for (const [bone, part] of [[E, .35], [W, 1]]) { palm.crossVectors(thumbwards(), line).normalize(); c.copy(UP).addScaledVector(f, .35).addScaledVector(n, -.25).addScaledVector(line, -c.dot(line)).normalize(); const k = atan2(side.crossVectors(palm, c).dot(line), palm.dot(c)); turn(bone, qa.setFromAxisAngle(line, k * part * H)); }
      palm.crossVectors(thumbwards(), line).normalize(); for (const [k0, k1, k2, fan] of FINGERS) { dir.copy(line).addScaledVector(palm, .10).addScaledVector(n, -fan); swing(B[k0], B[k1], dir, H * .9); dir.addScaledVector(palm, .16); swing(B[k1], B[k2], dir, H * .85); } }
    if (P > .002) { const w = P * P * (3 - 2 * P); dir.set(sin(S.pointYaw), -.1, cos(S.pointYaw)); swing(A, E, dir, w); dir.y = .02; swing(E, W, dir, w * .94); dir.y = -.02; swing(W, F, dir, w * .9); }
  }
  if (fig.weights) { const { names, weights } = fig; for (const k in names) weights[names[k]] = clamp(S.weights[k] || 0, 0, 1); }
}
