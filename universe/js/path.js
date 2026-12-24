// The shot list: where the camera stands for every section of every page.
import * as THREE from '../vendor/three-0.180/three.module.min.js';
import { lerp } from './kit.js?v=09811e828a';

// Each set has its own daylight. Text colours for the same names live in style.css.
const env = (top, horizon, ground, sun, floor = 0, far = 120) => ({
  top: new THREE.Color(top), horizon: new THREE.Color(horizon), ground: new THREE.Color(ground), sun: new THREE.Color(sun), floor, far
});
export const ENV = {
  orbit:    env('#02171b', '#12585a', '#0b3f43', '#115053', -70, 190),
  vortexmc: env('#052f33', '#0f6f6c', '#0a5553', '#1f9a90', -42, 105),
  ledger:   env('#ff9a6a', '#ffd9c4', '#ffcdb2', '#fff1da'),
  cueform:  env('#0b1560', '#2a44d8', '#1c2fa6', '#4a66f5', 0, 135),
  grabbit:  env('#07071a', '#24245a', '#121233', '#34347a'),
  vidsize:  env('#061416', '#1c5250', '#0d2b2f', '#35756c', 0, 130),
  lastgig:  env('#081a25', '#8a4f55', '#2a2430', '#ffd9a0', 0, 150),
  boxcar:   env('#2a9fc4', '#c4edf3', '#7cc34a', '#fff6c8', 0, 130),
  sleeve:   env('#0c0908', '#3b2029', '#161210', '#c4607c', -4, 150)
};

// shift: slides the picture sideways on wide screens so text never covers the subject. On phones the page
// measures its own text and lifts the picture above it; wide opens the lens for broad subjects.
const key = (set, p, t, o = {}) => ({
  p: new THREE.Vector3(p[0], p[1], p[2]), t: new THREE.Vector3(t[0], t[1], t[2]),
  env: ENV[set], shift: o.shift ?? 0, up: o.up ?? 1, press: o.press ?? 0, fov: o.fov ?? 42, wide: o.wide ?? 1
});

export const KEYS = {
  obHero: key('orbit', [-5, 13, 52], [0, 9, 0], { shift: 1, wide: 1.12 }),
  obPlanets: key('orbit', [9, 12, 46], [0, 9, 0], { shift: -1.05, wide: 1.38 }),
  obWind: key('orbit', [0, 10, 52], [0, 9.5, 0], { shift: 1, wide: 1.12 }),
  obDevice: key('orbit', [-8, 11, 48], [0, 9, 0], { shift: -.95, wide: 1.44 }),

  ldHero: key('ledger', [11, 7, 47], [0, 9.6, 0], { shift: 1, wide: 1.25 }),
  ldAlarms: key('ledger', [-9, 7, 47], [.6, 9.6, 0], { shift: -1, wide: 1.25 }),
  ldRoutine: key('ledger', [5, 9, 44], [0, 9.6, 0], { shift: 1, wide: 1.3 }),
  ldBudget: key('ledger', [-8, 10, 44], [0, 9.6, 0], { shift: -1, wide: 1.3 }),
  ldTimers: key('ledger', [8, 10, 46], [0, 9.6, 0], { shift: 1, wide: 1.25 }),

  cfHero: key('cueform', [2, 9, 52], [0, 7, 0], { shift: 1 }),
  cfHome: key('cueform', [6, 9, 6], [0, 13, -34], { shift: -1, wide: 1.25 }),
  cfPlugins: key('cueform', [-7, 9.5, 33], [0, 6.6, 4], { shift: 1, wide: 1.3 }),
  cfLyrics: key('cueform', [6, 8, 31], [.4, 8, 4], { shift: -1, wide: 1.25 }),
  cfEq: key('cueform', [0, 9, 27], [0, 6, -10], { shift: 1, wide: 1.1 }),

  gbHero: key('grabbit', [-15, 6, 50], [0, 13, 0], { shift: 1 }),
  gbConns: key('grabbit', [8, 9, 54], [2.6, 14, 0], { shift: -1, wide: 1.2 }),
  gbButton: key('grabbit', [-10, 8, 33], [0, 6.6, 0], { shift: 1, wide: 1.45 }),
  gbPlaylist: key('grabbit', [10, 9, 34], [1, 6.8, 0], { shift: -1, wide: 1.2 }),
  gbStreams: key('grabbit', [-13, 10, 38], [0, 7, 0], { shift: 1, wide: 1.45 }),

  vsHero: key('vidsize', [-18, 9, 50], [0, 10.6, 0], { shift: 1 }),
  vsProbe: key('vidsize', [14, 12, 49], [0, 10.6, 0], { shift: -1, wide: 1.1 }),
  vsProfiles: key('vidsize', [-8, 9, 43], [0, 8.6, 0], { shift: 1, press: 1 }),
  vsGuard: key('vidsize', [19, 6, 35], [0, 8.6, 0], { shift: -1, press: 1, wide: 1.2 }),
  vsQueue: key('vidsize', [9, 8, 46], [0, 7.6, 0], { shift: 1, press: 1 }),
  vsOriginal: key('vidsize', [-20, 9, 52], [-13, 8.6, 0], { press: 1, wide: 1.9 }),

  lgHero: key('lastgig', [-9, 11, 52], [0, 9.5, 0], { shift: 1, wide: 1.15 }),
  lgDoors: key('lastgig', [7, 9, 50], [0, 8.5, 4], { shift: -1, wide: 1.2 }),
  lgSee: key('lastgig', [-4, 8, 37], [0, 6.6, 8], { shift: 1, wide: 1.15 }),
  lgCheck: key('lastgig', [4, 8, 37], [0, 6.6, 8], { shift: -1, wide: 1.15 }),
  lgRules: key('lastgig', [-5, 10, 44], [0, 9.2, 6], { shift: 1, wide: 1.1 }),
  lgRest: key('lastgig', [7, 9, 41], [3, 7.6, 7], { shift: -1, wide: 1.15 }),

  bxHero: key('boxcar', [-10, 20, 46], [0, 2.5, 0], { shift: 1, wide: 1.03 }),
  bxLoad: key('boxcar', [11, 13, 45], [3.5, 2.5, 3], { shift: -1, wide: 1.1 }),
  bxLink: key('boxcar', [-6, 19, 42], [1, 2.5, -3], { shift: 1, wide: 1.08 }),
  bxDrop: key('boxcar', [9, 13, 42], [3.5, 2.5, 4], { shift: -1, wide: 1.1 }),
  bxPair: key('boxcar', [-3, 13, 43], [0, 6, 0], { shift: 1, wide: 1.05 }),

  slHero: key('sleeve', [-8, 11, 50], [0, 9.3, 0], { shift: 1, wide: 1.1 }),
  slDays: key('sleeve', [7, 10, 48], [0, 9.3, 0], { shift: -1, wide: 1.15 }),
  slEdit: key('sleeve', [-5, 9, 44], [0, 9.2, 0], { shift: 1, wide: 1.1 }),
  slClean: key('sleeve', [4, 10, 46], [0, 9.2, 0], { shift: -1, wide: 1.2 }),
  slLock: key('sleeve', [-6, 11, 45], [0, 9, 0], { shift: 1, wide: 1.1 }),
  slMake: key('sleeve', [5, 9, 48], [0, 9.2, 0], { shift: -1, wide: 1.2 }),

  vmHero: key('vortexmc', [-8, 3, 66], [0, 4, 0], { shift: 1 }),
  vmHome: key('vortexmc', [0, 3, 12], [0, 2.2, -16], { wide: 1.45 }),
  vmHealth: key('vortexmc', [25, 4, 56], [26.4, 5.4, 31], { shift: 1 }),
  vmLoaders: key('vortexmc', [-17, 5, 62], [-26, 4.4, 31], { shift: -1 })
};

