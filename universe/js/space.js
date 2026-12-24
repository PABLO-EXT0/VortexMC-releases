// The universe hub: where each world sits, the tour camera, and the space half of every flight.
import * as THREE from '../vendor/three-0.180/three.module.min.js';
import { createUniverse } from './universe.js?v=09811e828a';
import { ENV } from './path.js?v=09811e828a';
import { ORDER, RING, R, UNDER, ringOf, ringAt } from './map.js?v=09811e828a';

// a is the top of the sky, b the horizon, n the clouds. A world's sky is the sky of its page.
const hex = c => '#' + c.getHexString();
const near = (id, n, amt, stars) => ({ a: hex(ENV[id].top), b: hex(ENV[id].horizon), n, amt, stars });
const SKY = {
  hub: { a: '#02141d', b: '#0b4450', n: '#c2506b', amt: .85, stars: 1 },
  orbit: near('orbit', '#2c8c86', .8, 1),
  vortexmc: near('vortexmc', '#46c9b6', .6, .6), ledger: near('ledger', '#ffffff', .9, 0), cueform: near('cueform', '#7d97ff', .6, .6),
  grabbit: near('grabbit', '#fff1f0', .8, 0), vidsize: near('vidsize', '#fff3c4', .8, 0),
  lastgig: near('lastgig', '#e08a72', .8, .5), boxcar: near('boxcar', '#ffffff', .9, 0),
  sleeve: near('sleeve', '#d9607f', .7, .8)
};
const smooth = t => t * t * (3 - 2 * t), clamp = t => Math.min(1, Math.max(0, t));

