// The film set for Orbit: the app's Home screen as a little solar system. Your device is in the middle, the eight
// apps circle it on living planets, and the new versions wait as parcels on a small moon until you wind it up.
// The wind-up follows the app's own (ui/scene/windup.js). Nothing here makes a sound.
import * as THREE from '../vendor/three-0.180/three.module.min.js';
import { createWorlds } from './planets.js?v=09811e828a';
import { controls } from './sets.js?v=09811e828a';
import { mat, solid, clamp, lerp, approach, rng } from './kit.js?v=09811e828a';

const TAU = Math.PI * 2, v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const smooth = k => k * k * (3 - 2 * k), out3 = k => 1 - (1 - k) ** 3, in2 = k => k * k;
// id, name, colour, on a PC, on a phone
const APPS = [['vortexmc', 'VortexMC', '#f7a830', 1, 0], ['ledger', 'Ledger', '#ff7a3d', 0, 1], ['cueform', 'Cueform', '#8593ff', 1, 1], ['grabbit', 'Grabbit', '#7f97ff', 1, 1],
  ['vidsize', 'VidSize', '#ffc845', 1, 1], ['lastgig', 'Lastgig', '#e8503f', 1, 1], ['boxcar', 'Boxcar', '#36b8d4', 1, 1],
  ['sleeve', 'Sleeve', '#ff9fb9', 0, 1, true]]; // the last one: not released, so no parcel comes for it
const CENTRE = v3(0, 9, 0);

function canvasPlane(w, h, px, draw) {
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w);
  const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  o.redraw = v => { x.clearRect(0, 0, c.width, c.height); draw(x, c.width, c.height, v); t.needsUpdate = true; };
  return o;
}

