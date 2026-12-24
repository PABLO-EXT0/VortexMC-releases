// The film sets, one per app (Lastgig and Boxcar are in homes.js, Sleeve in deckset.js). Each returns { group, update }.
import * as THREE from '../vendor/three-0.180/three.module.min.js';
import { gelText, inkTexture, ribbon, HOURS, INKS } from './newworlds.js?v=09811e828a';
import { GOLD, BLACK, BONE, mat, slabGeo, solid, screen, iconSlab, clamp, smooth, lerp, approach, rng } from './kit.js?v=09811e828a';

// What the page controls change. Values are the real choices in each app.
export const controls = {
  loader: -1,          // VortexMC: highlighted mod loader, -1 for all
  alarms: true,        // Ledger: one switch for a group of alarms
  minutes: 25,         // Ledger: the six quick-start timers, 5 to 30 minutes
  plugins: [true, true, true], // Cueform: catalog, streams, lyrics
  eq: [0, 0, 0, 0, 0], // Cueform: five bands in dB
  connections: 8,      // Grabbit: 1 to 32, 8 by default
  doors: [true, true, true], // Lastgig: three example apps
  left: 61,            // Lastgig: gigabytes left on the meter
  cargo: [true, true, true, true], // Boxcar: photos, videos, music, documents
  wifi: true,          // Boxcar: whether the link between the two is up
  wind: 0,             // Orbit: how often Wind it up has been pressed
  poke: { id: '', n: 0 }, // Orbit: the planet last asked for its trick
  phone: false,        // Orbit: looked at from the phone, not the PC
  cards: 0,            // Sleeve: which set of card colours
  edited: true,        // Sleeve: the edited copy, or back to the original
  unlocked: false,     // Sleeve: whether the locked album is open
  profile: 1           // VidSize: 0 Large, 1 Medium, 2 Small, 3 Exact size
};

const place = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();

