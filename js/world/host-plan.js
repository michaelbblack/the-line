// Who can be talked to, and where they stand. Pure data. Another person is another entry here, two figures in assets/people
// (tools/makehuman; host_head and host_body are needed, hair, mouth, eyes, ghutra and agal may be absent) and a table in host-talk.js. No file may serve two entries: see host-figure.js.
import { BAY } from '../config.js';
import { SQUARE, LEVEL } from './seat-plan.js';
import { YOUSEF } from './host-talk.js';

const Y = LEVEL * 100, E = Math.PI / 2;
export const HOSTS = [
  // east doors of the Governor's House, just before the last of the bollards, one of the police behind him; the Petitions Office is to his left
  { id: 'yousef', name: { en: 'Yousef', ar: 'يوسف' }, role: { en: 'Protocol officer', ar: 'المراسم' }, call: 'Talk to the officer', known: 'Talk to Yousef', knownBy: 'who',
    near: 'people/Yousef.glb', far: 'people/Yousef_far.glb', clip: 'm_idle', bay: SQUARE, level: LEVEL, side: -1, X: SQUARE * BAY + 46.75, y: Y, z: -39.7, yaw: -.06,
    point: E - .03, sights: [[E * .8, 0], [-E * .8, 0], [0, .1], [.3, -.05], [-.45, .02]],      // along the boulevard both ways, the mosque, the square
    guard: [{ x: [32, 52], z: 39.4 }, { x: [-52, -32], z: 39.4 }],      // from the bollards to the doors, both wings: nobody strolls there
    eye: 1.65, sex: 'man', voice: { en: { pitch: .86, rate: .95 }, ar: { pitch: .86, rate: .9 } }, talk: YOUSEF },
];
export const views = [{ id: 'seat-officer', group: 'The Seat', name: 'The officer at the door', note: 'Yousef, before the Governor\'s House. Walk up to him and press E to talk', X: SQUARE * BAY + 46.3, y: Y, z: -35.1, yaw: -84, pitch: 1, hour: 15.8 }];
