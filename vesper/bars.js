// Vesper's bars: 24 rounded bars that rebuild into a new shape for each section.
// One rAF loop, springs in fixed time steps, transform and opacity only.
// Coordinates are "stage units": 0,0 is the stage centre, the shorter side is 1000 units.
// Layout is read only on load and resize, never per frame or on scroll or pointer.
function Motion(o) {
  'use strict';
  const stage = document.querySelector('.stage'), show = document.querySelector('.show');
  const sections = [...document.querySelectorAll('[data-scene]')];
  let calm = document.documentElement.classList.contains('calm');
  const narrow = matchMedia('(max-width: 61.99rem)');
  const KEYS = ['x', 'y', 's', 'r', 'o'], DEF = {x: 0, y: 0, s: 1, r: 0, o: 1};
  const P = o.els.map(el => ({el, v: {...DEF}, d: {x: 0, y: 0, s: 0, r: 0, o: 0}, scene: 0, due: 0, css: '', op: ''}));
  const m = {scene: 0, t: 0, calm, u: 1, p: {x: 1e5, y: 1e5, in: false, down: false}, states: P.map(p => p.v)};
  let box = {left: 0, h: 0, w: 0, from: 0, to: 0}, raf = 0, last = 0, seen = true, first = true;

  function measure() {
    const r = stage.getBoundingClientRect(), s = show.getBoundingClientRect();
    box = {left: r.left + r.width / 2, w: r.width, h: r.height, from: s.top + scrollY, to: s.bottom + scrollY};
    m.u = Math.min(r.width, r.height) / 1000;
    m.half = {x: r.width / 2 / m.u, y: r.height / 2 / m.u};
    stage.style.setProperty('--u', m.u + 'px');
    for (const p of P) p.css = '';
    wake();
  }

  function aim(p, i) { return Object.assign({}, DEF, o.pose(i, p.scene, m.t, m)); }

  function step(dt) {
    m.t += dt;
    P.forEach((p, i) => {
      if (p.scene !== m.scene && m.t >= p.due) p.scene = m.scene;
      const to = aim(p, i), k = to.k || o.k || 150, c = to.c || o.c || 18;
      for (const key of KEYS) {
        if (calm || first) { p.v[key] = to[key]; p.d[key] = 0; continue; }
        p.d[key] += ((to[key] - p.v[key]) * k - p.d[key] * c) * dt;
        p.v[key] += p.d[key] * dt;
      }
    });
  }

  function paint(dt) {
    const u = m.u;
    for (const p of P) {
      const v = p.v;
      let css = `translate3d(${(v.x * u).toFixed(2)}px,${(v.y * u).toFixed(2)}px,0)`;
      css += ` rotate(${v.r.toFixed(2)}deg) scale(${v.s.toFixed(4)})`;
      if (css !== p.css) p.el.style.transform = p.css = css;
      const op = Math.max(0, Math.min(1, v.o)).toFixed(3);
      if (op !== p.op) p.el.style.opacity = p.op = op;
    }
    o.after && o.after(m, dt);
  }

  function frame(now) {
    raf = 0;
    const gap = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;  // capped: no explosion after a stall
    for (let left = gap; left > 1e-6; left -= 1 / 240) step(Math.min(left, 1 / 240));
    paint(gap);
    wake();
  }
  function wake() {
    if (calm) { still(); return; }
    if (!raf && seen && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function still() { P.forEach(p => p.scene = m.scene); step(0); paint(0); }  // reduced motion: finished shapes only
  function sleep() { cancelAnimationFrame(raf); raf = 0; }

  function setScene(n) {
    if (n === m.scene) return;
    m.scene = n; stage.dataset.on = n;
    P.forEach((p, i) => p.due = m.t + (o.delay ? o.delay(i, n) : i * .022));
    wake();
  }

  // The section crossing a thin line is the active one. On narrow screens the line sits below the stage.
  let io;
  function watch() {
    io && io.disconnect();
    io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && setScene(+e.target.dataset.scene)),
      {rootMargin: narrow.matches ? '-74% 0px -25% 0px' : '-50% 0px -49% 0px'});
    sections.forEach(s => io.observe(s));
  }
  narrow.addEventListener('change', watch); watch();
  new IntersectionObserver(es => { seen = es[0].isIntersecting; if (seen) { last = performance.now(); wake(); } else sleep(); }).observe(stage);
  document.addEventListener('visibilitychange', () => { if (document.hidden) sleep(); else { last = performance.now(); wake(); } });

  // Pointer: handlers only store numbers (scrollY is not a layout read).
  function where(e) {
    const top = Math.min(Math.max(box.from - scrollY, 0), box.to - scrollY - box.h);
    m.p.x = (e.clientX - box.left) / m.u; m.p.y = (e.clientY - top - box.h / 2) / m.u;
  }
  let sx = 0, sy = 0, travel = 0;
  stage.addEventListener('pointerdown', e => {
    if (e.target.closest('button,a') || e.button) return;
    where(e); m.p.down = m.p.in = true; sx = e.clientX; sy = e.clientY; travel = 0;
    stage.setPointerCapture(e.pointerId);
    wake();
  });
  stage.addEventListener('pointermove', e => {
    where(e); m.p.in = true;
    if (m.p.down) travel = Math.max(travel, Math.hypot(e.clientX - sx, e.clientY - sy));
  });
  const end = e => {
    if (!m.p.down) return;
    m.p.down = false;
    if (e.type === 'pointerup' && travel < 8) o.tap && o.tap(m);
    if (e.pointerType !== 'mouse') leave();
    if (calm) still();
  };
  const leave = () => { m.p.in = false; m.p.x = m.p.y = 1e5; };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  stage.addEventListener('pointerleave', () => !m.p.down && leave());
  const btn = stage.querySelector('button');
  btn && btn.addEventListener('click', () => { o.action && o.action(m); wake(); if (calm) still(); });

  new ResizeObserver(measure).observe(stage);
  addEventListener('resize', measure);
  measure(); step(0); paint(0); first = false; o.intro && !calm && o.intro(m); stage.classList.add('ready');

  addEventListener('motionchange', ev => {          // the header's Motion switch
    m.calm = calm = ev.detail.calm;
    sleep(); last = performance.now(); wake();
  });
  return m;
}

