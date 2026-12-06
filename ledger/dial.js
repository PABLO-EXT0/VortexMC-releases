// The dial: one fixed canvas, 160 tick marks. Each section's .slot[data-shape] says which shape the same ticks build.
// Motion is mechanical: ticks move in discrete steps, overshoot a hair, settle, and a "second hand" ticks once a second.
(() => {
'use strict';
const root = document.documentElement, canvas = document.getElementById('dial');
const g = canvas && canvas.getContext && canvas.getContext('2d');
if (!g) { root.classList.add('nodial'); return; }

const N = 160, TAU = Math.PI * 2, HP = Math.PI / 2;
const RGB = [[205, 168, 102], [78, 77, 80], [241, 235, 223]];   // gold, grey, cream
const DUR = 720, STAGGER = 260, SETTLE = 280;

/* ---------- shapes: [x, y, angle of the tick's axis, length, colour 0 gold|1 grey|2 cream|3 sweep] in units of u, y down ---------- */
const polar = (n, r, len, start, f) => Array.from({length: n}, (_, i) => { const a = start + i / n * TAU; return [Math.cos(a) * r, Math.sin(a) * r, a, len, f(i)]; });
const along = (n, [x0, y0], [x1, y1], len, c) => Array.from({length: n}, (_, i) => { const t = n === 1 ? 0 : i / (n - 1); return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, Math.atan2(y1 - y0, x1 - x0), len, c]; });
const SHAPES = {
  // the app icon: 36 ticks, 28 gold and 8 grey, and a check in the middle
  ring: () => [...polar(36, .78, .3, -HP, i => i < 28 ? 0 : 1), ...along(3, [-.3, .02], [-.1, .24], .1, 2), ...along(5, [-.04, .26], [.32, -.22], .1, 2)],
  // seven day columns; each tick is an alarm at its time of day
  week: () => {
    const t = [], at = [[-.62, -.4, .05, .4], [-.62, -.4, .05, .4, .62], [-.62, -.4, .05, .4], [-.62, -.4, .05, .4, .62], [-.62, -.4, .05, .4], [-.2, .2, .55, .74], [-.2, .2, .55, .74]];
    at.forEach((col, d) => { const x = -.84 + d * .28; for (let k = 0; k < 6; k++) t.push([x, -.8 + k * .32, 0, .07, 1]); for (const y of col) t.push([x, y, HP, .15, 0]); });
    t.push([-.84 + 3 * .28, .05, HP, .15, 2]); return t;
  },
  // habit grid: seven days by six weeks, done or missed
  grid: () => { const t = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) t.push([-.75 + c * .25, -.65 + r * .26, HP, .17, r === 5 ? (c < 4 ? 0 : 1) : (c * 5 + r * 3) % 7 === 0 ? 1 : 0]); t[5 * 7 + 3][4] = 2; return t; },
  // bar chart: a bar is a stack of ticks, a dotted limit line cuts across
  bars: () => {
    const t = [], h = [3, 5, 4, 7, 2, 6, 4], lim = 5;
    h.forEach((n, i) => { for (let k = 0; k < n; k++) t.push([-.81 + i * .27, .78 - k * .115, 0, .21, k < lim ? 0 : 1]); });
    for (let i = 0; i < 7; i++) t.push([-.81 + i * .27 + .135 * (i < 6), .78 - lim * .115 + .0575, 0, .06, 2]);
    return t;
  },
  // countdown: sixty ticks, gold ones are time left; the hand steps once a second
  sweep: () => [...polar(60, .8, .24, -HP, i => 3).map((q, i) => { if (i % 15 === 0) { q[3] = .4; q[4] = 2; } q[5] = i; return q; }), ...polar(12, .34, .1, -HP, () => 1)],
  // down arrow standing on a tray
  arrow: () => [...along(8, [0, -.8], [0, .1], .1, 0), ...along(5, [-.1, .0], [-.46, .38], .1, 0).slice(1), ...along(5, [.1, .0], [.46, .38], .1, 0).slice(1), ...along(11, [-.7, .8], [.7, .8], .09, 0).map(q => (q[2] = 0, q)),
    ...along(3, [-.72, .52], [-.72, .66], .1, 1).map(q => (q[2] = HP, q)), ...along(3, [.72, .52], [.72, .66], .1, 1).map(q => (q[2] = HP, q))],
  // the ruler of the timer and routine screens, laid along the slot
  ruler: (ax, ay) => Array.from({length: 72}, (_, i) => [-ax * .95 + i / 71 * ax * 1.9, 0, HP, (i % 12 === 0 ? .95 : .62) * ay, i === 50 ? 2 : i < 50 ? 0 : 1])
};
SHAPES.arrow = (f => () => f().slice(0, 40))(SHAPES.arrow);