/* VortexMC: six loaders, six streams of blocks, one vortex */
const LOADERS = [0x7cc55a, 0xecdcb4, 0xc06be0, 0x7f93b8, 0xf2703a, 0xffc93a];
export function vortexSet(low) {
  const group = new THREE.Group();
  const cv = document.createElement('canvas'); cv.width = cv.height = 8;
  const c2 = cv.getContext('2d'), r0 = rng(7);
  for (let i = 0; i < 64; i++) {
    const v = 200 + Math.floor(r0() * 4) * 18;
    c2.fillStyle = `rgb(${v},${v},${v})`; c2.fillRect(i % 8, i >> 3, 1, 1);
  }
  const pix = new THREE.CanvasTexture(cv);
  pix.magFilter = THREE.NearestFilter; pix.colorSpace = THREE.SRGBColorSpace;
  const per = low ? 170 : 330, n = per * 6;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ map: pix, roughness: .85 }), n);
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const r = rng(42), cubes = [];
  for (let i = 0; i < n; i++) {
    const s = Math.pow(r(), .85);
    cubes.push({ arm: i % 6, s, jr: (r() - .5) * (1.4 + s * 3.2), ja: (r() - .5) * .34, size: .45 + s * .95 + r() * .5, tilt: r() * 6.28 });
    mesh.setColorAt(i, C.set(LOADERS[i % 6]));
  }
  group.add(mesh);
  const home = screen('/img/home-dark.webp', 21, 21 * 818 / 1484, .5);
  home.position.set(0, 4, -16);
  group.add(home);
  const health = place(screen('/img/health-dark.webp', 13, 13 * 280 / 744, .3), 27, 3, 31, -.12);
  const inst = place(screen('/img/new-dark.webp', 11, 11 * 885 / 960, .35), -30, 4, 31, .12);
  const bad = solid(new THREE.BoxGeometry(2.6, 2.6, 2.6), new THREE.MeshStandardMaterial({ map: pix, color: 0xe5402f, roughness: .8 }));
  const good = solid(new THREE.BoxGeometry(2.6, 2.6, 2.6), new THREE.MeshStandardMaterial({ map: pix, color: 0x7cc55a, roughness: .8 }));
  group.add(health, inst, bad, good);
  const glow = LOADERS.map(() => 1);
  let spin = 0, dirty = true, away = 0;
  return {
    group,
    update(dt, time, st) {
      spin += dt * .16;
      for (let a = 0; a < 6; a++) {
        const want = controls.loader < 0 || controls.loader === a ? 1 : 0;
        if (Math.abs(glow[a] - want) > .004) { glow[a] = approach(glow[a], want, 6, st.still ? 99 : dt); dirty = true; }
      }
      for (let i = 0; i < n; i++) {
        const c = cubes[i], g = glow[c.arm];
        const ang = c.arm * Math.PI / 3 + c.s * 5.2 + c.ja / (.3 + c.s) + spin * (2.1 - c.s * 1.2);
        const rad = 6.5 + Math.pow(c.s, 1.25) * 21 + c.jr;
        P.set(Math.cos(ang) * rad, 4 + Math.sin(ang) * rad, -46 + c.s * 62);
        E.set(c.tilt + spin * 2, c.tilt * 2, ang); Q.setFromEuler(E);
        S.setScalar(c.size * lerp(.32, controls.loader === c.arm ? 1.25 : 1, g));
        mesh.setMatrixAt(i, M.compose(P, Q, S));
        if (dirty) mesh.setColorAt(i, C.set(0x0c4a49).lerp(P2.set(LOADERS[c.arm]), .15 + g * .85));
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (dirty) { mesh.instanceColor.needsUpdate = true; dirty = false; }
      // The screen rises like a curtain when the camera comes through.
      const d = st.cam.z + 16;
      away = approach(away, /health|loaders/.test(st.section) ? 1 : 0, 4, st.still ? 99 : dt);
      home.position.y = 4 + Math.max(smooth(24, 7, d), away) * 34;
      home.visible = home.position.y < 37;
      health.visible = inst.visible = bad.visible = good.visible = true;
      bad.position.set(23.4, 8.6 + Math.sin(time * 1.6) * .25, 32); bad.rotation.set(time * .5, time * .7, .3);
      good.position.set(27.2, 8.2, 31.4); good.rotation.set(0, .5, 0);
    }
  };
}
const P2 = new THREE.Color();

