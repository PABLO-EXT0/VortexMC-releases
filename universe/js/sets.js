// The film sets, one per app (Lastgig and Boxcar are in homes.js). Each returns { group, update }.
import * as THREE from '../vendor/three-0.180/three.module.min.js';
import { GOLD, BLACK, BONE, mat, slabGeo, solid, screen, iconSlab, clamp, smooth, lerp, approach, rng } from './kit.js?v=0b91721140';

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

/* Ledger: a dial you walk through, four phones, one switch */
export function ledgerSet() {
  const group = new THREE.Group(), n = 60;
  const ticks = new THREE.InstancedMesh(slabGeo(.56, 3.1, .9, .26, .06, 4), mat(0xffffff, .4), n);
  ticks.castShadow = true; ticks.frustumCulled = false;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2;
    E.set(0, 0, -a); Q.setFromEuler(E);
    ticks.setMatrixAt(i, M.compose(P.set(Math.sin(a) * 13.4, Math.cos(a) * 13.4, 0), Q, S.setScalar(1)));
    ticks.setColorAt(i, C.set(BLACK));
  }
  ticks.position.set(0, 10.5, -9); group.add(ticks);
  const phones = [['01-alarms', 'alarms', -10.4, 5, .34], ['02-routine', 'routine', -4.6, .5, .15], ['03-budget', 'budget', 4.6, .5, -.15], ['05-timer', 'timers', 10.4, 5, -.34]].map(([f, id, x, z, ry]) => {
    const o = place(screen(`/ledger/img/${f}.webp`, 4.5, 10, .55, .2, .5), x, 5.25, z, ry);
    group.add(o); return { o, id, x, z, ry, k: 0, gone: 0 };
  });
  // The switch
  const sw = new THREE.Group();
  const track = solid(slabGeo(6.4, 3.2, 1.2, 1.6, .12, 14), mat(GOLD, .4));
  const knobGeo = new THREE.CylinderGeometry(1.18, 1.18, .9, 40); knobGeo.rotateX(Math.PI / 2);
  const knob = solid(knobGeo, mat(BLACK, .3)); knob.position.z = .75;
  sw.add(track, knob); place(sw, 0, 1.75, 11, 0); sw.rotation.x = -.32; group.add(sw);
  // Routine: a week of discs, one per day. Budget: three stacks of coins, one per account.
  const discGeo = new THREE.CylinderGeometry(1, 1, .5, 32); discGeo.rotateX(Math.PI / 2);
  const week = Array.from({ length: 7 }, (_, i) => { const d = solid(discGeo, mat(i < 5 ? GOLD : BONE, .4)); d.position.x = (i - 3) * 2.3; group.add(d); return d; });
  const STACKS = [13, 9, 5], coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.5, 1.5, .42, 32), mat(GOLD, .35, .2), 27);
  coins.castShadow = coins.receiveShadow = true; coins.frustumCulled = false; group.add(coins);
  const on = new THREE.Color(GOLD), off = new THREE.Color(0xb9ad97), lit = new THREE.Color(0xd79a22), dark = new THREE.Color(BLACK);
  let k = 1, fill = n, last = -1, raise = 0, wk = 0, cn = 0, swk = 1;
  return {
    group,
    update(dt, time, st) {
      const here = st.section.replace('ledger-', ''), go = (a, b, r) => approach(a, b, r, st.still ? 99 : dt), solo = phones.some(p => p.id === here && here !== 'alarms');
      k = go(k, controls.alarms ? 1 : 0, 7);
      knob.position.x = lerp(-1.6, 1.6, k); track.material.color.copy(off).lerp(on, k);
      // All sixty minutes light with the switch. On the timer page the dial counts out the minutes you pick.
      fill = go(fill, here === 'timers' ? controls.minutes : controls.alarms ? n : 0, 6);
      if (Math.abs(fill - last) > .04) {
        for (let i = 0; i < n; i++) ticks.setColorAt(i, C.copy(dark).lerp(lit, clamp(fill - i)));
        ticks.instanceColor.needsUpdate = true; last = fill;
      }
      raise = go(raise, here === 'timers' ? 1 : 0, 4); ticks.position.y = lerp(10.5, 16.4, raise);
      for (const p of phones) {
        p.k = go(p.k, solo && p.id === here ? 1 : 0, 4); p.gone = go(p.gone, solo && p.id !== here ? 1 : 0, 4);
        const timer = p.id === 'timers' ? 11.2 : 0;
        p.o.position.set(lerp(p.x, 0, p.k), 5.25 - p.gone * 11.5 + p.k * timer, lerp(p.z, timer ? -8 : 3, p.k)); p.o.rotation.y = lerp(p.ry, 0, p.k);
        p.o.visible = p.gone < .97;
      }
      swk = go(swk, solo ? 0 : 1, 5); sw.position.y = 1.75 - (1 - swk) * 6; sw.visible = swk > .03;
      wk = go(wk, here === 'routine' ? 1 : 0, 3); cn = go(cn, here === 'budget' ? 1 : 0, 3);
      week.forEach((d, i) => { const e = smooth(i * .08, i * .08 + .5, wk); d.visible = e > .01; d.position.y = -1.5 + e * 2.52; d.position.z = 7.5 - Math.abs(i - 3) * .45; d.rotation.y = (1 - e) * 4 + (st.still ? 0 : Math.sin(time * .8 - i * .5) * .16); });
      let c = 0; coins.visible = cn > .01;
      STACKS.forEach((h, s) => { for (let i = 0; i < h; i++) { const e = smooth(i * .045, i * .045 + .35, cn); P.set([-5.4, 5.2, 8.8][s] + Math.sin(i * 2.1 + s) * .1, .22 + i * .44 + (1 - e) * 14, [5, 6.4, 3.4][s]); Q.identity(); coins.setMatrixAt(c++, M.compose(P, Q, S.setScalar(Math.max(.001, smooth(0, .3, e))))); } });
      coins.instanceMatrix.needsUpdate = true;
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

/* Grabbit: many connections feeding one file */
export function grabbitSet(low) {
  const group = new THREE.Group(), MAX = 32, per = low ? 5 : 8;
  const sh = new THREE.Shape();
  [[-1.5, 5], [1.5, 5], [1.5, .6], [4.4, .6], [0, -4.6], [-4.4, .6], [-1.5, .6]].forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y));
  const ag = new THREE.ExtrudeGeometry(sh, { depth: 2, bevelSize: .12, bevelThickness: .12, bevelSegments: 2 }); ag.translate(0, 0, -1);
  const arrow = solid(ag, mat(BLACK, .32)); arrow.scale.setScalar(.85);
  const tray = solid(slabGeo(22, 1.6, 5, .75, .12, 10), mat(BLACK, .32)); tray.position.y = .8;
  group.add(arrow, tray);
  // What stands in the tray changes with the section.
  const shows = [
    { ids: ['hero', 'connections'], h: 9.7, o: screen('/grabbit/img/main-window.webp', 19, 19 * 600 / 1180, .3), x: 0 },
    { ids: ['button'], h: 5.2, o: screen('/grabbit/img/video-download-button.webp', 14, 14 * 330 / 960, .3), x: -3.9 },
    { ids: ['button'], h: 8.9, o: screen('/grabbit/img/extension-popup.webp', 5.8, 5.8 * 1126 / 760, .3), x: 7 },
    { ids: ['playlist'], h: 8.9, o: screen('/grabbit/img/playlist-dialog.webp', 9.6, 9.6 * 620 / 700, .3), x: -2.4 }
  ];
  for (const s of shows) { s.k = s.ids[0] === 'hero' ? 1 : 0; group.add(s.o); }
  // Playlist: a pile of clips. Streams: pieces that close up into one file.
  const clips = Array.from({ length: 5 }, (_, i) => { const o = solid(slabGeo(5.6, 1.15, 3.4, .3, .1), mat(i === 2 ? 0xb98a96 : GOLD, .38)); group.add(o); return o; });
  const N = 14, bits = new THREE.InstancedMesh(slabGeo(1.2, 4.4, 2.4, .06, .03, 2), mat(0xffffff, .38), N); bits.castShadow = bits.receiveShadow = true; bits.frustumCulled = false; group.add(bits);
  for (let i = 0; i < N; i++) bits.setColorAt(i, C.set(GOLD).lerp(P3.set(0xe85a4f), i / N * .8));
  const r = rng(11), curves = [], pipes = [];
  for (let i = 0; i < MAX; i++) {
    // Spread the first eight evenly, then fill the gaps between them.
    const slot = ((i % 8) * 4 + [0, 2, 1, 3][i >> 3]) / 31;
    const a = lerp(-1.25, 1.25, slot), end = new THREE.Vector3(Math.sin(a) * .9, 19, Math.cos(a) * .3);
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.sin(a) * 52, 27 + r() * 14, -20 - r() * 26),
      new THREE.Vector3(Math.sin(a) * 31, 27 + r() * 7, -13 - r() * 6),
      new THREE.Vector3(Math.sin(a) * 13, 27.5 + Math.cos(a) * 3, -5),
      new THREE.Vector3(Math.sin(a) * 2.2, 24.5, -.6), end]);
    const m = solid(new THREE.TubeGeometry(c, 40, .13, 5), pipeMat, !low);
    curves.push(c.getSpacedPoints(120)); pipes.push(m); group.add(m);
  }
  const n = MAX * per, packs = new THREE.InstancedMesh(slabGeo(1.05, 1.05, 1.05, .2, .06, 3), mat(GOLD, .38), n);
  packs.castShadow = true; packs.frustumCulled = false; group.add(packs);
  const show = pipes.map((_, i) => i < 8 ? 1 : 0);
  let pl = 0, sm = 0;
  return {
    group,
    update(dt, time, st) {
      const here = st.section.replace('grabbit-', ''), rate = st.still ? 99 : dt;
      for (let i = 0; i < MAX; i++) {
        show[i] = approach(show[i], i < controls.connections ? 1 : 0, 6, rate);
        pipes[i].visible = show[i] > .05;
        for (let j = 0; j < per; j++) {
          const f = (j / per + time * .085 + i * .137) % 1, pts = curves[i], x = f * 120, a = Math.floor(x);
          P.copy(pts[a]).lerp(pts[Math.min(120, a + 1)], x - a);
          E.set(f * 9, f * 7, i); Q.setFromEuler(E);
          packs.setMatrixAt(i * per + j, M.compose(P, Q, S.setScalar(show[i] * smooth(0, .06, f) * smooth(1, .93, f))));
        }
      }
      packs.instanceMatrix.needsUpdate = true;
      arrow.position.y = 14.6 + pl * 1.7 + Math.sin(time * 1.7) * .35;
      const known = shows.some(s => s.ids.includes(here)) || here === 'streams';
      for (const s of shows) { s.k = approach(s.k, s.ids.includes(here) || (!known && s === shows[0]) ? 1 : 0, 5, rate); s.o.visible = s.k > .02; s.o.position.set(s.x, lerp(-s.h * .6, 1.75 + s.h / 2, s.k), .6); }
      pl = approach(pl, here === 'playlist' ? 1 : 0, 3, rate); sm = approach(sm, here === 'streams' ? 1 : 0, 3, rate);
      clips.forEach((o, i) => { const e = smooth(i * .1, i * .1 + .5, pl); o.visible = e > .01; o.position.set(7 + (i === 2 ? 1.6 : 0), 2.2 + i * 1.2 + (1 - e) * 11, .4); o.rotation.y = [.06, -.05, .3, -.03, .05][i]; o.scale.setScalar(Math.max(.001, smooth(0, .4, e))); });
      const pack = st.still ? 1 : smooth(.1, .5, (time * .16) % 1) * (1 - smooth(.93, 1, (time * .16) % 1)); bits.visible = sm > .01;
      for (let i = 0; i < N; i++) { const gap = lerp(.42, .001, pack); Q.identity(); bits.setMatrixAt(i, M.compose(P.set((i - (N - 1) / 2) * (1.19 + gap), lerp(-4, 3.85, sm) + (1 - pack) * Math.sin(i * 1.7 + time * 2) * .25 * sm, .2), Q, S.setScalar(1))); }
      bits.instanceMatrix.needsUpdate = true;
    }
  };
}
const P3 = new THREE.Color();
const pipeMat = mat(0x3a1524, .5);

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