// Walks the camera through a list of keys. Position moves at even speed; look, light and lens follow.
export class Shot {
  constructor(keys) {
    this.keys = keys;
    this.pos = new THREE.CatmullRomCurve3(keys.map(k => k.p), false, 'centripetal');
    this.look = new THREE.CatmullRomCurve3(keys.map(k => k.t), false, 'centripetal');
    this.still = keys.every(k => k.p.distanceTo(keys[0].p) < .01);
  }
  at(f, out) {
    f = Math.min(1, Math.max(0, f));
    const n = this.keys.length - 1, t = this.still ? f : this.pos.getUtoTmapping(f);
    this.pos.getPoint(t, out.p); this.look.getPoint(t, out.t);
    const i = Math.min(n - 1, Math.floor(t * n)), k = t * n - i, a = this.keys[i], b = this.keys[i + 1], e = out.env;
    for (const c of ['top', 'horizon', 'ground', 'sun']) e[c].copy(a.env[c]).lerp(b.env[c], k);
    e.floor = lerp(a.env.floor, b.env.floor, k); e.far = lerp(a.env.far, b.env.far, k);
    out.shift = lerp(a.shift, b.shift, k); out.up = lerp(a.up, b.up, k);
    out.fov = lerp(a.fov, b.fov, k); out.wide = lerp(a.wide, b.wide, k); e.press = lerp(a.press, b.press, k);
  }
}
export const blankPose = () => ({ p: new THREE.Vector3(), t: new THREE.Vector3(), shift: 0, up: 0, fov: 42, wide: 1,
  env: { top: new THREE.Color(), horizon: new THREE.Color(), ground: new THREE.Color(), sun: new THREE.Color(), floor: 0, far: 100, press: 0 } });
export function poseAsKey(o) {
  const e = o.env;
  return { p: o.p.clone(), t: o.t.clone(), shift: o.shift, up: o.up, fov: o.fov, wide: o.wide, press: e.press,
    env: { top: e.top.clone(), horizon: e.horizon.clone(), ground: e.ground.clone(), sun: e.sun.clone(), floor: e.floor, far: e.far } };
}
