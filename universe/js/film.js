// The film sets: light, sky, ground and the scroll camera. One set is on stage at a time.
import * as THREE from '../vendor/three-0.180/three.module.min.js';
import { vortexSet, ledgerSet, cueformSet, grabbitSet, vidsizeSet } from './sets.js?v=09811e828a';
import { orbitSet } from './orbitset.js?v=09811e828a';
import { lastgigSet, boxcarSet } from './homes.js?v=09811e828a';
import { sleeveSet } from './deckset.js?v=09811e828a';
import { KEYS, Shot, blankPose, poseAsKey } from './path.js?v=09811e828a';
import { pending, screens, fadeScreen, smooth, clamp, lerp } from './kit.js?v=09811e828a';

const BUILD = { orbit: orbitSet, vortexmc: vortexSet, ledger: ledgerSet, cueform: cueformSet, grabbit: grabbitSet, vidsize: vidsizeSet, lastgig: lastgigSet, boxcar: boxcarSet, sleeve: sleeveSet };
const HIGH = new THREE.Vector3(0, 84, 46); // how far above its first frame a page's camera comes in

export function createFilm(gl, small) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .3, 500);
  scene.fog = new THREE.Fog(0, 40, 120);
  scene.environment = studioLight(gl); scene.environmentIntensity = .55;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.15); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff3dc, 2.7);
  key.castShadow = true; key.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 1, far: 170 });
  key.shadow.bias = -.0006; key.shadow.normalBias = .12; key.shadow.radius = 4;
  scene.add(key, key.target);

  // Sky: two tones and one hard-edged sun, like a painted backdrop.
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 top, hor, sun;
      void main(){ vec3 n = normalize(d); vec3 c = mix(hor, top, smoothstep(.02,.62,n.y));
        float a = distance(n, normalize(vec3(.17,.2,-1.))), w = fwidth(a);
        c = mix(sun, c, smoothstep(.2-w,.2+w,a) * .999);
        gl_FragColor = vec4(mix(hor, c, smoothstep(-.01,.035,n.y)),1.);
        #include <colorspace_fragment>
      }`
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), skyMat); sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
  const groundMat = new THREE.MeshLambertMaterial(), ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const sets = {}, shots = new Map(), pose = blankPose(), goal = blankPose();
  const st = { cam: cam.position, env: pose.env, px: 0, still: false, section: '', usesProfile: false };
  let aim = null, at = 0, time = 0, vw = 1, vh = 1, stacked = false, on = null;

  // Sets are built once each, ahead of time when the browser is idle or at the latest when a flight starts.
  function build(app) {
    if (sets[app]) return sets[app];
    const s = sets[app] = BUILD[app](small); s.group.visible = false; scene.add(s.group);
    s.update(0, 0, st);
    return s;
  }
  const only = app => { on = app; for (const id in sets) sets[id].group.visible = id === app; };
  // Compile and upload before the flight, so the landing does not stutter.
  function warm(app) {
    if (sets[app]) return;
    build(app); const was = on; only(app); gl.toneMapping = THREE.NeutralToneMapping;
    try { gl.compile(scene, cam); } catch { /* compiled on first use instead */ }
    only(was);
  }

  const shotFor = i => {
    const id = aim.keys[i] + '>' + aim.keys[i + 1];
    if (!shots.has(id)) shots.set(id, new Shot([KEYS[aim.keys[i]], KEYS[aim.keys[i + 1]]]));
    return shots.get(id);
  };
  function place(u, out) { const i = Math.min(aim.keys.length - 2, Math.floor(u)); shotFor(i).at(u - i, out); }

  // A flight in or out: from high above the set to the frame the page is on, or back up again.
  let leg = null;
  function begin(kind) {
    if (kind === 'land') { at = aim.at; leg = { kind }; }
    else leg = { kind, from: poseAsKey(pose) };
  }
  function flight(k) {
    place(at = aim.at, goal);
    const a = leg.kind === 'land' ? 1 - Math.pow(1 - k, 3.2) : 1 - Math.pow(k, 2.5); // 0 is up in the clouds, 1 is on the ground
    const f = leg.kind === 'land' ? goal : leg.from;
    Object.assign(pose, { fov: f.fov + (1 - a) * 16, wide: f.wide, up: f.up * a, shift: f.shift * a });
    pose.p.copy(f.p).addScaledVector(HIGH, 1 - a); pose.p.x *= .35 + .65 * a; pose.t.copy(f.t);
    if (leg.kind === 'land') { const e = goal.env; for (const c of ['top', 'horizon', 'ground', 'sun']) pose.env[c].copy(e[c]); pose.env.floor = e.floor; pose.env.press = e.press; pose.env.far = e.far + (1 - a) * 90; }
    else pose.env.far = f.env.far + (1 - a) * 90;
  }

  return {
    scene, cam, pose, build, warm, only, begin, screensReady: () => Promise.all(pending),
    get at() { return at; }, get settled() { return !aim || at === aim.at; },
    ready: () => !!aim,
    aim(next, snap) { aim = next; if (snap) at = next.at; },
    resize(w, h, s) { vw = w; vh = h; stacked = s; },
    // Advance the scroll camera; returns true while it travels fast between two places.
    travel(dt, calm) {
      leg = null;
      if (calm) at = aim.at;
      else { const gap = aim.at - at, max = dt * 3.4; at += clamp(gap * (1 - Math.exp(-dt * 7)), -max, max); if (Math.abs(aim.at - at) < .0004) at = aim.at; }
      place(at, pose);
      return !calm && Math.abs(aim.at - at) > .75;
    },
    flight,
    draw(dt, calm, ptr) {
      time += calm ? 0 : dt;
      const asp = vw / vh, narrow = clamp((1.15 - asp) / .7), wideFov = lerp(pose.fov, pose.fov * 1.62, narrow);
      cam.aspect = asp;
      // Stacked pages keep the top 54% of the screen free for the picture, always.
      cam.fov = stacked ? 2 * Math.atan(Math.tan(wideFov * Math.PI / 360) * pose.wide / lerp(1, .9, pose.up)) * 180 / Math.PI
        : wideFov * lerp(1, 1.24, clamp((1440 - vw) / 440));
      const dx = stacked ? 0 : -pose.shift * .2 * vw, dy = stacked ? pose.up * .2 * vh : 0;
      cam.setViewOffset(vw, vh, dx, dy, vw, vh); cam.updateProjectionMatrix();
      cam.position.copy(pose.p);
      if (!calm) { cam.position.x += ptr.x * 1.5; cam.position.y += -ptr.y * .8 + Math.sin(time * .5) * .12; }
      cam.lookAt(pose.t);
      st.px = calm ? 9 : ptr.x; st.still = calm; st.section = aim?.section || ''; st.usesProfile = st.section === 'vidsize-profiles';
      const e = pose.env;
      skyMat.uniforms.top.value.copy(e.top); skyMat.uniforms.hor.value.copy(e.horizon); skyMat.uniforms.sun.value.copy(e.sun);
      scene.fog.color.copy(e.horizon); scene.fog.near = e.far * .42; scene.fog.far = e.far;
      groundMat.color.copy(e.ground); hemi.groundColor.copy(e.ground);
      sky.position.copy(cam.position); ground.position.set(0, e.floor, 0);
      const cz = Math.round(pose.t.z / 4) * 4; key.target.position.set(0, 0, cz); key.position.set(-38, 62, cz + 44);
      sets[on]?.update(dt, time, st);
      for (const s of screens) if (s.parent?.visible) fadeScreen(s, 1 - smooth(e.far * .8, e.far * 1.08, cam.position.distanceTo(s.position)));
      gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.05;
      gl.render(scene, cam);
    },
    noShadows() { key.castShadow = false; }
  };
}

// Soft boxes for reflections on the black and gold surfaces.
function studioLight(gl) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#fff'); g.addColorStop(.48, '#cfc8bc'); g.addColorStop(.52, '#6d655a'); g.addColorStop(1, '#3a352e');
  x.fillStyle = g; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#fff'; x.fillRect(20, 20, 50, 34); x.fillRect(150, 14, 70, 26);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const p = new THREE.PMREMGenerator(gl), out = p.fromEquirectangular(t).texture;
  t.dispose(); p.dispose();
  return out;
}