export function orbitSet(low) {
  const group = new THREE.Group(), { worlds, glow, plain } = createWorlds(THREE);
  const r = rng(11);

  // stars
  const n = low ? 500 : 900, at = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = r() * TAU, y = r() * 1.4 - .4, d = 150 + r() * 90; at.set([Math.cos(a) * d, y * d * .6, Math.sin(a) * d], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(at, 3));
  group.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#e9f6ef', size: 1.6, sizeAttenuation: false, fog: false })));

  // your device
  const sun = new THREE.Group(); sun.position.copy(CENTRE); group.add(sun);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), plain('#e9f1e6', { roughness: .42 }));
  const face = canvasPlane(1.75, 1.75, 320, (c, w, h, phone) => {
    c.strokeStyle = c.fillStyle = '#0b3b40'; c.lineCap = c.lineJoin = 'round';
    c.save(); c.translate(100, 50); c.scale(5, 5); c.lineWidth = 1.8; c.stroke(new Path2D(phone ? 'M8 3h8v18H8zM11 18h2' : 'M5 5h14v10H5zM2.5 19h19')); c.restore();
    c.font = '700 44px "Instrument Sans",system-ui,sans-serif'; c.textAlign = 'center'; c.fillText(phone ? 'This phone' : 'This PC', 160, 220);
  });
  face.position.z = 1.02; face.redraw(false);
  sun.add(glow('#c8fff0', 4.6, .5), ball, face);

  // the worlds
  const W = APPS.map(([id, name, color, pc, phone, soon], i) => {
    const o = worlds[id], g = new THREE.Group(); g.add(o.g); group.add(g);
    const tag = canvasPlane(5.6, 1.5, 448, (c, w, h) => {
      c.font = '400 84px "League Gothic",Impact,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.shadowColor = '#04262b'; c.shadowBlur = 14; c.fillStyle = '#fff6dc'; c.fillText(name, w / 2, h / 2); c.fillText(name, w / 2, h / 2);
    });
    tag.redraw(); group.add(tag);
    const ring = i * 3 % APPS.length; // neighbours in the list sit apart
    return { id, color, o, g, tag, ring, made: [pc, phone], soon, bump: 0, sat: 1 };
  });

  // the depot moon and one parcel for each app
  const moon = new THREE.Group(); group.add(moon);
  const rock = new THREE.IcosahedronGeometry(1, 3), rp = rock.attributes.position, q = v3();
  for (let i = 0; i < rp.count; i++) { q.fromBufferAttribute(rp, i); const k = Math.sin(q.x * 5 + 1) * Math.sin(q.y * 6) * Math.sin(q.z * 5 + 2); q.multiplyScalar(1 + Math.min(0, k) * .16); rp.setXYZ(i, q.x, q.y, q.z); }
  rock.computeVertexNormals();
  const stone = new THREE.Mesh(rock, plain('#6d7f92', { flatShading: true, roughness: .8 })); moon.add(glow('#b9d4ff', 5, .45), stone); moon.scale.setScalar(1.35);
  const crates = W.map(w => {
    const g = new THREE.Group(), band = plain('#fff4dc');
    g.add(solid(new THREE.BoxGeometry(1, 1, 1), plain(w.color, { emissive: w.color, emissiveIntensity: .25 }), false), new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, .22), band), new THREE.Mesh(new THREE.BoxGeometry(.22, 1.05, 1.05), band));
    group.add(g); return { g, w, state: 'moon', pos: v3() };
  });

  // the winding ring
  const gold = mat(0xc98a2e, .3, .35), dial = new THREE.Group(), N = 28; sun.add(dial);
  const torus = new THREE.Mesh(new THREE.TorusGeometry(1.36, .075, 14, 80), gold), pegs = new THREE.InstancedMesh(new THREE.BoxGeometry(.07, .2, .1), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }), N), m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), c = new THREE.Color();
  for (let i = 0; i < N; i++) { const a = i / N * TAU; pegs.setMatrixAt(i, m4.compose(v3(Math.sin(a) * 1.62, Math.cos(a) * 1.62, 0), qq.setFromAxisAngle(v3(0, 0, 1), -a), v3(1, 1, 1))); pegs.setColorAt(i, c.set('#3f7f7c')); }
  const handle = new THREE.Group(), arm = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .5, 12), gold), knob = new THREE.Mesh(new THREE.SphereGeometry(.24, 24, 18), mat(0xffcf6a, .25));
  arm.position.y = 1.58; knob.position.y = 1.86; handle.add(arm, knob); dial.add(torus, handle); sun.add(pegs);

  // the ring the worlds ride
  const path = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 120 }, () => v3())), new THREE.LineBasicMaterial({ color: '#bfe8df', transparent: true, opacity: .28 }));
  path.frustumCulled = false; group.add(path);

  // bursts
  const SP = 220, sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }), SP), pool = Array.from({ length: SP }, () => ({ p: v3(), v: v3(), t: 1, max: 1, size: 0 }));
  sparks.frustumCulled = false; group.add(sparks); let next = 0;
  for (let i = 0; i < SP; i++) sparks.setColorAt(i, c.set('#fff'));
  const burst = (p, colors, count) => { for (let i = 0; i < count; i++) { const k = next++ % SP, s = pool[k]; s.p.copy(p); s.v.set(r() - .5, r() - .5, r() - .5).normalize().multiplyScalar(4 + r() * 7); s.t = 0; s.max = .6 + r() * .6; s.size = .2 + r() * .25; sparks.setColorAt(k, c.set(colors[i % colors.length])); } sparks.instanceColor.needsUpdate = true; };

  /* The wind-up: a small timeline. charge is how far the spring is wound, speed how fast the ring whirls. */
  const S = { turn: .5, angle: 0, charge: 0, squeeze: 1, speed: 0, job: null };
  const jobs = new Set();
  const tween = (sec, f) => new Promise(done => jobs.add({ t: 0, sec, f, done, epoch }));
  let epoch = 0, lit = -1, asked = controls.wind, poked = 0, before = '';
  const reset = () => { epoch++; jobs.clear(); S.job = null; S.charge = 0; S.speed = 0; S.squeeze = 1; for (const b of crates) b.state = 'moon'; };
  const deliver = b => { b.state = 'done'; b.w.bump = 1; };
  async function windUp() {
    reset(); const mine = S.job = ++epoch; const alive = () => mine === S.job;
    let was = 0;
    await tween(.95, k => { const v = smooth(k) * TAU * 1.1, d = v - was; was = v; S.charge = smooth(k); S.angle += d; S.turn -= d * .22; S.squeeze = 1 - .17 * S.charge; });
    if (!alive()) return;
    await tween(.2, () => { });
    const full = S.charge;
    await tween(.6, k => { const x = full * (1 - out3(k)); S.angle -= (S.charge - x) * TAU * 3; S.charge = x; S.speed = 5.2 * smooth(k); S.squeeze = lerp(.83, 1.07, smooth(k)); });
    if (!alive()) return;
    const mineToo = crates.filter(b => b.w.made[+controls.phone] && !b.w.soon);
    await tween(1.35, k => mineToo.forEach((b, i) => {
      const e = clamp(k * 1.5 - i * .07); if (e <= 0) return; b.state = 'fly';
      const a = 1.1 - e * 5.4, rr = lerp(13, 8, smooth(e)), near = smooth(clamp((k - .62) / .38));
      b.pos.set(CENTRE.x + Math.cos(a) * rr, CENTRE.y + Math.sin(a) * rr * .72, 4 + Math.sin(a) * 2).lerp(q.copy(b.w.g.position).setY(b.w.g.position.y + 2.6), near);
    }));
    if (!alive()) return;
    tween(mineToo.length * .27, k => { S.speed = lerp(5.2, .06, out3(k)); S.squeeze = lerp(1.07, 1, k); });
    for (const b of mineToo) {
      tween(.24, k => { b.state = 'drop'; b.pos.copy(b.w.g.position).setY(b.w.g.position.y + 2.6 * (1 - in2(k))); if (k >= 1) { deliver(b); burst(b.w.g.position, ['#ffb52e', '#fff4dc', b.w.color], 26); b.w.o.poke(); } });
      await tween(.27, () => { }); if (!alive()) return;
    }
    await tween(.5, () => { }); if (!alive()) return;
    S.speed = 0; S.job = null;
  }

  function place(i, turn, tall, out) { // where ring place i is: a flat ring on a phone would look squashed, so it stands up there
    const a = turn + i / APPS.length * TAU, rx = (tall ? 8.4 : 12.2) * S.squeeze, ry = (tall ? 8.6 : 5.6) * S.squeeze;
    return out.set(CENTRE.x + Math.cos(a) * rx, CENTRE.y - Math.sin(a) * ry, CENTRE.z + Math.sin(a) * 4.5 * S.squeeze);
  }
  let font = false;
  return {
    group,
    update(dt, time, st) {
      const here = st.section.replace('orbit-', ''), still = st.still, rate = still ? 99 : dt, tall = innerWidth < innerHeight * 1.05, phone = !!controls.phone;
      if (!font && document.fonts.check('20px "League Gothic"') && document.fonts.check('700 20px "Instrument Sans"')) { font = true; W.forEach(w => w.tag.redraw()); face.userData.phone = null; }
      if (face.userData.phone !== phone) { face.userData.phone = phone; face.redraw(phone); if (S.job) reset(); }
      // The wind-up starts when you arrive at it, and again whenever the button is pressed. With motion off it is just done.
      const press = controls.wind !== asked; asked = controls.wind;
      if (still) { if (S.job) reset(); if (here === 'windup') for (const b of crates) b.state = b.w.made[+phone] ? 'done' : 'moon'; else if (before === 'windup') reset(); }
      else if (press || (here === 'windup' && before !== 'windup')) windUp();
      else if (here !== 'windup' && before === 'windup') reset();
      before = here;
      for (const j of jobs) { if (j.epoch > epoch) continue; j.t = Math.min(1, j.t + dt / j.sec); j.f(j.t); if (j.t >= 1) { jobs.delete(j); j.done(); } }
      if (!still) S.turn += dt * (.05 + S.speed);
      // drawn bigger than the shot list's distance allows for, and bigger still on a phone
      const grow = tall ? 1.32 : 1.1; group.scale.setScalar(grow); group.position.copy(CENTRE).multiplyScalar(1 - grow); if (tall) group.position.y += 2.3;
      if (controls.poke.n !== poked) { poked = controls.poke.n; const w = W.find(x => x.id === controls.poke.id); if (w) { w.o.poke(); w.bump = 1; burst(w.g.position, ['#fff4dc', w.color], 18); } }

      const size = tall ? 2.9 : 3.3; ball.scale.setScalar(1); sun.scale.setScalar(size);
      dial.rotation.z = -S.angle + (S.job || still ? 0 : Math.sin(time * 1.4) * .05);
      const on = Math.round(S.charge * N); if (on !== lit) { lit = on; for (let i = 0; i < N; i++) pegs.setColorAt(i, c.set(i < on ? '#ffcf6a' : '#3f7f7c')); pegs.instanceColor.needsUpdate = true; }

      const a = path.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) { place(0, i / a.count * TAU, tall, q); a.setXYZ(i, q.x, q.y, q.z); }
      a.needsUpdate = true;
      for (const w of W) {
        const made = w.made[+phone];
        w.sat = approach(w.sat, made ? 1 : .08, 6, rate); w.o.look.sat.value = w.sat; w.o.look.bri.value = lerp(.55, 1, w.sat);
        w.bump = still ? 0 : Math.max(0, w.bump - dt * 1.6); w.o.look.flash.value = w.bump * .4;
        place(w.ring, S.turn, tall, w.g.position);
        const k = (tall ? .72 : .84) * (1 + Math.sin(w.bump * Math.PI) * .18); w.g.scale.setScalar(k);
        w.o.spin(time + w.ring * 3, still ? 0 : dt, clamp(w.bump * 1.4 + S.speed / 9));
        w.o.g.rotation.y = w.o.g.userData.sway || 0;
        w.tag.position.copy(w.g.position); w.tag.position.y -= w.o.r * k + .7; w.tag.position.z += 1; w.tag.quaternion.identity(); w.tag.lookAt(st.cam); w.tag.scale.setScalar(tall ? 1.15 : 1);
      }
      moon.position.set(tall ? 6.4 : 12.5, tall ? 19.8 : 17.6, -3); stone.rotation.y = time * .25;
      crates.forEach((b, i) => {
        b.g.visible = b.state !== 'done' && !!b.w.made[+phone] && !b.w.soon;
        if (b.state === 'moon') { const an = time * .5 + i / crates.length * TAU; b.pos.set(Math.cos(an) * 2.5, Math.sin(an * 2 + i) * .3, Math.sin(an) * 2.5).add(moon.position); }
        b.g.position.copy(b.pos); b.g.rotation.set(time * .6 + i, time * .9 + i, 0); b.g.scale.setScalar(b.state === 'moon' ? .62 : 1.05);
      });
      pool.forEach((s, i) => { s.t = Math.min(s.max, s.t + dt); s.p.addScaledVector(s.v, dt); s.v.y -= 6 * dt; const k = s.t >= s.max || still ? 0 : s.size * (1 - s.t / s.max); sparks.setMatrixAt(i, m4.compose(s.p, qq.identity(), q.setScalar(k))); });
      sparks.instanceMatrix.needsUpdate = true;
    }
  };
}