export function createSpace(gl, hub) {
  const U = createUniverse(THREE), { scene, camera, worlds } = U;
  const v = new THREE.Vector3(), v2 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), O = new THREE.Vector3(), white = new THREE.Color('#fff');
  const mk = () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 50, x: 0, y: 0 }), cp = (o, s) => { o.p.copy(s.p); o.q.copy(s.q); o.fov = s.fov; o.x = s.x; o.y = s.y; return o; };
  const cur = mk(), g1 = mk(), g2 = mk(), goal = mk(), from = mk(), m4 = new THREE.Matrix4(), prev = new THREE.Vector3(), vel = new THREE.Vector3(), roll = new THREE.Quaternion(), eu = new THREE.Euler();
  const colors = n => { const s = SKY[n]; return { a: U.rgb(s.a), b: U.rgb(s.b), n: U.rgb(s.n), amt: s.amt, stars: s.stars, f: new THREE.Color(s.b) }; };
  const SK = Object.fromEntries(Object.keys(SKY).map(n => [n, colors(n)]));
  const mix = (o, A, B, t) => { for (const c of ['a', 'b', 'n']) o[c].lerpVectors(A[c], B[c], t); o.amt = A.amt + (B.amt - A.amt) * t; o.stars = A.stars + (B.stars - A.stars) * t; o.f.lerpColors(A.f, B.f, t); return o; };
  const live = colors('hub'), want = colors('hub'), fromC = colors('hub');
  let W = 1, H = 1, tall = false, leg = null, focus = null, time = 0;
  const room = () => tall ? 1.22 : Math.min(1.35, Math.max(1, 1.62 / (W / H)));
  const lens = () => tall ? 62 : 50;

  function around(o, n, d, yaw, pitch, x, y) { // a pose circling one world
    const w = worlds[n].at; v.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(d).applyQuaternion(w.quaternion);
    o.p.copy(w.position).add(v); o.q.setFromRotationMatrix(m4.lookAt(o.p, w.position, up)); o.fov = lens(); o.x = x; o.y = y; return o;
  }
  const map = o => { o.p.set(Math.sin(hub.yaw) * 5 + hub.mx * .5, Math.sin(hub.pitch) * 4 - hub.my * .35, 0); o.q.setFromRotationMatrix(m4.lookAt(o.p, v2.set(0, 0, -20), up)); o.fov = lens(); o.x = o.y = 0; };
  const stop = (o, i) => i < 1 ? map(o) : around(o, ORDER[i - 1], (tall ? 9.2 : 8 * room()) * Math.max(1, R[ORDER[i - 1]] / 2.6), hub.yaw + hub.mx * .08, .06 + hub.pitch - hub.my * .05, tall ? 0 : .2, tall ? .17 : 0);
  function blend(o, A, B, e, arc) {
    o.p.lerpVectors(A.p, B.p, e); const s = Math.sin(e * Math.PI), far = A.p.distanceTo(B.p); o.p.z += s * far * arc; o.p.y += s * far * arc * .25;
    o.q.slerpQuaternions(A.q, B.q, e); o.fov = A.fov + (B.fov - A.fov) * e + s * Math.min(24, far * 1.6); o.x = A.x + (B.x - A.x) * e; o.y = A.y + (B.y - A.y) * e; return o;
  }
  function touring() { // the pose and light the hub wants right now
    arrange();
    const i = Math.min(ORDER.length - 1, Math.floor(hub.tour)), f = smooth(hub.tour - i), nm = j => j ? ORDER[j - 1] : 'hub';
    stop(g1, i); stop(g2, i + 1); blend(goal, g1, g2, f, i ? .3 : 0); mix(want, SK[nm(i)], SK[nm(i + 1)], f);
  }
  const touch = n => Math.max(3.1, R[n] * 1.3); // how close to a world's centre a flight gets before the clouds close
  // The ring, in pixels, and the same places in space. Every world keeps its real size: distance makes it small.
  let ring = null, mapAt = 0;
  const path = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 160 }, () => new THREE.Vector3())), new THREE.LineBasicMaterial({ color: '#bfe8df', transparent: true, opacity: .22, fog: false, depthWrite: false }));
  path.frustumCulled = false; scene.add(path);
  const spot = (out, sx, sy, rpx, radius) => { const hh = Math.tan(lens() * Math.PI / 360), d = radius * H / 2 / (rpx * hh); return out.set((sx / W * 2 - 1) * hh * d * W / H, (1 - sy / H * 2) * hh * d, -d); };
  function arrange() {
    if (!ring) return;
    const put = (n, x, y, r) => { const w = worlds[n].at; spot(w.position, x, y, r, R[n]); w.quaternion.setFromRotationMatrix(m4.lookAt(O, w.position, up)); };
    put('orbit', ring.cx, ring.cy, ring.sun);
    RING.forEach((n, i) => { const at = ringAt(ring, i, hub.turn); put(n, at.x, at.y, at.r); });
  }
  function drawPath() {
    const a = path.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) { const at = ringAt(ring, 0, i / a.count * Math.PI * 2); spot(v2, at.x, at.y, at.r, 2.6); a.setXYZ(i, v2.x, v2.y, v2.z); }
    a.needsUpdate = true;
  }

  return {
    U, worlds, resize(w, h, t) {
      W = w; H = h; tall = t; camera.aspect = W / H; U.starU.px.value = gl.getPixelRatio();
      ring = ringOf(W, H, tall, hub.intro()); arrange(); drawPath();
      scene.fog.near = 26; scene.fog.far = 150;
    },
    opening() { cur.p.set(0, 3, 16); cur.q.identity(); cur.fov = 70; cp(from, cur); mix(fromC, SK.hub, SK.hub, 0); leg = { kind: 'open' }; },
    // kind: dive (hub to a world), pull (a world back to the hub), hop (world to world), home (the tour back to the map)
    begin(kind, a, b) {
      if (kind === 'pull' || kind === 'hop') { arrange(); around(cur, a, touch(a), 0, .1, 0, 0); mix(live, SK[a], SK[a], 0); prev.copy(cur.p); for (const n of ORDER) worlds[n].gone = n === a ? 0 : 1; }
      cp(from, cur); mix(fromC, live, live, 0); leg = { kind, a, b };
    },
    flight(k) {
      const { kind, a, b } = leg;
      if (kind === 'dive') {
        focus = a; around(goal, a, touch(a), 0, .1, 0, 0); mix(want, SK[a], SK[a], 0);
        const e = Math.pow(k, 1.9), turn = smooth(clamp(k * 1.7));
        cur.p.lerpVectors(from.p, goal.p, e); cur.q.slerpQuaternions(from.q, m4q(cur.p, worlds[a].at.position), turn);
        cur.fov = from.fov + (goal.fov - from.fov) * k + e * 8; cur.x = from.x * (1 - turn); cur.y = from.y * (1 - turn);
        eu.set(0, 0, Math.sin(k * Math.PI) * .13); cur.q.multiply(roll.setFromEuler(eu)); mix(live, fromC, want, smooth(clamp(k * 1.25)));
      } else if (kind === 'hop') {
        focus = k < .3 ? a : k > .6 ? b : null; arrange(); around(goal, b, touch(b), 0, .1, 0, 0);
        const e = k + Math.sin(k * 2 * Math.PI) * .09, m = 1 - e; g1.p.addVectors(from.p, goal.p).multiplyScalar(.5).setZ(Math.max(from.p.z, goal.p.z) + 13);
        cur.p.copy(from.p).multiplyScalar(m * m).addScaledVector(g1.p, 2 * m * e).addScaledVector(goal.p, e * e);
        cur.q.slerpQuaternions(m4q(cur.p, worlds[a].at.position).clone(), m4q(cur.p, worlds[b].at.position), smooth(clamp((k - .18) / .5)));
        cur.fov = lens() + 16 * Math.abs(1 - 2 * k); cur.x = cur.y = 0;
        k < .5 ? mix(live, SK[a], SK.hub, smooth(k * 2)) : mix(live, SK.hub, SK[b], smooth(k * 2 - 1));
      } else { // pull, home and open: out to wherever the hub camera is
        focus = null; touring(); const e = kind === 'pull' ? 1 - Math.pow(1 - k, 3) : U.ease(k);
        blend(cur, from, goal, e, 0); mix(live, fromC, want, smooth(clamp(k * 1.15)));
      }
    },
    cruise() { leg = null; focus = null; touring(); cp(cur, goal); mix(live, want, want, 0); },
    draw(dt, calm) {
      if (!calm) time += dt;
      camera.position.copy(cur.p); camera.quaternion.copy(cur.q); camera.fov = cur.fov;
      camera.setViewOffset(W, H, -cur.x * W, cur.y * H, W, H); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      v.copy(cur.p).sub(prev).divideScalar(Math.max(dt, .008)); prev.copy(cur.p); vel.lerp(calm ? O : v, calm ? 1 : .25); const sp = vel.length();
      U.dustU.vel.value.copy(vel).multiplyScalar(.05).clampLength(0, 5); if (sp < .8) U.dustU.vel.value.set(0, .02, 0);
      U.dustU.cam.value.copy(cur.p); U.dustU.o.value = (.16 + Math.min(.6, sp * .03)) * (.3 + live.stars * .7); U.dust.visible = !calm;
      U.skyU.a.value.copy(live.a); U.skyU.b.value.copy(live.b); U.skyU.n.value.copy(live.n); U.skyU.amt.value = live.amt; U.starU.o.value = live.stars; scene.fog.color.copy(live.f);
      U.sky.position.copy(cur.p); U.stars.position.copy(cur.p); U.hemi.groundColor.copy(live.f); U.rim.color.copy(live.f).lerp(white, .35);
      v.set(-6, 7, 6).applyQuaternion(cur.q); U.key.position.copy(cur.p).add(v); U.key.target.position.copy(cur.p); v.set(7, -3, -5).applyQuaternion(cur.q); U.rim.position.copy(cur.p).add(v); U.rim.target.position.copy(cur.p); U.key.target.updateMatrixWorld(); U.rim.target.updateMatrixWorld();
      const s = calm ? 1 : Math.min(1, dt * 5), at = Math.round(hub.tour);
      // The path shows on the map only: not on the way to a world, and not on the tour.
      mapAt += ((!focus && leg?.kind !== 'hop' && hub.tour < .25 ? 1 : 0) - mapAt) * (calm ? 1 : Math.min(1, dt * 4));
      path.material.opacity = .22 * mapAt; path.visible = mapAt > .02;
      for (let i = 0; i < ORDER.length; i++) {
        const n = ORDER[i], w = worlds[n]; w.hover += ((!leg && hub.hot === i ? 1 : 0) - w.hover) * s;
        // The world you are visiting stays; the others shrink away so nothing sits behind the words.
        const gone = focus ? (n === focus ? 0 : 1) : leg?.kind === 'hop' ? 0 : at > 0 && i !== at - 1 ? smooth(Math.max(0, 1 - Math.abs(hub.tour - at) / .42)) : 0;
        w.gone = calm ? gone : (w.gone || 0) + (gone - (w.gone || 0)) * Math.min(1, dt * 7);
        w.at.scale.setScalar(Math.max(.001, (1 + w.hover * .09) * (1 - w.gone))); w.at.updateMatrixWorld();
        v.copy(w.at.position).project(camera); const seen = v.z < 1 && Math.abs(v.x) < 1.9 && Math.abs(v.y) < 1.9; w.at.visible = seen && w.gone < .99; w.ok = seen && w.gone < .5;
        w.sx = (v.x * .5 + .5) * W; w.sy = (.5 - v.y * .5) * H; w.sr = R[n] / (cur.p.distanceTo(w.at.position) * Math.tan(cur.fov * Math.PI / 360)) * H / 2;
        if (w.at.visible) { w.spin(time + i * 3, dt, calm); w.g.rotation.y = w.g.userData.sway || 0; w.g.rotation.x = w.g.userData.pitch || 0; }
      }
      gl.toneMapping = THREE.NoToneMapping; gl.toneMappingExposure = 1;
      gl.render(scene, camera);
    },
    // Which world is under this point on the screen?
    hit(x, y) { let b = null, bd = 1e9; ORDER.forEach((n, i) => { const w = worlds[n], d = Math.hypot(w.sx - x, w.sy - y); if (w.ok && d < Math.max(34, w.sr * .92) && d / w.sr < bd) { bd = d / w.sr; b = i; } }); return b; },
    // The sun carries its name on its face; the others have it underneath.
    marks: () => ORDER.map((n, i) => { const w = worlds[n]; return [w.sx, n === 'orbit' ? w.sy - hub.half(i) : w.sy + w.sr * (UNDER[n] || (tall ? .98 : 1.02))]; })
  };
  function m4q(p, t) { return g2.q.setFromRotationMatrix(m4.lookAt(p, t, up)); }
}