/* Ledger: the numbers are soft gel, one colour for each of the four areas, with the app beside them */
export function ledgerSet() {
  const group = new THREE.Group(), ink = HOURS.morning;
  const gel = c => new THREE.MeshStandardMaterial({ color: c, roughness: .1, metalness: .08, emissive: c, emissiveIntensity: .2 });
  const orange = gel(ink.alarms[0]), off = new THREE.Color(0xb9a89c), on = new THREE.Color(ink.alarms[0]);
  const made = {}, figures = new THREE.Group(); group.add(figures); figures.position.set(0, 15.6, -1);
  const figure = (id, text, material) => {
    const g = gelText(THREE, text, material, 5.2, .12);
    g.scale.setScalar(Math.min(1, 14 / g.userData.width)); g.userData.full = g.scale.x; g.visible = false;
    figures.add(g); made[id] = g; return g;
  };
  figure('hero', '7:20', orange); figure('alarms', '7:20', orange);
  figure('routine', '2/8', gel(ink.routine[0])); figure('budget', '6,220', gel(ink.money[0]));
  const blue = gel(ink.timer[0]);
  let minutes = controls.minutes; figure('timers', `${minutes}:00`, blue);
  const phones = [['hero', 'jelly-home'], ['alarms', 'jelly-alarms'], ['routine', 'jelly-routine'], ['budget', 'jelly-money'], ['timers', 'jelly-timer']].map(([id, f]) => {
    const o = screen(`/ledger/img/${f}.webp`, 5.5, 5.5 * 844 / 390, .55, .2, .5); group.add(o); return { o, id, k: id === 'hero' ? 1 : 0 };
  });
  // Four gel sweets, one per area, resting on the floor.
  const ball = new THREE.SphereGeometry(1, 40, 28);
  const sweets = ['alarms', 'routine', 'money', 'timer'].map((area, i) => {
    const m = solid(ball, gel(ink[area][0])); m.position.set([-9.5, -6, 6, 9.5][i], 1.4, [3, 6, 6, 3][i]); group.add(m); return m;
  });
  let k = 1;
  return {
    group,
    update(dt, time, st) {
      const here = st.section.replace('ledger-', ''), now = made[here] ? here : 'hero', rate = st.still ? 99 : dt, t = st.still ? 0 : time;
      if (controls.minutes !== minutes) {
        minutes = controls.minutes; figures.remove(made.timers); made.timers.traverse(o => o.geometry?.dispose()); figure('timers', `${minutes}:00`, blue);
      }
      // The alarms' switch: the gel loses its colour when the group is off.
      k = approach(k, controls.alarms ? 1 : 0, 7, rate); orange.color.copy(off).lerp(on, k); orange.emissive.copy(orange.color);
      for (const id in made) {
        const g = made[id], v = approach(g.userData.k ?? (id === 'hero' ? 1 : 0), id === now ? 1 : 0, 6, rate);
        g.userData.k = v; g.visible = v > .03; g.scale.setScalar(g.userData.full * Math.max(.001, v));
        g.children.forEach((c, i) => { const w = Math.sin(t * 2.4 + i * .9) * .05; c.scale.set(1 - w, 1 + w, 1); c.position.y = Math.sin(t * 1.3 + i) * .14; });
      }
      for (const p of phones) {
        p.k = approach(p.k, p.id === now ? 1 : 0, 5, rate); p.o.visible = p.k > .02;
        p.o.position.set(0, lerp(-9, 6.4, p.k), 2); p.o.rotation.y = (1 - p.k) * 1.4;
      }
      sweets.forEach((m, i) => { const w = Math.sin(t * 1.7 + i * 1.6) * .09; m.scale.set(1.25 * (1 + w), 1.25 * (1 - w), 1.25 * (1 + w)); m.position.y = 1.25 * (1 - w) + Math.max(0, Math.sin(t * .9 + i * 2)) * 1.4; });
    }
  };
}

