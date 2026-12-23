// One canvas, two worlds. The hub (space.js) and the pages (film.js) take turns on it, and a bank of
// clouds in the page's own colour hides the moment one hands over to the other, so a flight reads as one move.
import * as THREE from '../vendor/three-0.180/three.module.min.js';
import { createSpace } from './space.js?v=80b98c5d03';
import { createFilm } from './film.js?v=80b98c5d03';
import { ENV } from './path.js?v=80b98c5d03';
import { clamp, smooth } from './kit.js?v=80b98c5d03';

// Seconds, and how much cloud there is through each leg (0 clear, 1 nothing but cloud).
const LEGS = {
  open: { len: 2.2, cover: () => 0, dir: 0 },
  dive: { len: 1.45, cover: k => smooth(.76, .99, k), dir: 1 },
  land: { len: 1.8, cover: k => 1 - smooth(0, .42, k), dir: 1 },
  rise: { len: 1.05, cover: k => smooth(.5, .98, k), dir: -1 },
  pull: { len: 1.7, cover: k => 1 - smooth(0, .4, k), dir: -1 },
  home: { len: 1.4, cover: () => 0, dir: -1 }, // from anywhere on the hub's tour straight out to the whole map
  hop: { len: 1.8, cover: k => Math.max(1 - smooth(.02, .3, k), smooth(.74, .98, k)), dir: 1 }
};