const cache = {};
function targets(name, ax, ay) {
  const key = name + ax.toFixed(1) + ay.toFixed(1);
  if (cache[key]) return cache[key];
  let t = SHAPES[name](ax, ay).slice(0, N);
  t.forEach((q, i) => { if (q[5] === undefined) q[5] = i; });
  t.sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]) || p[0] - q[0]);   // keep ticks near their neighbours from shape to shape
  const m = t.length, T = {x: new Float32Array(N), y: new Float32Array(N), a: new Float32Array(N), l: new Float32Array(N), c: new Int8Array(N), k: new Int16Array(N), al: new Float32Array(N)};
  const used = new Uint8Array(N);
  t.forEach((q, j) => { const i = Math.floor((j + .5) * N / m); used[i] = 1; T.x[i] = q[0]; T.y[i] = q[1]; T.a[i] = q[2]; T.l[i] = q[3]; T.c[i] = q[4]; T.k[i] = q[5]; T.al[i] = 1; });
  // ticks with no place in this shape wait on a faint rim around the slot
  const spare = N - m; let s = 0;
  for (let i = 0; i < N; i++) if (!used[i]) { const a = -HP + s++ / spare * TAU; T.x[i] = Math.cos(a) * ax * .97; T.y[i] = Math.sin(a) * ay * .97; T.a[i] = a; T.l[i] = .1; T.c[i] = 1; T.al[i] = .14; }
  return (cache[key] = T);
}

/* ---------- state ---------- */
const slots = [...document.querySelectorAll('.slot[data-shape]')];
const D = {x: new Float32Array(N), y: new Float32Array(N), a: new Float32Array(N), l: new Float32Array(N), al: new Float32Array(N), r: new Float32Array(N), gr: new Float32Array(N), b: new Float32Array(N)};
const F = {x: new Float32Array(N), y: new Float32Array(N), a: new Float32Array(N), l: new Float32Array(N), al: new Float32Array(N), r: new Float32Array(N), gr: new Float32Array(N), b: new Float32Array(N)};
const start = new Float64Array(N), ro = new Float32Array(N), lf = new Float32Array(N);   // ro: ratchet turn, lf: second-hand lift, both glide
let W = 0, H = 0, active = null, current = '', key = '', T = null, anchor = {x: 0, y: 0, u: 1, ax: 1, ay: 1};
let calm = root.classList.contains('calm'), raf = 0, mouse = {x: -1e5, y: -1e5}, lastMs = 0, first = true;

function resize() {
  W = canvas.clientWidth; H = canvas.clientHeight;
  const d = Math.min(devicePixelRatio || 1, 1.75);
  canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
  g.setTransform(d, 0, 0, d, 0, 0);
  request();
}
// the slot with the most of itself on screen wins; the current one gets a small head start so it does not flicker
function pick() {
  let best = null, score = -1;
  for (const s of slots) {
    const r = s.getBoundingClientRect(), seen = Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0));
    let v = seen / Math.min(r.height || 1, H) - Math.abs(r.top + r.height / 2 - H / 2) / H * .25;
    if (s === active) v += .08;
    if (v > score) { score = v; best = s; }
  }
  return best;
}
function place(s) {
  const r = s.getBoundingClientRect(), u = Math.max(8, Math.min(r.width, r.height) / 2 * .96);
  return {x: r.left + r.width / 2, y: r.top + r.height / 2, u, ax: r.width / 2 / u, ay: r.height / 2 / u};
}
// where tick i wants to be on screen right now
const tx = i => anchor.x + T.x[i] * anchor.u, ty = i => anchor.y + T.y[i] * anchor.u;
const tcol = (i, rem) => { const c = T.c[i]; return RGB[c === 3 ? (T.k[i] < rem ? 0 : 1) : c]; };
const remaining = ms => calm ? 45 : 60 - Math.floor(ms / 1000) % 60;

function switchTo(slot, ms) {
  const was = current;
  active = slot; current = slot.dataset.shape;
  if (first) {   // wind-up: ticks begin scattered around the slot and click into the first shape
    first = false;
    const p = place(slot);
    for (let i = 0; i < N; i++) {
      const a = i * 2.399963, r = p.u * (1.3 + (i * 7 % 11) / 7);
      F.x[i] = p.x + Math.cos(a) * r; F.y[i] = p.y + Math.sin(a) * r; F.a[i] = a; F.l[i] = p.u * .12; F.al[i] = 0; F.r[i] = RGB[1][0]; F.gr[i] = RGB[1][1]; F.b[i] = RGB[1][2];
    }
  } else for (const k in F) F[k].set(D[k]);
  key = '';
  for (let i = 0; i < N; i++) start[i] = calm ? -1e9 : performance.now() + (i / N) * STAGGER + (was ? 0 : 120);
}