/* Cueform: an avenue of equaliser bars, silent */
export const EQ = { // dB per band, as in the app (Cueform, src/services/desktopAudio.ts)
  Flat: [0, 0, 0, 0, 0], 'Bass Boost': [6, 4, 0, 0, 1], Vocal: [-2, 1, 4, 3, 1], Treble: [0, 0, 1, 4, 6], Rock: [4, 2, -1, 3, 4], Electronic: [5, 2, 0, 2, 5]
};
function wordSlab(word, w, h, d, color, ink) { // a block with its name on the front
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
  const x = c.getContext('2d'); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '190px "League Gothic", Impact, sans-serif'; x.fillText(word, 256, c.height / 2 + 8, 470);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const g = new THREE.Group(); g.add(solid(slabGeo(w, h, d, .45, .1), mat(color, .4)));
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); f.position.z = d / 2 + .02; g.add(f);
  return g;
}
export function cueformSet() {
  const group = new THREE.Group(), rows = 34, bands = 5, n = rows * bands * 2;
  const geo = slabGeo(1.5, 1, 1.5, .3, .06, 4); geo.translate(0, .5, 0);
  const mesh = new THREE.InstancedMesh(geo, mat(0xffffff, .45), n);
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const tint = [0xfff1cf, 0xf8d583, 0xe9b04a, 0xf08a4b, 0xe85a4f];
  for (let i = 0; i < n; i++) mesh.setColorAt(i, C.set(tint[i % bands]));
  group.add(mesh);
  const win = screen('/cueform/img/home.webp', 23, 23 * 1125 / 1800, .4); place(win, 0, 13.4, -34); group.add(win);
  const list = screen('/cueform/img/plugins.webp', 14, 14 * 1125 / 1800, .35), words = screen('/cueform/img/lyrics.webp', 6.4, 6.4 * 1688 / 780, .4), eq = screen('/cueform/img/equalizer.webp', 12, 12 * 1125 / 1800, .4);
  group.add(list, words, eq);
  // Plugins: three cartridges and the rail they drop into
  const rail = solid(slabGeo(15.4, 1.5, 4.4, .5, .12), mat(BLACK, .32)); group.add(rail);
  const carts = [['Catalog', tint[4]], ['Streams', tint[2]], ['Lyrics', tint[0]]].map(([w, c], i) => { const o = wordSlab(w, 4.4, 3.4, 1.3, c, '#1b120a'); o.position.x = (i - 1) * 4.8; group.add(o); return { o, k: 1 }; });
  // Lyrics: lines passing the reader, the current one in gold
  const lines = Array.from({ length: 6 }, (_, i) => { const o = solid(slabGeo([7, 8.6, 6.2, 9, 7.6, 6.6][i], .95, .6, .45, .08), mat(BONE, .45)); group.add(o); return o; });
  const level = [0, 0, 0, 0, 0], up = { plugins: 0, lyrics: 0, eq: 0 }, gold = new THREE.Color(0xf0b03a), pale = new THREE.Color(0x8fa0ee);
  let play = 1;
  return {
    group,
    update(dt, time, st) {
      const here = st.section.replace('cueform-', ''), rate = st.still ? 99 : dt;
      for (const id in up) up[id] = approach(up[id], here === id ? 1 : 0, 4, rate);
      play = approach(play, here === 'plugins' && !controls.plugins[1] ? 0 : 1, 4, rate); // no streams plugin, nothing plays
      for (let b = 0; b < bands; b++) level[b] = approach(level[b], controls.eq[b], 5, rate);
      const clear = Math.max(up.plugins, up.lyrics); // the avenue opens up to make room
      let i = 0;
      for (let row = 0; row < rows; row++) for (let side = -1; side <= 1; side += 2) for (let b = 0; b < bands; b++) {
        const z = 34 - row * 2.2, x = side * (5.6 + b * 2.15 + clear * smooth(-22, -4, z) * 8);
        const wave = .5 + .28 * Math.sin(row * .42 - time * 1.5 + b * .9) + .22 * Math.sin(row * .19 + time * .9 - b * 1.7 + side);
        const near = Math.exp(-(((z - st.cam.z + 22) / 7) ** 2)) * clamp(1 - Math.abs(x / 16 - st.px)) * 3.4;
        const h = Math.max(.5, ((1.6 + b * .8) + wave * (3.2 + b * .5) + level[b] * .75 + near) * lerp(.16, 1, play));
        Q.identity(); mesh.setMatrixAt(i++, M.compose(P.set(x, 0, z), Q, S.set(1, h, 1)));
      }
      mesh.instanceMatrix.needsUpdate = true;
      const rise = (o, k, x, y, z, ry, h) => { o.visible = k > .01; place(o, x, lerp(-h, y, k), z, ry); };
      rise(list, up.plugins, 0, 9.2, 0, 0, 6); rise(rail, up.plugins, 0, .75, 8, 0, 3);
      rise(words, up.lyrics, 5.2, 8, 4, -.2, 9); rise(eq, up.eq, 0, 6, -8, 0, 7);
      win.position.y = 13.4 + Math.max(up.eq, clear) * 26; win.visible = win.position.y < 38;
      carts.forEach((c, j) => {
        c.k = approach(c.k, controls.plugins[j] ? 1 : 0, 8, rate); c.o.visible = up.plugins > .01;
        c.o.position.y = lerp(-4, lerp(5.6, 2.5, c.k), up.plugins); c.o.position.z = 8 + (1 - c.k) * 1.6; c.o.rotation.x = (1 - c.k) * -.18;
      });
      const t = st.still ? 0 : time * .5, beat = Math.floor(t) + smooth(.72, 1, t % 1); // each line holds, then hands over
      lines.forEach((o, j) => {
        const f = (((j - beat + .5) % 6 + 6) % 6) - .5, y = 13.4 - f * 2.15, edge = smooth(0, .4, (f + .5) % 6) * smooth(6, 5.5, (f + .5) % 6), cur = clamp(1 - Math.abs(f - 2) * 1.6);
        o.visible = up.lyrics > .01; place(o, -4.2, lerp(-6, y, up.lyrics), 5 + cur * .9, .16); o.scale.setScalar(Math.max(.001, edge * (1 + cur * .1))); o.material.color.copy(pale).lerp(gold, cur);
      });
    }
  };
}