(() => {
const N = 24, stage = document.querySelector('.stage');
if (!stage || !stage.querySelector('.hub')) return;
const COL = ['#F1EBDF', '#F2C57E', '#E39A5A', '#D0644A'];
const bars = Array.from({length: N}, () => {
  const el = document.createElement('div');
  el.className = 'pc bar'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i></i>';
  stage.insertBefore(el, stage.firstChild.nextSibling);
  return el;
});
const hub = stage.querySelector('.hub'), words = [...stage.querySelectorAll('.word')];
const els = [...bars, hub, ...words];
const lit = bars.map(b => b.firstChild), glow = new Array(N).fill(0), push = bars.map(() => ({y: 0, v: 0}));
const out = [false, false, false];
// the equaliser section: the app's six presets as five slider positions, -1 low to 1 high
const PRESETS = [[0, 0, 0, 0, 0], [1, .6, 0, 0, 0], [-.4, 0, .8, .5, -.2], [0, 0, 0, .6, 1], [.7, .2, -.4, .3, .7], [.8, .3, -.2, .1, .8]];
let run = -1;

// word-pills for the lyric scene: one bar is a short word, two overlapped bars are a long one
const ROWS = [[1, 2, 2], [2, 1, 1, 1], [2, 2, 1], [1, 1, 2], [2, 1, 2]];
const WORDS = [];
ROWS.forEach((row, r) => {
  const len = n => n === 2 ? 270 : 170, gap = 34;
  let x = -(row.reduce((t, n) => t + len(n), 0) + gap * (row.length - 1)) / 2;
  for (const n of row) {
    WORDS.push({r, x: x + 85});
    if (n === 2) WORDS.push({r, x: x + 185});
    x += len(n) + gap;
  }
});
console.assert(WORDS.length === N, 'lyric scene needs exactly one place per bar', WORDS.length);

// down arrow with its tray, as places for the 24 bars
const ARROW = [];
for (const x of [-46, 0, 46]) for (const y of [-300, -190, -80]) ARROW.push({x, y, r: 0});
for (const side of [-1, 1]) for (let k = 0; k < 6; k++) {
  const along = [30, 100, 170][k % 3], across = k < 3 ? 0 : 40;       // two rows make a thick head
  ARROW.push({x: side * (along * .707 + 30) + side * across * .0, y: 150 - along * .707 - across, r: side * 45});
}
for (const x of [-150, 0, 150]) ARROW.push({x, y: 300, r: 90, tray: true});

const colour = i => COL[Math.floor(i / 2) % 4];

function bar(i, s, t, m) {
  if (s === 0) {                                  // equaliser: 12 columns, two bars sliding apart
    const col = i >> 1, up = i % 2 ? 1 : -1;
    const level = Math.max(0, .5 + .3 * Math.sin(t * 3.1 + col * .85) + .22 * Math.sin(t * 5.3 - col * 1.7));
    return {x: (col - 5.5) * 72, y: up * Math.min(68, 4 + 66 * level), k: 260, c: 22};
  }
  if (s === 1) {                                  // the player's seek bar as a waveform
    const a = Math.abs(Math.sin(i * .9 + 1) * Math.cos(i * .33));
    return {x: (i - 11.5) * 39, y: 22 * Math.sin(t * 3 - i * .5), s: .38 + .44 * a};
  }
  if (s === 4) {                                  // five bands: a knob over a three-bar track
    if (i >= 20) return {o: 0, s: .3};
    const col = i >> 2, n = i % 4, x = (col - 2) * 170;
    if (n) return {x, y: (n - 2) * 150, s: .8};
    return {x, y: -190 * PRESETS[Math.floor(t / 1.8) % 6][col], r: 90, s: .7, k: 190, c: 20};
  }
  if (s === 5) {                                  // record: the bars become grooves around a label
    const a = i / N * 360 + t * 14, rad = a * Math.PI / 180;
    const beat = 14 * Math.max(0, Math.sin(t * 4 - i * Math.PI / 4));
    return {x: Math.sin(rad) * (310 + beat), y: -Math.cos(rad) * (310 + beat), r: i / N * 360 + t * 14, k: 190, c: 20};
  }
  if (s === 2) {                                  // three plugs meeting three sockets
    const pair = i >> 3, n = i % 8, y = (pair - 1) * 250;
    const gap = out[pair] ? 150 : 14 + 22 * Math.max(0, Math.sin(t * 1.8 - pair * 1.3));
    if (n < 3) return {x: -135 - gap, y: y + (n - 1) * 36, r: 90};          // plug body
    if (n < 5) return {x: -40 - gap, y: y + (n === 3 ? -24 : 24), r: 90, s: .72};  // prongs
    return {x: 118 + gap * .35, y: y + (n - 6) * 36, r: 90};                // socket
  }
  if (s === 3) {                                  // lyric lines, one lit at a time
    const w = WORDS[i], now = Math.floor(t / 1.5) % 5, on = w.r === now;
    return {x: w.x * (on ? 1.04 : 1), y: (w.r - 2) * 108 - (on ? 10 : 0), r: 90};
  }
  const a = ARROW[i], bob = a.tray ? 0 : 36 * Math.abs(Math.sin(t * 2));
  return {x: a.x, y: a.y + bob - (a.tray ? 0 : 30), r: a.r};
}

const m = Motion({
  els, k: 170, c: 19,
  pose(i, s, t, m) {
    if (i === N) return s === 5 ? {s: 1 + .03 * Math.sin(t * 4), r: t * 14} : {s: .2, o: 0};
    if (i > N) {
      const p = i - N - 1;
      return s === 2 ? {x: -20, y: (p - 1) * 250 + 100, o: out[p] ? .35 : 1} : {x: -20, y: (p - 1) * 250 + 150, o: 0};
    }
    const p = bar(i, s, t, m);
    p.y = (p.y || 0) + push[i].y;
    return p;
  },
  delay: (i, n) => i < N ? (n === 3 ? WORDS[i].r * .06 + i * .006 : (i % 12) * .022) : .2,
  intro(m) { for (let i = 0; i < N; i++) { m.states[i].y += 520 + (i >> 1) * 40; m.states[i].o = 0; } },
  tap(m) {
    if (m.scene === 2) { const p = Math.max(0, Math.min(2, Math.round(m.p.y / 250) + 1)); out[p] = !out[p]; }
    else for (let i = 0; i < N; i++) { const v = m.states[i], d = Math.hypot(m.p.x - v.x, m.p.y - v.y); if (d < 230) { push[i].v += 1500 * (1 - d / 230); glow[i] = 1; } }
  },
  action(m) {
    if (m.scene === 2) { const p = out.indexOf(false); if (p < 0) out.fill(false); else out[p] = true; }
    else run = 0;
  },
  after(m, dt) {
    if (run >= 0) {                              // keyboard version of dragging across the keys
      const i = Math.floor(run);
      run += dt * 30;
      for (let k = i; k < Math.min(N, Math.floor(run)); k++) { push[k].v += 1100; glow[k] = 1; }
      if (run >= N) run = -1;
    }
    const now = Math.floor(m.t / 1.5) % 5;
    for (let i = 0; i < N; i++) {
      const v = m.states[i], p = push[i];
      let want = 0;
      if (m.p.in) {                              // the bars give way like keys under the pointer
        const dx = Math.abs(m.p.x - v.x), dy = Math.abs(m.p.y - (v.y - p.y));
        if (dx < 120 && dy < 190) want = 62 * (1 - dx / 120) * (1 - dy / 190) * (m.p.down ? 1.7 : 1);
        if (want > 22) glow[i] = 1;
      }
      for (let left = dt; left > 1e-6; left -= 1 / 120) {
        const h = Math.min(left, 1 / 120);
        p.v += ((want - p.y) * 260 - p.v * 15) * h; p.y += p.v * h;
      }
      glow[i] = Math.max(0, glow[i] - dt * 1.8);
      if (m.calm) p.y = p.v = glow[i] = 0;
      const on = (m.scene === 3 && WORDS[i].r === now) || (m.scene === 1 && i <= Math.floor(m.t * 5) % N);
      const g = Math.max(glow[i], on ? 1 : 0).toFixed(2);
      if (lit[i].style.opacity !== g) lit[i].style.opacity = g;
    }
    const b = stage.querySelector('.act'), label = m.scene === 2 ? 'Unplug one' : 'Play a run';
    if (b.textContent !== label) b.textContent = label;
  }
});

// colour follows the shape: warm by column, by plug side, by slider part, or one arrow
function paint(n) {
  bars.forEach((b, i) => b.style.background =
    n === 1 || n === 3 ? '#3F3B34' :
    n === 2 ? (i % 8 < 3 ? '#E39A5A' : i % 8 < 5 ? '#F2C57E' : '#F1EBDF') :
    n === 4 ? (i % 4 ? '#3F3B34' : COL[(i >> 2) % 4]) :
    n === 6 ? (ARROW[i].tray ? '#D0644A' : '#F2C57E') : colour(i));
}
paint(0);
new MutationObserver(() => paint(+stage.dataset.on)).observe(stage, {attributes: true, attributeFilter: ['data-on']});
})();