function frame(ms) {
  raf = 0;
  if (document.hidden) return;
  calm = root.classList.contains('calm');
  const slot = pick(); if (!slot) return;
  if (slot !== active || slot.dataset.shape !== current) switchTo(slot, ms);
  anchor = place(slot);
  T = targets(current, anchor.ax, anchor.ay);
  const rem = remaining(ms), beat = Math.floor(ms / 1000), dt = Math.min(100, ms - lastMs || 16.7); lastMs = ms;
  const glide = 1 - Math.exp(-dt / 55);   // same speed at any refresh rate
  const reach = anchor.u * .8;
  let busy = false;
  for (let i = 0; i < N; i++) {
    const p = calm ? 1 : Math.min(1, Math.max(0, (ms - start[i]) / DUR));
    let f;
    if (p <= 0) f = 0;
    else if (p < 1) f = 1 - Math.pow(1 - p, 2.2);
    else { const e = calm ? 1 : (ms - start[i] - DUR) / SETTLE; f = e < 1 ? 1 + .05 * Math.sin(e * TAU * 1.5) * (1 - e) : 1; }
    if (p < 1 || f !== 1) busy = true;
    const X = tx(i), Y = ty(i), c = tcol(i, rem);
    let da = (T.a[i] - F.a[i]) % Math.PI; if (da > HP) da -= Math.PI; if (da < -HP) da += Math.PI;
    let len = T.l[i] * anchor.u, al = T.al[i];
    // pointer: ticks near it turn over in quarter steps, like a ratchet
    let want = 0;
    if (!calm && mouse.x > -1e4) { const d = Math.hypot(X - mouse.x, Y - mouse.y); if (d < reach) want = Math.ceil((1 - d / reach) * 4) * Math.PI / 8; }
    if (calm) ro[i] = 0; else { ro[i] += (want - ro[i]) * glide; if (Math.abs(want - ro[i]) < .002) ro[i] = want; }
    // the second hand: one tick lifts each second
    const hand = !calm && p >= 1 && current !== 'sweep' && T.al[i] === 1 && i === beat * 7 % N ? 1 : 0;
    lf[i] += (hand - lf[i]) * glide; if (lf[i] < .002 && !hand) lf[i] = 0;
    const lift = lf[i]; len *= 1 + .35 * lift;
    if (p >= 1 && !calm && (ro[i] !== want || lf[i] !== hand)) busy = true;
    D.x[i] = F.x[i] + (X - F.x[i]) * f; D.y[i] = F.y[i] + (Y - F.y[i]) * f;
    D.a[i] = F.a[i] + da * f; D.l[i] = F.l[i] + (len - F.l[i]) * f;
    // blocks in flight dim, so they never fight the copy they pass under
    D.al[i] = (F.al[i] + (al - F.al[i]) * f) * (1 - .6 * Math.sin(Math.PI * Math.min(1, p)));
    const mix = Math.min(f, 1);
    D.r[i] = F.r[i] + (c[0] - F.r[i]) * mix + lift * 40; D.gr[i] = F.gr[i] + (c[1] - F.gr[i]) * mix + lift * 40; D.b[i] = F.b[i] + (c[2] - F.b[i]) * mix + lift * 40;
  }
  draw();
  if (!calm || busy) request();
}

function draw() {
  g.clearRect(0, 0, W, H);
  g.lineCap = 'round';
  g.lineWidth = Math.max(1.6, anchor.u * .032);
  for (let i = 0; i < N; i++) {
    if (D.al[i] < .02) continue;
    const a = D.a[i] + ro[i], h = D.l[i] / 2, dx = Math.cos(a) * h, dy = Math.sin(a) * h;
    g.strokeStyle = `rgba(${D.r[i] | 0},${D.gr[i] | 0},${D.b[i] | 0},${D.al[i].toFixed(3)})`;
    g.beginPath(); g.moveTo(D.x[i] - dx, D.y[i] - dy); g.lineTo(D.x[i] + dx, D.y[i] + dy); g.stroke();
  }
}

function request() { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); }
addEventListener('resize', resize);
addEventListener('scroll', request, {passive: true});
addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; request(); }, {passive: true});
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (e.pointerType !== 'mouse') mouse = {x: -1e5, y: -1e5}; });
document.addEventListener('mouseleave', () => mouse = {x: -1e5, y: -1e5});
document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else request(); });
addEventListener('motionchange', () => { calm = root.classList.contains('calm'); for (let i = 0; i < N; i++) { ro[i] = 0; start[i] = calm ? -1e9 : performance.now(); } request(); });
// with motion off nothing redraws by itself, so follow layout changes (fonts arriving, an answer opening)
if (window.ResizeObserver) new ResizeObserver(request).observe(document.querySelector('main'));
// test hook: window.__dial lets a headless run hold a mid-transition frame
window.__dial = {get current() { return current; }};
resize();
})();
