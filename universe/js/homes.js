// The film sets for Lastgig (a house) and Boxcar (a toy train). Each returns { group, update }.
import * as THREE from '../vendor/three-0.180/three.module.min.js';
import { BLACK, mat, slabGeo, solid, screen, clamp, smooth, lerp, approach } from './kit.js?v=2828d35957';
import { controls } from './sets.js?v=2828d35957';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
const box = (w, h, d, m, x, y, z, shadow = true) => { const o = solid(new THREE.BoxGeometry(w, h, d), m, shadow); o.position.set(x, y, z); return o; };
const lit = (color, glow = .5) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, roughness: .6 });
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// A picture drawn on a small canvas and shown on a flat plane; redraw() paints it again.
function label(w, h, px, draw) {
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w);
  const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
  o.redraw = v => { x.clearRect(0, 0, c.width, c.height); draw(x, c.width, c.height, v); t.needsUpdate = true; };
  o.redraw(); return o;
}
// Dots that travel along a path. r is how many there are.
function stream(color, r, size = .3) {
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 12, 8), lit(color, .55), r); mesh.frustumCulled = false; let on = 1;
  return {
    mesh,
    run(pts, time, want, dt, speed = 3.2) {
      on = approach(on, want, 8, dt); mesh.visible = on > .03;
      const len = []; let all = 0; for (let i = 1; i < pts.length; i++) all += len[i - 1] = pts[i].distanceTo(pts[i - 1]);
      for (let k = 0; k < r; k++) {
        let d = ((k / r * all + time * speed) % all + all) % all, i = 0; while (i < len.length - 1 && d > len[i]) d -= len[i++];
        P.copy(pts[i]).lerp(pts[i + 1], len[i] ? d / len[i] : 0); mesh.setMatrixAt(k, M.compose(P, Q.identity(), S.setScalar(on)));
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

/* Lastgig: the house from the app. Red dots leave through the wall, teal dots stay home. */
export function lastgigSet() {
  const group = new THREE.Group();
  const wood = mat(0x7a3b2c, .6), wall = lit(0xb98d62, .16), roof = mat(0xa83a40, .55), dark = mat(0x22323c, .4), sheet = mat(0x2e7f8c, .5);
  const house = new THREE.Group(); group.add(house);
  house.add(box(22, 13, .6, wall, 0, 6.5, -3.3), box(.8, 13.4, 7.2, wood, -11.2, 6.7, 0), box(.8, 13.4, 7.2, wood, 11.2, 6.7, 0),
    box(22, .6, 6.8, wood, 0, 6.6, 0), box(.5, 13, 6.4, wood, -.4, 6.5, -.2), box(23.2, .5, 7.4, wood, 0, .25, 0), box(23.2, .5, 7.4, wood, 0, 13.2, 0));
  const gable = new THREE.Shape([new THREE.Vector2(-13.2, 0), new THREE.Vector2(13.2, 0), new THREE.Vector2(0, 7.4)]);
  const top = solid(new THREE.ExtrudeGeometry(gable, { depth: 7.6, bevelEnabled: true, bevelSize: .18, bevelThickness: .18, bevelSegments: 1 }), roof); top.position.set(0, 13.4, -3.8); house.add(top, box(1.8, 4, 1.8, wood, -6.6, 18.4, -1));
  // windows on the back wall
  for (const [x, y] of [[-8.4, 10.4], [-8.4, 4.2], [8.2, 10.4]]) house.add(box(2.4, 2.8, .2, mat(0xfff3dc, .5), x, y, -2.9), box(2, 2.4, .2, lit(0x2f647a, .5), x, y, -2.8), box(.14, 2.4, .1, mat(0xfff3dc), x, y, -2.65));
  // upstairs: a bed and the phone on its night table
  house.add(box(5.2, .8, 3, sheet, -7.6, 7.8, -.8), box(.4, 2.4, 3, wood, -10.3, 8.1, -.8), box(1.4, .6, 2.6, mat(0xfff3dc), -9.3, 8.5, -.8), box(2.2, 1.7, 2, wood, -3.4, 7.7, -.4));
  const phone = solid(slabGeo(1.6, 3.1, .3, .28, .05), dark); phone.position.set(-3.4, 10.1, .1); phone.rotation.z = -.1; house.add(phone, box(1.3, 2.6, .06, lit(0xffd166, .7), -3.4, 10.1, .29, false));
  // downstairs: the desk and the laptop
  house.add(box(7, .35, 3.2, wood, -5.6, 2.5, 0), box(.35, 2.2, 2.6, wood, -8.7, 1.4, 0), box(.35, 2.2, 2.6, wood, -2.5, 1.4, 0), box(3.8, .2, 2.2, mat(0xc8d0d4, .3), -5.6, 2.8, .3));
  const lid = solid(slabGeo(3.8, 2.6, .2, .2, .04), dark); lid.position.set(-5.6, 4.15, -.8); lid.rotation.x = -.12; house.add(lid, box(3.4, 2.2, .05, lit(0x7fd6ff, .7), -5.6, 4.16, -.66, false));
  // the router upstairs, the television downstairs
  house.add(box(3.6, .25, 1.6, wood, 5.6, 9.1, -1.4), box(2.8, .7, 1.2, dark, 5.6, 9.6, -1.4), box(.18, 1.6, .18, dark, 4.5, 10.5, -1.6), box(.18, 1.6, .18, dark, 6.7, 10.5, -1.6));
  for (let i = 0; i < 3; i++) house.add(box(.18, .18, .1, lit(0x8ef0c0, 1), 4.9 + i * .4, 9.6, -.75, false));
  house.add(box(8, 1.4, 2.4, wood, 5.6, 1.2, -1), box(6, 3.6, .3, dark, 5.6, 3.9, -1.4), box(5.6, 3.2, .05, lit(0xb24a52, .35), 5.6, 3.9, -1.22, false));
  house.add(box(1.2, 1.1, 1.2, mat(0xc65a34), 9.7, 1.05, 1.4));
  for (let i = 0; i < 5; i++) { const leaf = solid(new THREE.ConeGeometry(.3, 2.6, 8), mat(0x2d7d54, .7)); leaf.position.set(9.7 + (i - 2) * .26, 2.7, 1.4); leaf.rotation.z = (2 - i) * .28; house.add(leaf); }
  // the meter on the gable
  const meter = label(9.6, 3.7, 768, (x, w, h, left = 61) => {
    x.fillStyle = '#0d171d'; x.beginPath(); x.roundRect(0, 0, w, h, 34); x.fill();
    const text = Math.max(0, left).toFixed(1).padStart(5, '0'); let at = 46;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    [...text].forEach((c, i) => {
      if (c === '.') { x.fillStyle = '#eef3f4'; x.fillRect(at + 2, h - 74, 14, 14); at += 30; return; }
      x.fillStyle = i === text.length - 1 ? '#d8321f' : '#263944'; x.beginPath(); x.roundRect(at, 30, 112, h - 60, 16); x.fill();
      x.fillStyle = '#fff'; x.font = '200px "League Gothic", Impact, sans-serif'; x.fillText(c, at + 56, h / 2 + 10); at += 124;
    });
    x.fillStyle = '#ffd9a0'; x.font = '74px "League Gothic", Impact, sans-serif'; x.fillText('GB LEFT', w - 92, h / 2 + 4, 150);
  });
  meter.position.set(0, 16, 4.1); house.add(meter);
  // cables and what flows along them
  const router = v3(5.6, 9.6, .3), out = [v3(11.6, 9.6, .3), v3(14.5, 11, 0), v3(19, 21, -6)];
  const pcNet = [v3(-5.6, 3.1, 1.9), v3(-1.3, 3.1, 1.9), v3(-1.3, 9.6, 1.6), router, ...out];
  const phNet = [v3(-3.4, 10.1, .8), v3(-1, 11.6, 1), v3(2, 11.2, 1), router, ...out];
  const local = [v3(-5.6, 3.6, 2.2), v3(-1.9, 3.6, 2.2), v3(-1.9, 9.2, 1.9), v3(-3.4, 10.1, .9)];
  const cable = dark;
  for (const path of [pcNet.slice(0, 4), phNet.slice(0, 4), [router, out[0]]]) for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], c = solid(new THREE.CylinderGeometry(.07, .07, a.distanceTo(b), 6), cable, false);
    c.position.copy(a).add(b).multiplyScalar(.5); c.position.z -= .15; c.quaternion.setFromUnitVectors(v3(0, 1, 0), P.copy(b).sub(a).normalize()); house.add(c);
  }
  const redPc = stream(0xff4a34, 14), redPh = stream(0xff4a34, 11), teal = stream(0x35d3bd, 8);
  house.add(redPc.mesh, redPh.mesh, teal.mesh);
  // Three doors out, one per example app. Shut one and its dots stop.
  const doors = ['VIDEOS', 'GAMES', 'BACKUP'].map((word, i) => {
    const g = new THREE.Group(), hinge = new THREE.Group(); g.position.set((i - 1) * 7, 0, 10);
    g.add(box(.45, 7.4, .8, wood, -2.2, 3.7, 0), box(.45, 7.4, .8, wood, 2.2, 3.7, 0), box(4.85, .5, .8, wood, 0, 7.4, 0));
    const glow = box(3.9, 7, .1, lit(0xffb27d, .6), 0, 3.6, -.35, false); g.add(glow);
    const leaf = solid(slabGeo(3.9, 7, .35, .12, .05), mat(0xd8321f, .5)); leaf.position.set(1.95, 3.6, 0); hinge.position.set(-1.95, 0, .1); hinge.add(leaf);
    const knob = solid(new THREE.SphereGeometry(.22, 12, 8), lit(0xffd9a0, .5)); knob.position.set(3.3, 3.4, .35); hinge.add(knob);
    const name = label(3.6, 1.25, 360, (x, w, h) => { x.fillStyle = '#0d171d'; x.beginPath(); x.roundRect(0, 0, w, h, 24); x.fill(); x.fillStyle = '#fff3dc'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '96px "League Gothic", Impact, sans-serif'; x.fillText(word, w / 2, h / 2 + 6); });
    name.position.set(0, 8.5, .45); g.add(hinge, name);
    const dots = stream(0xff4a34, 6, .34); g.add(dots.mesh); group.add(g);
    return { g, hinge, glow, dots, k: 1 };
  });
  // Screens: real captures of the app with its sample data.
  const shots = [['see', 'doors', 17, 1200 / 1920, 0], ['check', 'check', 17, 1200 / 1920, 0], ['rules', 'rules', 17, 1080 / 1920, 0], ['rest', 'phone', 5.6, 1688 / 780, 6]].map(([id, file, w, r, x]) => {
    const o = screen(`/lastgig/img/${file}.webp`, w, w * r, .3); group.add(o); return { o, id, x, h: w * r, k: 0 };
  });
  let near = 0, left = 61, drawn = 61, font = false;
  return {
    group,
    update(dt, time, st) {
      const here = st.section.replace('lastgig-', ''), rate = st.still ? 99 : dt;
      near = approach(near, here === 'doors' ? 1 : 0, 4, rate);
      left = approach(left, here === 'rules' && controls.left !== 61 ? controls.left : 61.4, 8, rate);
      if (!font && document.fonts.check('20px "League Gothic"')) { font = true; drawn = -1; }
      if (Math.abs(left - drawn) > .05) meter.redraw(drawn = left);
      // Under the rules' line every app not on the list is paused.
      const saving = here === 'rules' && controls.left <= 10;
      redPc.run(pcNet, time, saving ? 0 : 1, rate); redPh.run(phNet, time, saving ? 0 : 1, rate); teal.run(local, time, 1, rate, 2.4);
      doors.forEach((d, i) => {
        d.k = approach(d.k, controls.doors[i] ? 1 : 0, 6, rate);
        d.g.position.y = lerp(-10.5, 0, near); d.g.visible = near > .02;
        d.hinge.rotation.y = -1.25 * d.k; d.glow.material.emissiveIntensity = .08 + .6 * d.k;
        d.dots.run([v3(0, 2.6, -.2), v3(.4, 2.6, 2.4), v3(1.6, 1.2, 5.6)], time + i, d.k > .5 ? near : 0, rate);
      });
      for (const s of shots) {
        s.k = approach(s.k, s.id === here ? 1 : 0, 5, rate); s.o.visible = s.k > .02;
        s.o.position.set(s.x, lerp(-s.h * .7, .9 + s.h / 2, s.k), 8);
      }
    }
  };
}

/* Boxcar: a toy train carrying files round between a laptop and a phone */
const KINDS = [['#2a7391', 'photo'], ['#6a48c9', 'video'], ['#ff7fb0', 'music'], ['#fff6e0', 'doc']];
function card(kind) {
  const [bg, what] = KINDS[kind];
  return label(1.9, 2.3, 190, (x, w, h) => {
    x.fillStyle = bg; x.beginPath(); x.roundRect(0, 0, w, h, 20); x.fill();
    x.fillStyle = what === 'doc' ? '#35606e' : '#fff';
    if (what === 'photo') { x.fillStyle = '#ffd060'; x.beginPath(); x.arc(w * .68, h * .28, 22, 0, 7); x.fill(); x.fillStyle = '#86c94f'; x.beginPath(); x.moveTo(8, h - 10); x.lineTo(w * .36, h * .48); x.lineTo(w * .56, h * .7); x.lineTo(w * .7, h * .56); x.lineTo(w - 8, h - 10); x.fill(); }
    if (what === 'video') { x.beginPath(); x.moveTo(w * .33, h * .3); x.lineTo(w * .74, h * .5); x.lineTo(w * .33, h * .7); x.fill(); }
    if (what === 'music') { x.fillStyle = '#18303a'; x.beginPath(); x.arc(w / 2, h / 2, w * .34, 0, 7); x.fill(); x.fillStyle = '#fff6e0'; x.beginPath(); x.arc(w / 2, h / 2, 16, 0, 7); x.fill(); }
    if (what === 'doc') for (let i = 0; i < 5; i++) x.fillRect(w * .18, h * (.22 + i * .13), w * (i === 4 ? .4 : .64), 12);
  });
}
function wheels(g, xs, z, r) {
  const geo = new THREE.CylinderGeometry(r, r, .4, 24); geo.rotateX(Math.PI / 2);
  const hub = new THREE.CylinderGeometry(r * .38, r * .38, .46, 16); hub.rotateX(Math.PI / 2);
  for (const x of xs) for (const s of [-z, z]) { const w = solid(geo, mat(0x18303a, .4)); w.position.set(x, r, s); const h = solid(hub, mat(0xffd060, .4), false); h.position.copy(w.position); g.add(w, h); }
}
export function boxcarSet(low) {
  const group = new THREE.Group(), RX = 14, RZ = 7.5, CZ = 0;
  const at = (a, out) => out.set(Math.cos(a) * RX, 0, CZ + Math.sin(a) * RZ);
  const ink = mat(0x18303a, .4), cream = mat(0xffdf8a, .45), yellow = mat(0xf6b52c, .45), red = mat(0xe4523b, .45);
  // track: two rails and the sleepers
  for (const off of [-.85, .85]) {
    const pts = Array.from({ length: 90 }, (_, i) => { const a = i / 90 * Math.PI * 2; return v3(Math.cos(a) * (RX + off), .34, CZ + Math.sin(a) * (RZ + off)); });
    group.add(solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 180, .11, 6, true), ink, false));
  }
  const ties = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .18, 2.6), mat(0x8a5a35, .8), 76); ties.receiveShadow = true; ties.frustumCulled = false;
  for (let i = 0; i < 76; i++) { const a = i / 76 * Math.PI * 2; at(a, P); Q.setFromAxisAngle(S.set(0, 1, 0), -Math.atan2(Math.cos(a) * RZ, -Math.sin(a) * RX)); ties.setMatrixAt(i, M.compose(P.setY(.14), Q, S.set(1, 1, 1))); }
  group.add(ties);
  // the engine and four wagons, one for each kind of thing
  const engine = new THREE.Group();
  const boiler = new THREE.CylinderGeometry(1.05, 1.05, 2.6, 28); boiler.rotateZ(Math.PI / 2);
  const b = solid(boiler, red); b.position.set(.5, 2, 0);
  const cab = solid(slabGeo(1.8, 2.8, 2.3, .3, .08), mat(0x2a7391, .45)); cab.position.set(-1.6, 2.4, 0);
  const funnel = solid(new THREE.CylinderGeometry(.55, .3, 1.3, 20), ink); funnel.position.set(1.1, 3.5, 0);
  engine.add(box(4.6, .45, 2.2, ink, -.2, 1, 0), b, cab, funnel, box(2.2, .3, 2.6, cream, -1.6, 3.95, 0));
  wheels(engine, [-1.6, .9], 1.15, .72);
  const puffs = Array.from({ length: 5 }, () => { const p = solid(new THREE.SphereGeometry(.55, 14, 10), mat(0xffffff, .9), false); engine.add(p); return p; });
  group.add(engine);
  const wagons = KINDS.map((_, i) => {
    const g = new THREE.Group(), load = new THREE.Group();
    g.add(box(3.1, 1.5, 2.1, yellow, 0, 1.55, 0), box(3.5, .35, 2.4, cream, 0, 2.4, 0), box(3.7, .25, .3, ink, 0, 1, 0));
    wheels(g, [-.9, .9], 1.12, .55);
    [[-.55, -.1, .12], [.55, .1, -.12]].forEach(([x, z, r], j) => { const c = card(i); c.position.set(x, 3.3 + j * .12, z + .4); c.rotation.z = r; load.add(c); const back = c.clone(); back.rotation.y = Math.PI; back.position.z -= .02; load.add(back); });
    g.add(load); group.add(g); return { g, load, k: 1 };
  });
  // laptop and phone, inside the ring
  const laptop = new THREE.Group(); laptop.position.set(-6.2, 0, -1.5); laptop.rotation.y = .28;
  const lid = solid(slabGeo(7, 4.8, .35, .35, .07), ink); lid.position.set(0, 3, -1.6); lid.rotation.x = -.14;
  const face = solid(new THREE.PlaneGeometry(6.4, 4.2), lit(0x7fd6ff, .45), false); face.position.z = .2; lid.add(face);
  laptop.add(box(7.4, .45, 4.2, mat(0xc8d0d4, .3), 0, .35, .4), lid);
  const phone = new THREE.Group(); phone.position.set(6.2, 0, -1.5); phone.rotation.y = -.28;
  const body = solid(slabGeo(3.4, 6.4, .5, .6, .1), ink); body.position.y = 3.4;
  phone.add(body, box(2.9, 5.6, .06, lit(0xffd060, .45), 0, 3.4, .29, false));
  group.add(laptop, phone);
  // the link: arcs over the gap, only between these two
  const arcs = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.TorusGeometry(3.2 + i * 1.25, .16, 8, 60, Math.PI * .62), lit(0xffffff, .7)); m.position.set(0, 2.2, -1.5); m.rotation.z = Math.PI * .19; group.add(m); return m; });
  // the router, left out: behind, with its cable lying loose
  const router = new THREE.Group(); router.position.set(1, 0, -15);
  router.add(box(4.4, 1.3, 2.4, mat(0x6d7f86, .6), 0, .9, 0), box(.25, 2.4, .25, ink, -1.6, 2.5, 0), box(.25, 2.4, .25, ink, 1.6, 2.5, 0));
  router.add(solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(2.2, .8, 0), v3(4, .15, 1), v3(3.4, .15, 3.4), v3(5.6, .15, 4)]), 30, .14, 6), ink), box(.9, .5, .6, ink, 5.9, .25, 4.1));
  group.add(router);
  // trees
  for (const [x, z, s] of [[-20, -8, 1.3], [-17, 6, .9], [19, -5, 1.1], [21, 8, .8], [-9, -16, 1.5], [0, -20, 1.1], [17, -19, 1.4]]) {
    const t = solid(new THREE.ConeGeometry(2, 4.6, 14), mat(0x2f7d4a, .8), !low); t.position.set(x, 3.4 * s, z); t.scale.setScalar(s);
    group.add(t, box(.6 * s, 1.4 * s, .6 * s, mat(0x7a4a2c), x, .7 * s, z, !low));
  }
  // river and drawbridge, across the front of the ring
  const river = new THREE.Group();
  river.add(box(4.6, .1, 9, mat(0x2f9fc4, .2), 0, .06, RZ, false));
  const deck = new THREE.Group(); deck.position.set(-2.4, .4, RZ); deck.add(box(4.8, .3, 2.8, red, 2.4, 0, 0), box(4.8, .12, .14, ink, 2.4, .2, -.85), box(4.8, .12, .14, ink, 2.4, .2, .85));
  river.add(deck, box(.6, 2.6, .6, ink, -2.6, 1.3, RZ - 1.9), box(.6, 2.6, .6, ink, -2.6, 1.3, RZ + 1.9)); group.add(river);
  // pairing: an example six digit code on tiles
  const code = new THREE.Group();
  [...'483920'].forEach((d, i) => {
    const t = solid(slabGeo(2.2, 3.2, .5, .35, .08), ink), n = label(2.1, 3, 210, (x, w, h) => { x.fillStyle = '#fff6e0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '250px "League Gothic", Impact, sans-serif'; x.fillText(d, w / 2, h / 2 + 14); });
    n.position.z = .3; t.add(n); t.position.x = (i - 2.5) * 2.45 + (i > 2 ? .45 : -.45); code.add(t);
  });
  code.position.z = 2; group.add(code);
  let run = 1.9, pair = 0, bridge = 0, away = 0, up = 0, font = false, riv = 0;
  return {
    group,
    update(dt, time, st) {
      const here = st.section.replace('boxcar-', ''), rate = st.still ? 99 : dt;
      if (!font && document.fonts.check('20px "League Gothic"')) { font = true; code.children.forEach(t => t.children[0].redraw()); }
      riv = approach(riv, here === 'drop' ? 1 : 0, 4, rate); river.visible = riv > .02; river.position.y = lerp(-3, 0, riv);
      const down = here !== 'drop' || controls.wifi;
      up = approach(up, down ? 0 : 1, 5, rate); deck.rotation.z = up * 1.15;
      // Angles grow clockwise from the right, so along the front the train runs right to left,
      // and it waits just before the bridge (which it reaches from the right) while the link is down.
      const STOP = Math.PI / 2 - .27, was = run;
      if (!st.still) {
        run += dt * .34;
        if (!down) { const gate = STOP + Math.PI * 2 * Math.ceil((was - STOP) / (Math.PI * 2)); run = Math.min(run, Math.max(was, gate)); }
      } else run = !down ? STOP : here === 'load' ? 2.55 : 2.3;
      // Speed along the ring is not even, so wagons are spaced by distance.
      let a = run; const back = d => { for (let k = 0; k < 8; k++) a -= d / 8 / Math.hypot(Math.sin(a) * RX, Math.cos(a) * RZ); };
      const put = o => { at(a, o.position); o.rotation.y = -Math.atan2(Math.cos(a) * RZ, -Math.sin(a) * RX); o.position.y = .1; };
      put(engine); back(4.6);
      wagons.forEach((w, i) => { put(w.g); back(4); w.k = approach(w.k, controls.cargo[i] ? 1 : 0, 6, rate); w.load.visible = w.k > .03; w.load.position.y = (1 - w.k) * 5; w.load.scale.setScalar(Math.max(.001, w.k)); });
      puffs.forEach((p, i) => { const f = (time * .7 + i / 5) % 1; p.position.set(1.1 - f * 2.4, 4.4 + f * 2.6, 0); p.scale.setScalar(.3 + f * .9 - Math.max(0, f - .7) * 3.6); p.visible = !st.still; });
      pair = approach(pair, here === 'pair' ? 1 : 0, 5, rate); code.visible = pair > .02; code.position.y = lerp(-3, 9.4, pair);
      bridge = approach(bridge, here === 'link' ? 1 : .35, 4, rate);
      arcs.forEach((m, i) => { const p = st.still ? 1 : .75 + .25 * Math.sin(time * 3 - i * 1.1); m.scale.setScalar(Math.max(.001, smooth(0, 1, clamp(bridge * 1.3 - i * .1)) * (.96 + .04 * p))); m.visible = down && pair < .5; });
      away = approach(away, here === 'link' ? 1 : 0, 4, rate); router.position.z = lerp(-19, -11, away);
    }
  };
}