/* Grabbit: rivers of ink, one for each connection, all running into the window */
export function grabbitSet(low) {
  const group = new THREE.Group(), MAX = 32;
  const maps = INKS.map(ink => inkTexture(THREE, ink));
  const mats = maps.map(map => new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .55, roughness: .4, side: THREE.DoubleSide }));
  const sourceGeo = new THREE.SphereGeometry(1, 28, 20), dropGeo = new THREE.SphereGeometry(.45, 10, 8);
  const dropMats = INKS.map(i => new THREE.MeshStandardMaterial({ color: i[0], emissive: i[1], emissiveIntensity: .7 }));
  const tray = solid(slabGeo(22, 1.6, 5, .75, .12, 10), mat(0x14142b, .3)); tray.position.y = .8; group.add(tray);
  // What stands on the bank changes with the section.
  const shows = [
    { ids: ['hero', 'connections', 'streams'], h: 11.6, o: screen('/grabbit/img/river.webp', 19, 19 * 720 / 1180, .3), x: 0 },
    { ids: ['button'], h: 5.2, o: screen('/grabbit/img/video-download-button.webp', 14, 14 * 330 / 960, .3), x: -3.9 },
    { ids: ['button'], h: 8.9, o: screen('/grabbit/img/extension-popup.webp', 5.8, 5.8 * 1126 / 760, .3), x: 7 },
    { ids: ['playlist'], h: 8.9, o: screen('/grabbit/img/river-playlist.webp', 9.6, 9.6 * 620 / 700, .3), x: -2.4 }
  ];
  for (const s of shows) { s.k = s.ids[0] === 'hero' ? 1 : 0; group.add(s.o); }
  const r = rng(11), rivers = [];
  for (let i = 0; i < MAX; i++) {
    // Spread the first eight evenly, then fill the gaps between them.
    const slot = ((i % 8) * 4 + [0, 2, 1, 3][i >> 3]) / 31, ink = i % INKS.length;
    const a = lerp(-1.3, 1.3, slot), end = new THREE.Vector3(Math.sin(a) * 6, 12.6, -.8);
    const from = new THREE.Vector3(Math.sin(a) * 40, 22 + r() * 14, -18 - r() * 20);
    const curve = new THREE.CatmullRomCurve3([
      from, new THREE.Vector3(Math.sin(a) * 24 + (r() - .5) * 8, 18 + r() * 12, -11 - r() * 5),
      new THREE.Vector3(Math.sin(a) * 10 - Math.cos(a * 3) * 4, 19 + Math.cos(a * 2) * 4, -5), end]);
    const one = new THREE.Group();
    const flat = new THREE.Vector3(0, .5, 1);
    one.add(new THREE.Mesh(ribbon(THREE, curve, k => (1.5 + Math.sin(k * 14 + i) * .5) * (1 - k * .55), low ? 40 : 70, 4, flat), mats[ink]));
    const source = solid(sourceGeo, new THREE.MeshStandardMaterial({ color: INKS[ink][2], emissive: INKS[ink][2], emissiveIntensity: .4, roughness: .3 }), false);
    source.position.copy(from); source.scale.setScalar(1.2 + r() * .8); one.add(source);
    const drops = Array.from({ length: low ? 2 : 4 }, () => { const d = new THREE.Mesh(dropGeo, dropMats[ink]); one.add(d); return d; });
    group.add(one); rivers.push({ one, curve, drops, k: i < 8 ? 1 : 0 });
  }
  return {
    group,
    update(dt, time, st) {
      const here = st.section.replace('grabbit-', ''), rate = st.still ? 99 : dt, t = st.still ? .6 : time;
      maps.forEach((m, i) => m.offset.x = -t * (.3 + i * .03));
      rivers.forEach((v, i) => {
        v.k = approach(v.k, i < controls.connections ? 1 : 0, 6, rate); v.one.visible = v.k > .05;
        v.one.position.y = (1 - v.k) * 14;
        v.drops.forEach((d, j) => { const f = (j / v.drops.length + t * .09 + i * .137) % 1; v.curve.getPointAt(f, d.position); d.position.z += .3; d.scale.setScalar(.4 + Math.sin(f * Math.PI) * .9); });
      });
      const known = shows.some(s => s.ids.includes(here));
      for (const s of shows) { s.k = approach(s.k, s.ids.includes(here) || (!known && s === shows[0]) ? 1 : 0, 5, rate); s.o.visible = s.k > .02; s.o.position.set(s.x, lerp(-s.h * .6, 1.75 + s.h / 2, s.k), .6); }
    }
  };
}

