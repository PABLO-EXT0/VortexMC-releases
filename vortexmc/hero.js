// VortexMC hero vortex. Sits in [data-hero-fx] behind the headline.
//   1. 2D canvas swirl (this file, no libraries), starts at once.
//   2. WebGL swirl (vortexmc/hero-gl.js, loaded later and only when worth it) fades in over it and replaces it.
// Calm mode (the visitor's switch or prefers-reduced-motion), no canvas, or a failed load: the static CSS swirl in style.css stays.
// Nothing runs while the hero is off screen or the tab is hidden. No sound, ever.
(() => {
'use strict';
const fx = document.querySelector('[data-hero-fx]');
if (!fx || !window.Gilt) return;
const hero = fx.closest('.hero') || fx;
const isCalm = () => window.Gilt.isCalm();

/* ---------- 2D renderer ---------- */
function create2D(canvas) {
  const g = canvas.getContext('2d');
  if (!g) return null;
  let W = 0, H = 0, dpr = 1, pts = [];
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); // fixed seed: same swirl every visit
  function resize(w, h, d) {
    W = w; H = h; dpr = Math.min(d, 2); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const n = Math.round(Math.min(1100, Math.max(420, W * H / 1900)));
    pts = Array.from({length: n}, () => {
      const r = Math.pow(rnd(), 1.6);              // more points near the core
      return {r, arm: Math.floor(rnd() * 3), jit: (rnd() - .5) * .5, size: .6 + rnd() * 1.4, tw: rnd() * 6.28};
    });
  }
  function draw(t, tx, ty) {
    const mobile = W < 900, cx = W * (mobile ? .5 : .68), cy = H * (mobile ? .26 : .5);
    const R = Math.min(W * (mobile ? .55 : .42), H * (mobile ? .5 : .62));
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    const squash = .62 - ty * .12, rot = -.25 + tx * .22;       // the pointer tilts the disc
    const cr = Math.cos(rot), sr = Math.sin(rot);
    const core = g.createRadialGradient(cx, cy, 0, cx, cy, R * .45);
    core.addColorStop(0, 'rgba(255,236,190,.34)'); core.addColorStop(.35, 'rgba(226,196,143,.12)'); core.addColorStop(1, 'rgba(205,168,102,0)');
    g.fillStyle = core; g.fillRect(cx - R, cy - R, R * 2, R * 2);
    for (const p of pts) {
      // inner points turn faster than outer ones; each arm winds around the core
      const a = p.arm * 2.0944 + Math.log(p.r + .04) * -2.6 + p.jit * (1 - p.r) + t * .00022 / (.25 + p.r);
      const x0 = Math.cos(a) * p.r * R, y0 = Math.sin(a) * p.r * R * squash;
      const x = cx + x0 * cr - y0 * sr, y = cy + x0 * sr + y0 * cr;
      const tw = .65 + .35 * Math.sin(t * .002 + p.tw);
      const al = (.85 - p.r * .6) * tw;
      g.fillStyle = `rgba(${226 - p.r * 26 | 0},${196 - p.r * 30 | 0},${143 - p.r * 40 | 0},${al.toFixed(3)})`;
      const s = p.size * (1.25 - p.r * .6);
      g.fillRect(x - s / 2, y - s / 2, s, s);
    }
    g.globalCompositeOperation = 'source-over';
  }
  return {resize, draw, destroy() {}};
}

/* ---------- controller: one animation loop for whichever renderer is current ---------- */
let layers = [], raf = 0, hidden = document.hidden, onScreen = true, tx = 0, ty = 0, gx = 0, gy = 0, started = false, glTried = false;
let box = {w: 0, h: 0};

function addLayer(make, opacity) {
  const canvas = document.createElement('canvas');
  canvas.style.opacity = opacity;
  const r = make(canvas);
  if (!r) return null;
  fx.insertBefore(canvas, fx.querySelector('.scrim'));
  const l = {canvas, r};
  layers.push(l); fit(l); fx.classList.add('live');
  return l;
}
function removeLayer(l) { l.r.destroy(); l.canvas.remove(); layers = layers.filter(x => x !== l); }
function fit(l) { if (box.w) l.r.resize(box.w, box.h, devicePixelRatio || 1); }
function measure() { box = {w: fx.clientWidth, h: fx.clientHeight}; layers.forEach(fit); if (!raf) tick(performance.now(), true); }

function tick(t, once) {
  raf = 0;
  gx += (tx - gx) * .06; gy += (ty - gy) * .06;
  for (const l of layers) l.r.draw(t, gx, gy);
  if (!once && running()) raf = requestAnimationFrame(tick);
}
const running = () => layers.length && !hidden && onScreen && !isCalm();
function sync() { if (running() && !raf) raf = requestAnimationFrame(tick); else if (!running() && raf) { cancelAnimationFrame(raf); raf = 0; } }

function start() {
  if (started || isCalm()) return;
  started = true; measure();
  addLayer(create2D, 1);
  sync();
  new ResizeObserver(measure).observe(fx);
  // the WebGL version is a separate file; fetch it once the page has settled
  (window.requestIdleCallback || (f => setTimeout(f, 1200)))(loadGL, {timeout: 3000});
}
async function loadGL() {
  if (glTried || isCalm()) return;
  const c = navigator.connection || {};
  if (c.saveData || /(^|-)2g$/.test(c.effectiveType || '') || (navigator.hardwareConcurrency || 4) <= 2) return; // stay on the 2D swirl
  glTried = true;
  try {
    const mod = await import('/vortexmc/hero-gl.js?v=20261211');
    if (isCalm()) { glTried = false; return; }
    const old = layers.slice();
    const l = addLayer(mod.create, 0);
    if (!l) return;
    l.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); removeLayer(l); if (!layers.length) addLayer(create2D, 1); sync(); });
    requestAnimationFrame(() => requestAnimationFrame(() => { l.canvas.style.opacity = 1; }));
    setTimeout(() => { old.forEach(removeLayer); }, 1000);
    sync();
  } catch (err) { /* no WebGL, or the file did not load: the 2D swirl stays */ }
}
function stopAll() { layers.slice().forEach(removeLayer); fx.classList.remove('live'); started = false; sync(); }

addEventListener('motionchange', e => { if (e.detail.calm) stopAll(); else start(); });
document.addEventListener('visibilitychange', () => { hidden = document.hidden; sync(); });
new IntersectionObserver(es => { onScreen = es[es.length - 1].isIntersecting; sync(); }).observe(hero);
hero.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  const r = hero.getBoundingClientRect();
  tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1;
}, {passive: true});
hero.addEventListener('pointerleave', () => { tx = ty = 0; });
start();
})();