export function createStage(canvas, hub, opt) {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.autoClear = false;
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75);
  const space = createSpace(gl, hub), film = createFilm(gl, small);

  /* Clouds: three sheets of noise rushing past the lens */
  const cu = { tex: { value: space.U.ntex }, col: { value: new THREE.Color() }, lit: { value: new THREE.Color() }, cover: { value: 0 }, go: { value: 0 }, asp: { value: 1 } };
  const clouds = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: cu,
    vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;uniform sampler2D tex;uniform vec3 col,lit;uniform float cover,go,asp;
      void main(){vec2 p=u*vec2(asp,1.);float r=length(p),d=0.,h=0.;
        for(int i=0;i<3;i++){float f=fract(go+float(i)/3.),w=sin(f*3.14159);vec2 q=p*mix(.42,.07,f)+vec2(float(i)*.37+.2,.5+float(i)*.06);
          vec4 t=texture2D(tex,q);d+=t.r*w;h+=t.g*w;}
        d/=1.95;h/=1.95;
        float a=smoothstep(.62,1.1,d+cover*1.12-.03*r);a=mix(a,1.,smoothstep(.86,1.,cover))*smoothstep(0.,.08,cover);
        gl_FragColor=vec4(mix(col,lit,smoothstep(.3,.8,h)*.6),a);
        #include <colorspace_fragment>
      }`
  }));
  clouds.frustumCulled = false; const sheet = new THREE.Scene(), eye = new THREE.Camera(); sheet.add(clouds);

  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  let calm = opt.calm, mode = 'space', page = null, legs = [], leg = null, k = 0, last = 0, raf = 0, slow = 0, dead = false, covered = false, moving = false, W = 1, H = 1, over = 0, left = 0;

  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; const s = opt.stacked();
    gl.setPixelRatio(ratio); gl.setSize(W, H, false); cu.asp.value = W / H;
    space.resize(W, H, s); film.resize(W, H, s); poke();
  }
  function next() { // start the next leg of a flight, or finish it
    const done = leg?.done;
    leg = legs.shift() || null; k = 0;
    if (!leg) { if (done) done(); else opt.landed(); return; }
    leg.start?.();
  }
  const tint = app => { cu.col.value.copy(ENV[app].horizon); cu.lit.value.copy(ENV[app].sun).lerp(new THREE.Color('#fff'), .35); };

  function step(now) {
    raf = 0; if (dead) return;
    const raw = Math.max(.001, (now - last) / 1000), dt = Math.min(leg ? .1 : .05, raw); last = now; // flights keep to time on slow devices
    try { render(dt); } catch (err) { console.error(err); dead = true; opt.lost(); return; }
    if (raw < 1.5 && watch(raw)) return;
    if (!calm && !document.hidden && (leg || !(covered && film.settled))) raf = requestAnimationFrame(step);
  }
  function render(dt) {
    ptr.x += (ptr.tx - ptr.x) * Math.min(1, dt * 4); ptr.y += (ptr.ty - ptr.y) * Math.min(1, dt * 4);
    if (leg) {
      k = Math.min(1, k + dt / leg.len);
      (mode === 'space' ? space : film).flight(k); over = Math.max(leg.cover(k), left * (1 - smooth(0, .4, k))); if (k >= 1) left = 0; cu.go.value += leg.dir * dt * .55;
    } else {
      over = 0;
      if (mode === 'space') { hub.step(dt, calm); space.cruise(); }
      else { const m = film.travel(dt, calm); if (m !== moving) opt.moving(moving = m); }
    }
    gl.clear();
    if (mode === 'space') { space.draw(dt, calm); hub.place(space.marks()); }
    else if (leg || !covered) film.draw(dt, calm, ptr);
    if (over > .001) { cu.cover.value = over; gl.toneMapping = THREE.NoToneMapping; gl.render(sheet, eye); }
    if (leg?.kind === 'land' && k > .62) opt.near(); // the words come in while the camera settles
    if (leg && k >= 1) next();
  }
  // Slow device: fewer pixels first, then no shadows, and below ten frames a second pictures instead. Says true when it gives up.
  function watch(dt) {
    slow = dt > .034 ? slow + Math.min(5, dt / .034) : Math.max(0, slow - 2);
    if (slow < 45) return false;
    slow = 0;
    if (ratio > .8) { ratio = Math.max(.75, ratio * .75); gl.setPixelRatio(ratio); gl.setSize(W, H, false); }
    else if (gl.shadowMap.enabled) { gl.shadowMap.enabled = false; film.noShadows(); }
    else if (dt > .1 && !opt.force && !calm) { dead = true; opt.slow(); return true; }
    return false;
  }
  function poke() { if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(step); } }

  addEventListener('pointermove', e => { if (e.pointerType !== 'touch' && !calm) { ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  addEventListener('visibilitychange', poke);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; opt.lost(); });

  const L = (kind, start) => ({ kind, ...LEGS[kind], start });
  const enter = app => { film.build(app); film.only(app); mode = 'film'; page = app; };
  function go(app, first) { // app or null for the hub; opt.arrive(app) swaps the text and tells the film where to aim
    legs = []; leg = null; left = over; moving = false; // cloud left over from a flight cut short thins out opt.moving(false);
    if (first || calm) {
      if (app) { enter(app); opt.arrive(app); film.aim(film.next, true); }
      else { mode = 'space'; page = null; opt.arrive(null); if (first && !calm) { space.opening(); legs = [L('open')]; next(); poke(); return; } }
      opt.landed(); poke(); return;
    }
    const was = page, land = () => { enter(app); opt.arrive(app); film.aim(film.next, true); film.begin('land'); };
    const toLand = a => [L('dive', () => { mode = 'space'; tint(a); space.begin('dive', a); }), L('land', land)];
    if (app) film.build(app);
    if (mode === 'space') legs = app ? toLand(app) : [L('open', () => { opt.arrive(null); page = null; space.begin('open'); })];
    else {
      legs = [L('rise', () => { tint(was); film.begin('rise'); })];
      if (app) legs.push(L('hop', () => { mode = 'space'; space.begin('hop', was, app); }), L('land', land));
      else legs.push(L('pull', () => { mode = 'space'; page = null; opt.arrive(null); space.begin('pull', was); }));
      if (app) { const hop = legs[1], cover = hop.cover; hop.cover = x => { tint(x < .5 ? was : app); return cover(x); }; }
    }
    next(); poke();
  }

  // Only the hub can zoom out, and only between flights. Unlike go(), it leaves the page and its focus alone.
  function zoomOut(done) {
    if (mode !== 'space' || leg) return done();
    legs = [{ ...L('home', () => space.begin('home')), done }]; next(); poke();
  }

  resize();
  return {
    go, zoomOut, resize, poke, space, film, gl,
    get flying() { return !!leg; }, get mode() { return mode; },
    warm: app => film.warm(app), ready: film.screensReady,
    aim(next, hidden) { film.next = next; covered = hidden; if (mode === 'film') film.aim(next, calm); poke(); },
    setCalm(on) { calm = on; if (on && leg) { const app = legs.length || mode === 'film' ? opt.page() : null; go(app); } poke(); },
    // For making stills and for tests: draw one frame by hand.
    freeze() { cancelAnimationFrame(raf); dead = true; }, frame(dt) { render(dt); }
  };
}