/* VidSize: the video is water in a tank, and the waterline is the size */
const TANK_W = 15, TANK_H = 14, TANK_D = 9, BASE = 1.6;
function filmPicture() { // original artwork used as the sample film
  const c = document.createElement('canvas'); c.width = 1024; c.height = 640;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 640);
  g.addColorStop(0, '#123a6b'); g.addColorStop(.55, '#e8663c'); g.addColorStop(.75, '#ffc766');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 640);
  x.fillStyle = '#fff0c9'; x.beginPath(); x.arc(660, 330, 96, 0, 7); x.fill();
  const hill = (col, y, a, f, p) => {
    x.fillStyle = col; x.beginPath(); x.moveTo(0, 640);
    for (let i = 0; i <= 1024; i += 8) x.lineTo(i, y + Math.sin(i * f + p) * a + Math.sin(i * f * 2.7 + p) * a * .3);
    x.lineTo(1024, 640); x.fill();
  };
  hill('#b8433a', 420, 34, .006, 1); hill('#6d2440', 480, 30, .008, 3); hill('#2b1230', 560, 22, .007, .4);
  x.fillStyle = '#180a1e'; // a lone tree and a walker, for scale
  x.fillRect(236, 380, 12, 170); for (const [a, b, r] of [[242, 370, 58], [196, 402, 38], [290, 398, 42]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
  x.beginPath(); x.arc(742, 512, 11, 0, 7); x.fill(); x.fillRect(733, 524, 18, 44);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function tankOf(picture) {
  const g = new THREE.Group(), steel = mat(BLACK, .3), edge = mat(0xbfe6e0, .2, .3);
  const base = solid(slabGeo(TANK_W + 2, BASE, TANK_D + 2, .5, .14), steel); base.position.y = BASE / 2; g.add(base);
  const glass = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .07, roughness: .05, depthWrite: false });
  const walls = new THREE.Mesh(new THREE.BoxGeometry(TANK_W, TANK_H, TANK_D), glass); walls.position.y = BASE + TANK_H / 2; g.add(walls);
  const post = new THREE.CylinderGeometry(.16, .16, TANK_H, 12), rimX = new THREE.BoxGeometry(TANK_W + .32, .3, .3), rimZ = new THREE.BoxGeometry(.3, .3, TANK_D);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const m = solid(post, edge, false); m.position.set(x * TANK_W / 2, BASE + TANK_H / 2, z * TANK_D / 2); g.add(m); }
  for (const k of [-1, 1]) {
    const a = solid(rimX, edge, false); a.position.set(0, BASE + TANK_H, k * TANK_D / 2); g.add(a);
    const b = solid(rimZ, edge, false); b.position.set(k * TANK_W / 2, BASE + TANK_H, 0); g.add(b);
  }
  // The film shows on the front and back of the water, cut off at the waterline like the real tank.
  const map = picture.clone(), face = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  const sheet = new THREE.PlaneGeometry(TANK_W - .4, 1), faces = [1, -1].map(k => {
    const m = new THREE.Mesh(sheet, face); m.position.z = k * (TANK_D / 2 - .25); if (k < 0) m.rotation.y = Math.PI; g.add(m); return m;
  });
  const water = new THREE.Mesh(new THREE.BoxGeometry(TANK_W - .2, 1, TANK_D - .2),
    new THREE.MeshStandardMaterial({ color: 0x2f9c8e, transparent: true, opacity: .38, roughness: .15, depthWrite: false }));
  g.add(water);
  const top = new THREE.PlaneGeometry(TANK_W - .2, TANK_D - .2, 30, 12); top.rotateX(-Math.PI / 2);
  const surface = new THREE.Mesh(top, new THREE.MeshStandardMaterial({ color: 0xc9f4ec, transparent: true, opacity: .7, roughness: .1, side: THREE.DoubleSide }));
  g.add(surface);
  return {
    g,
    set(level, time) {
      const h = level * TANK_H;
      water.scale.y = h; water.position.y = BASE + h / 2;
      faces.forEach(m => { m.scale.y = h; m.position.y = BASE + h / 2; });
      map.repeat.y = level;
      surface.position.y = BASE + h;
      const p = top.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * .9 + time * 1.7) * .13 + Math.sin(p.getZ(i) * 1.3 + time * 1.2) * .09);
      p.needsUpdate = true;
    }
  };
}
export function vidsizeSet(low) {
  const group = new THREE.Group(), picture = filmPicture();
  const tank = tankOf(picture), original = tankOf(picture);
  original.g.scale.setScalar(.62); place(original.g, -29, 0, -3, .3);
  group.add(tank.g, original.g);
  // The safe limit: a line of red floats the water stops at.
  const LIMIT = .16, floats = new THREE.Group(), red = mat(0xff4a2b, .4);
  for (let i = 0; i < 14; i++) { const f = solid(slabGeo(.72, .34, .34, .16, .04), red); f.position.set((i - 6.5) * 1.06, 0, TANK_D / 2 + .2); floats.add(f); }
  group.add(floats);
  // Bubbles rising through the video.
  const r = rng(11), N = low ? 24 : 48, seeds = Array.from({ length: N }, () => [(r() - .5) * (TANK_W - 1), r(), (r() - .5) * (TANK_D - 1), .5 + r()]);
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(.14, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 }), N);
  bubbles.frustumCulled = false; group.add(bubbles);
  // Probe: a sheet of light that reads the clip.
  const beam = new THREE.Mesh(new THREE.BoxGeometry(TANK_W + 1, .12, TANK_D + 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, toneMapped: false }));
  group.add(beam);
  const LEVELS = [.52, .34, .2, .44]; // Large, Medium, Small, Exact size: shares of the original, for illustration
  let level = 1, rise = 0;
  return {
    group,
    update(dt, time, st) {
      const chosen = st.section === 'vidsize-guard' ? LIMIT : st.usesProfile ? LEVELS[controls.profile] : LEVELS[1];
      level = approach(level, lerp(.96, chosen, st.env.press), 4, st.still ? 99 : dt);
      const t = st.still ? .6 : time;
      tank.set(level, t);
      floats.position.y = BASE + LIMIT * TANK_H - .2;
      floats.children.forEach((f, i) => { f.position.y = Math.sin(t * 2 + i * .8) * .07; });
      floats.visible = st.env.press > .05;
      seeds.forEach(([x, y, z, s], i) => bubbles.setMatrixAt(i, M.compose(P.set(x, BASE + ((y + t * s * .06) % 1) * level * TANK_H, z), Q.identity(), S.setScalar(s * .8))));
      bubbles.instanceMatrix.needsUpdate = true;
      beam.visible = st.section === 'vidsize-probe';
      beam.position.y = BASE + (.5 + .5 * Math.sin(t * 1.1)) * level * TANK_H;
      // The untouched original comes up through the floor, still full, when the page talks about it.
      rise = approach(rise, st.section === 'vidsize-original' ? 1 : 0, 4, st.still ? 99 : dt);
      original.g.visible = rise > .01;
      if (original.g.visible) original.set(.96, t + 2);
      original.g.position.y = lerp(-20, 0, rise);
    }
  };
}
