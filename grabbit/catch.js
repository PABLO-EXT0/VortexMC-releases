// "The catch": one set of flat file slices. They drift loose, get yanked to the next shape with a short overshoot,
// lock together with a flash, and the pointer pulls them like a magnet. Canvas 2D, no libraries.
(() => {
'use strict';
const root = document.documentElement, canvas = document.getElementById('catch');
const g = canvas && canvas.getContext('2d');
if (!g) return; // the page is fully readable without it

const GRID = 64, SHEAR = -.2;               // shapes are drawn on a 64 grid, then leaned into a diagonal
const N = innerWidth < 700 ? 190 : 320;      // slices
const DEBRIS = innerWidth < 700 ? 24 : 56;   // dim loose bits that never lock
const COL = ['241,235,223', '241,235,223', '170,163,152', '205,168,102'];

/* ---------- shapes: drawn once, cut into horizontal slices ---------- */
const DRAW = {
  arrow: c => { c.fillRect(27, 4, 10, 30); poly(c, [13, 30], [51, 30], [32, 49]); stroke(c, 5, [8, 42], [8, 58], [56, 58], [56, 42]); },
  frame: c => { c.lineWidth = 5; c.strokeRect(6, 14, 50, 34); poly(c, [26, 23], [26, 39], [41, 31]); c.fillRect(38, 6, 22, 12); c.fillRect(6, 55, 32, 3); c.fillRect(6, 60, 20, 3); },
  segments: c => {
    [4, 4, 3, 3, 2, 1].forEach((on, r) => { for (let k = 0; k < 4; k++) c.fillRect(5 + k * 14.5, 6 + r * 9.5, 12, k < on ? 6 : 1.6); });
  },
  stack: c => {
    [[26, 5], [16, 17], [6, 29]].forEach(([x, y]) => { c.globalCompositeOperation = 'destination-out'; c.fillRect(x, y, 34, 26); c.globalCompositeOperation = 'source-over'; c.lineWidth = 3.5; c.strokeRect(x, y, 34, 26); });
    poly(c, [19, 38], [19, 50], [30, 44]); c.fillRect(33, 38, 6, 3); c.fillRect(33, 45, 6, 3);
  },
  file: c => { stroke(c, 5, [12, 60], [12, 4], [38, 4], [52, 18], [52, 60], [12, 60]); stroke(c, 4, [38, 4], [38, 18], [52, 18]); stroke(c, 6, [23, 38], [30, 46], [42, 28]); },
  devices: c => { c.lineWidth = 4; c.strokeRect(4, 10, 38, 26); c.fillRect(18, 36, 10, 6); c.fillRect(11, 42, 24, 4); c.strokeRect(47, 22, 14, 30); c.fillRect(51, 46, 6, 2); }
};
function stroke(c, w, ...p) { c.lineWidth = w; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(...p[0]); p.slice(1).forEach(q => c.lineTo(...q)); c.stroke(); }
function poly(c, ...p) { c.beginPath(); c.moveTo(...p[0]); p.slice(1).forEach(q => c.lineTo(...q)); c.closePath(); c.fill(); }

const cache = {};
function shape(name) {
  if (cache[name]) return cache[name];
  const cv = document.createElement('canvas'); cv.width = cv.height = GRID;
  const c = cv.getContext('2d', {willReadFrequently: true});
  c.fillStyle = c.strokeStyle = '#000'; (DRAW[name] || DRAW.arrow)(c);
  const a = c.getImageData(0, 0, GRID, GRID).data, on = (i, j) => a[(j * GRID + i) * 4 + 3] > 110;
  let s = [];
  for (let step = 1; step <= 4; step++) {              // taller slices until they fit the budget
    s = [];
    for (let j = 0; j + step <= GRID; j += step) {
      const row = j + (step >> 1);
      for (let i = 0; i < GRID; i++) {
        if (!on(i, row)) continue;
        let e = i; while (e + 1 < GRID && on(e + 1, row)) e++;
        s.push({x: (i + e + 1) / 2 - GRID / 2, y: j + step / 2 - GRID / 2, w: e + 1 - i, h: step * .8});
        i = e;
      }
    }
    if (s.length <= N) break;
  }
  while (s.length < N) {                                // cut the longest slices in two until every piece has a slice
    let k = 0; for (let i = 1; i < s.length; i++) if (s[i].w > s[k].w) k = i;
    const o = s[k]; if (o.w < 2.4) break;
    const w = o.w / 2 - .35;
    s.splice(k, 1, {x: o.x - o.w / 4, y: o.y, w, h: o.h}, {x: o.x + o.w / 4, y: o.y, w, h: o.h});
  }
  const cx = s.reduce((t, q) => t + q.x, 0) / s.length, cy = s.reduce((t, q) => t + q.y, 0) / s.length;
  s.sort((p, q) => Math.atan2(p.y - cy, p.x - cx) - Math.atan2(q.y - cy, q.x - cx));
  return (cache[name] = s);
}

/* ---------- state ---------- */
const rnd = (() => { let s = 11; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
const F = Array.from({length: N + DEBRIS}, (_, i) => ({
  debris: i >= N, a: rnd(), b: rnd(), c: rnd(), col: COL[rnd() > .86 ? 3 : (rnd() * 3 | 0)],
  x: 0, y: 0, vx: 0, vy: 0, ang: 0, va: 0, w: 0, h: 0, at: 0, locked: true, flash: 0, ready: false
}));
const slots = [...document.querySelectorAll('.slot[data-shape]')], copies = [...document.querySelectorAll('[data-copy]')];
let W = 0, H = 0, dpr = 1, active = null, current = '', now = 0, last = 0, raf = 0;
let calm = root.classList.contains('calm');
const mouse = {x: -1e5, y: -1e5, down: false};
let rects = [];

function resize() {
  W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 1.75);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  request();
}
function pick() { // the slot with most of itself on screen wins; the current one gets a small head start
  let best = null, score = -1;
  for (const s of slots) {
    const r = s.getBoundingClientRect(), seen = Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0));
    let v = seen / Math.min(r.height || 1, H) - Math.abs(r.top + r.height / 2 - H / 2) / H * .25;
    if (s === active) v += .08;
    if (v > score) { score = v; best = s; }
  }
  return best;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function start(slot) {
  const first = !current;
  active = slot; current = slot.dataset.shape;
  for (const f of F) {
    if (f.debris) continue;
    f.locked = false; f.ready = false;
    if (first) { f.x = W / 2 + (f.a - .5) * W * 1.3; f.y = H * (f.b < .5 ? -.1 : 1.1); }
    // loosen: each slice is flung off its place, then waits a staggered moment before the yank
    const dir = f.c * 6.283, kick = 4 + f.a * 9;
    f.vx += Math.cos(dir) * kick; f.vy += Math.sin(dir) * kick; f.va += (f.b - .5) * .5;
    f.at = now + (first ? f.b * 500 : 180 + f.b * 520);
  }
}

function frame(ms) {
  raf = 0;
  const dt = calm ? 1 : Math.min(2.5, (ms - last) / 16.67 || 1); last = ms; now = ms;
  const slot = pick(); if (!slot) return;
  if (slot !== active || slot.dataset.shape !== current) { if (calm) { active = slot; current = slot.dataset.shape; } else start(slot); }
  const r = slot.getBoundingClientRect(), u = Math.max(3, Math.min(r.width, r.height) / (GRID * .96));
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2, pts = shape(current), count = pts.length;
  rects = copies.map(e => e.getBoundingClientRect());
  const k = Math.pow(.72, dt), t = ms / 1000;
  const R = Math.max(110, u * 14), pull = mouse.down ? .5 : .24;

  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  for (let i = 0; i < F.length; i++) {
    const f = F[i]; let gx, gy, gw, gh, ga = 0, alpha;
    if (f.debris) {                       // loose bits, always drifting, never locking
      const rad = (.3 + f.a * .7) * Math.max(W, H) * .6, ang = f.b * 6.283 + t * (.04 + .06 * f.c);
      gx = W / 2 + Math.cos(ang) * rad; gy = H / 2 + Math.sin(ang) * rad * .7; gw = 6 + f.c * 20; gh = 2 + f.a * 3; ga = ang * 1.5 + .5;
      if (!f.ready) { f.x = gx; f.y = gy; f.w = gw; f.h = gh; f.ready = true; }
      f.x += (gx - f.x) * .05 * dt; f.y += (gy - f.y) * .05 * dt; f.ang = ga; f.w = gw; f.h = gh; alpha = .35;
    } else {
      const has = count > 0 && (i === 0 || (i * count / N | 0) !== ((i - 1) * count / N | 0)), q = pts[(i * count / N | 0)];
      if (has) { gx = cx + (q.x + q.y * SHEAR) * u; gy = cy + q.y * u; gw = q.w * u; gh = q.h * u; ga = 0; alpha = .96; }
      else {                              // spare slices orbit the shape as loose debris
        const ang = f.b * 6.283 + t * (.15 + f.c * .25), rad = 34 * u + f.a * 8 * u;
        gx = cx + Math.cos(ang) * rad; gy = cy + Math.sin(ang) * rad * .8; gw = (3 + f.c * 5) * u / 3; gh = u * .7; ga = ang; alpha = .4;
      }
      if (!calm && has) gy += Math.sin(t * 1.6 + f.a * 9) * u * .12;
      // the magnet
      const dx = mouse.x - gx, dy = mouse.y - gy, d = Math.hypot(dx, dy);
      let tilt = 0;
      if (!calm && d < R) { const m = Math.pow(1 - d / R, 1.5) * pull * (has ? 1 : 1.6); gx += dx * m; gy += dy * m; tilt = m * (f.b - .5) * 5; }
      if (calm) { f.x = gx; f.y = gy; f.vx = f.vy = 0; f.ang = ga; f.w = gw; f.h = gh; f.locked = true; }
      else {
        if (now < f.at) {                 // drifting: friction, a slow swirl, no pull yet
          f.vx *= Math.pow(.96, dt); f.vy *= Math.pow(.96, dt);
          f.vx += Math.sin(t * 2 + f.a * 20) * .06 * dt; f.vy += Math.cos(t * 1.7 + f.b * 20) * .06 * dt;
          f.ang += f.va * dt; f.va *= .98;
        } else {
          if (!f.ready) { f.ready = true; f.vx += (gx - f.x) * .1; f.vy += (gy - f.y) * .1; } // the yank
          f.vx = (f.vx + (gx - f.x) * .09 * dt) * k; f.vy = (f.vy + (gy - f.y) * .09 * dt) * k;
          f.va = (f.va + (ga + tilt - f.ang) * .08 * dt) * k;
          f.ang += f.va * dt;
          if (!f.locked && Math.hypot(gx - f.x, gy - f.y) < u * .5 && Math.hypot(f.vx, f.vy) < u * .35) { f.locked = true; f.flash = 1; }
        }
        f.x += f.vx * dt; f.y += f.vy * dt;
        f.w += (gw - f.w) * .2 * dt; f.h += (gh - f.h) * .2 * dt;
      }
      f.flash = Math.max(0, f.flash - .06 * dt);
    }
    if (f.w < .5) { f.w = gw; f.h = gh; }
    // never fight the copy: anything over a text block fades out
    let fade = 1;
    for (const b of rects) if (f.x > b.left - 16 && f.x < b.right + 16 && f.y > b.top - 12 && f.y < b.bottom + 12) { fade = .06; break; }
    f.fade = f.fade === undefined || calm ? fade : f.fade + (fade - f.fade) * .25;
    const aa = alpha * f.fade; if (aa < .02) continue;
    paint(f, aa);
  }
  if (!calm && !document.hidden) request();
}

// a slice is a flat parallelogram: the global lean shears it, a lock flash brightens and swells it
function paint(f, a) {
  const w = f.w * (1 + f.flash * .12) / 2, h = f.h * (1 + f.flash * .5) / 2, c = Math.cos(f.ang), s = Math.sin(f.ang);
  g.beginPath();
  [[-w, -h], [w, -h], [w, h], [-w, h]].forEach(([x, y], i) => {
    const sx = x + y * SHEAR, X = f.x + sx * c - y * s, Y = f.y + sx * s + y * c;
    i ? g.lineTo(X, Y) : g.moveTo(X, Y);
  });
  g.closePath();
  g.fillStyle = f.flash > .02 ? `rgba(255,248,230,${Math.min(1, a)})` : `rgba(${f.col},${a * (f.debris ? 1 : f.col === COL[3] ? 1 : .86)})`;
  g.fill();
}

function request() { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); }
function setCalm(c) { calm = c; if (!calm) { last = performance.now(); for (const f of F) f.locked = false; } request(); }

addEventListener('resize', resize);
addEventListener('scroll', request, {passive: true});
addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; request(); }, {passive: true});
addEventListener('pointerdown', e => { mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY; });
addEventListener('pointerup', () => { mouse.down = false; });
addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e5; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else { last = performance.now(); request(); } });
addEventListener('motionchange', e => setCalm(e.detail.calm));
// test hook: read-only summary of what the canvas is doing
window.__catch = {info: () => ({shape: current, calm, locked: F.filter(f => !f.debris && f.locked).length, total: N, running: !!raf})};
resize();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(request);
})();
