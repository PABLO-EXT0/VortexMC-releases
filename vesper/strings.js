// The strings: one set of long thin lines that rebuilds into a new shape for each section.
// Lines sway at rest, ring when the pointer crosses them, and decay. No sound, no libraries.
(() => {
  const canvas = document.getElementById('strings'), ctx = canvas && canvas.getContext('2d');
  if (!ctx) return;
  const root = document.documentElement;
  const slots = [...document.querySelectorAll('.slot[data-shape]')];
  const N = 36, A = 8, T = N + A, M = 120;          // shape strings, ambient strings, points per string
  const GOLD = [205, 168, 102], CREAM = [241, 235, 223];
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };

  const X = new Float32Array(T * M), Y = new Float32Array(T * M), VX = new Float32Array(T * M), VY = new Float32Array(T * M);
  const W = new Float32Array(T * M), WV = new Float32Array(T * M);       // ringing displacement along the normal
  const RX = new Float32Array(T * M), RY = new Float32Array(T * M);      // last drawn positions, for pluck hit tests
  const TX = new Float32Array(M), TY = new Float32Array(M);
  const energy = new Float32Array(T), hl = new Float32Array(T), stiff = new Float32Array(T);
  for (let i = 0; i < T; i++) stiff[i] = .014 + hash(i + 5) * .02;

  let vw = 0, vh = 0, dpr = 1, calm = root.classList.contains('calm'), raf = 0, last = 0;
  let active = null, current = '', box = { x: 0, y: 0, w: 1, h: 1 }, started = false;
  let sockA = 0, horA = 0, pointer = null, plucked = null, lastScroll = scrollY;

  /* ---------- shapes: write the position of point u (0..1) on string i into o ---------- */
  const SOCK_X = [.62, .3, .8, .46, .92, .56];
  const sockY = (g, b) => b.y + b.h * (.5 + (g / 5 - .5) * .74);
  const sockEnd = (g, b) => b.x + b.w * SOCK_X[g];
  const EQ = [[.1, .5], [.3, .26], [.5, -.18], [.7, .34], [.9, .52]];
  const eqCurve = u => EQ.reduce((s, [c, a]) => s + a * Math.exp(-Math.pow((u - c) / .1, 2)), 0);
  const shapes = {
    v(i, u, b, o) {
      const s = Math.min(b.h * .8, b.w * .66), cx = b.x + b.w * (b.w > 700 ? .56 : .5), cy = b.y + b.h / 2, left = i < N / 2;
      const g = (left ? i : i - N / 2) / (N / 2 - 1), t = left ? u : 1 - u, off = (g - .5) * s * .26 * (1 - t * .92);
      o.x = cx + (left ? -.5 + t * .5 : .5 - t * .5) * s * 1.05 + off; o.y = cy + (-.5 + t) * s * .95;
    },
    wave(i, u, b, o) {
      const f = i / (N - 1), a = .3 + .7 * Math.abs(Math.sin(u * 8.3 + 1.1) * Math.cos(u * 3.1));
      o.x = b.x + b.w * (.01 + .98 * u);
      o.y = b.y + b.h * (.5 + (f - .5) * .5) - a * b.h * .36 * Math.sin(u * 52 + f * 2.6) * (1 - Math.abs(f - .5) * 1.2);
    },
    grooves(i, u, b, o) {
      const f = i / (N - 1), r = .24 + .76 * f, th = u * Math.PI * 2;
      o.x = b.x + b.w / 2 + Math.cos(th) * Math.min(b.w * .46, b.h * 1.35) * r;
      o.y = b.y + b.h / 2 + Math.sin(th) * b.h * .46 * r;
    },
    lyrics(i, u, b, o) {
      const gap = i % 6 === 5 ? .12 : 0, len = (.28 + .55 * hash(i * 3.3)) * (1 - gap * 2) * (i === 18 ? 1.12 : 1);
      o.x = b.x + b.w * (.1 + len * u * .8); o.y = b.y + b.h * (.07 + .86 * i / (N - 1));
    },
    eq(i, u, b, o) {
      const f = i / (N - 1);
      o.x = b.x + b.w * (.02 + .96 * u);
      o.y = b.y + b.h * (.5 - eqCurve(u) * .34 + (f - .5) * .3);
    },
    sockets(i, u, b, o) {
      const g = Math.floor(i / 6), k = i % 6 - 2.5, e = smooth((u - .15) / .72);
      o.x = b.x + (sockEnd(g, b) - b.x) * u; o.y = sockY(g, b) + k * b.h * .03 * (1 - e);
    },
    horizon(i, u, b, o) {
      const f = i / (N - 1);
      o.x = b.x + b.w * (u * 1.04 - .02); o.y = b.y + b.h * (.3 + .66 * Math.pow(f, 1.7));
    },
  };
  const hlOf = (name, i) => name === 'lyrics' ? (i === 18 ? 1 : 0) : name === 'v' ? (i % 9 === 4 ? .6 : 0) : name === 'eq' ? (i % 7 === 3 ? .5 : 0) : name === 'horizon' ? (i < 3 ? .8 : 0) : 0;

  /* ---------- layout ---------- */
  function resize() {
    vw = innerWidth; vh = innerHeight; dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
    request();
  }
  function pick() {
    let best = null, score = -1;
    for (const s of slots) {
      const r = s.getBoundingClientRect(), seen = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
      let v = seen / Math.min(r.height || 1, vh) - Math.abs(r.top + r.height / 2 - vh / 2) / vh * .25;
      if (s === active) v += .08;
      if (v > score) { score = v; best = s; }
    }
    return best;
  }
  const o = { x: 0, y: 0 };
  const CX = new Float32Array(T * M), CY = new Float32Array(T * M);   // targets, recomputed only when the shape or its box moves
  let ckey = '', ckeyDirty = true;
  function targetOf(i, b, name) {                   // fills TX/TY for string i
    if (i >= N) {                                   // ambient: long horizontals across the whole window
      const a = (i - N) / (A - 1);
      for (let j = 0; j < M; j++) { TX[j] = vw * (-.02 + 1.04 * j / (M - 1)); TY[j] = vh * (.1 + .8 * a) + Math.sin(a * 9 + j * .05) * 6; }
      return;
    }
    const fn = shapes[name];
    for (let j = 0; j < M; j++) { fn(i, j / (M - 1), b, o); TX[j] = o.x; TY[j] = o.y; }
  }
  const rect = s => { const r = s.getBoundingClientRect(); return { x: r.left, y: r.top, w: Math.max(r.width, 1), h: Math.max(r.height, 1) }; };

  /* ---------- pluck ---------- */
  function segHit(ax, ay, bx, by, cx, cy, dx, dy) {
    const d1x = bx - ax, d1y = by - ay, d2x = dx - cx, d2y = dy - cy, den = d1x * d2y - d1y * d2x;
    if (Math.abs(den) < 1e-6) return -1;
    const t = ((cx - ax) * d2y - (cy - ay) * d2x) / den, s = ((cx - ax) * d1y - (cy - ay) * d1x) / den;
    return t >= 0 && t <= 1 && s >= 0 && s <= 1 ? s : -1;
  }
  function pluck(px, py, qx, qy) {
    const sp = Math.hypot(qx - px, qy - py); if (sp < 1) return;
    const imp = clamp(sp * .22, 3, 22);
    for (let i = 0; i < T; i++) {
      const base = i * M;
      for (let j = 0; j < M - 1; j++) {
        const k = base + j, s = segHit(px, py, qx, qy, RX[k], RY[k], RX[k + 1], RY[k + 1]);
        if (s < 0) continue;
        const nx = -(RY[k + 1] - RY[k]), ny = RX[k + 1] - RX[k], l = Math.hypot(nx, ny) || 1;
        const dir = ((qx - px) * nx + (qy - py) * ny) >= 0 ? 1 : -1, a = imp * dir * (i >= N ? .6 : 1);
        for (let d = -3; d <= 3; d++) { const jj = j + d; if (jj > 0 && jj < M - 1) WV[base + jj] += a * Math.exp(-d * d / 3.5); }
        energy[i] = Math.min(1.4, energy[i] + sp / 80);
        break;
      }
    }
    request();
  }
  addEventListener('pointermove', e => {
    if (calm) return;
    pointer = { x: e.clientX, y: e.clientY };   // plucked once per frame, in frame(): a 1000 Hz mouse must not run the hit test 1000 times a second
    request();
  }, { passive: true });
  addEventListener('pointerleave', () => { pointer = null; });
  document.addEventListener('pointerleave', () => { pointer = null; });
  addEventListener('pointerup', () => { pointer = null; });

  /* ---------- frame ---------- */
  function frame(ms) {
    raf = 0;
    const dt = calm || !last ? 1 : Math.min(2.5, (ms - last) / 16.67); last = ms;
    const t = calm ? 0 : ms / 1000;
    const slot = pick();
    if (slot) {
      const name = slot.dataset.shape;
      if (slot !== active || name !== current) {
        if (started && !calm) for (let i = 0; i < N; i++) {                   // a ripple runs through every line as it rebuilds
          const j = 10 + (hash(i * 7) * (M - 20) | 0);
          for (let d = -6; d <= 6; d++) WV[i * M + j + d] += (hash(i) - .5) * 15 * Math.exp(-d * d / 12);
          energy[i] = Math.max(energy[i], .5);
        }
        active = slot; current = name;
      }
      box = rect(slot);
    }
    if (pointer && plucked && !calm) pluck(plucked.x, plucked.y, pointer.x, pointer.y);
    plucked = pointer;
    const name = current || 'v';
    const ea = 1 - Math.pow(.94, dt); sockA += ((name === 'sockets' ? 1 : 0) - sockA) * ea; horA += ((name === 'horizon' ? 1 : 0) - horA) * ea;

    for (let i = 0; i < T; i++) {
      const base = i * M;
      if (i === 0) { const k = name + box.x + box.y + box.w + box.h + vw + vh; if (k !== ckey) { ckey = k; ckeyDirty = true; } else ckeyDirty = false; }
      if (ckeyDirty) { targetOf(i, box, name); CX.set(TX, base); CY.set(TY, base); } else { TX.set(CX.subarray(base, base + M)); TY.set(CY.subarray(base, base + M)); }
      const k = calm ? 1 : stiff[i] * dt, damp = Math.pow(.86, dt);
      hl[i] += ((i < N ? hlOf(name, i) : 0) - hl[i]) * (calm ? 1 : 1 - Math.pow(.94, dt));
      let sum = 0;
      for (let j = 0; j < M; j++) {
        const p = base + j;
        if (!started || calm) { // settle at once: first paint and calm mode show the finished shape (first paint starts as a flat veil)
          X[p] = TX[j]; Y[p] = calm ? TY[j] : vh * (.3 + .4 * i / T); VX[p] = VY[p] = 0;
        } else {
          VX[p] = (VX[p] + (TX[j] - X[p]) * k) * damp; VY[p] = (VY[p] + (TY[j] - Y[p]) * k) * damp;
          X[p] += VX[p] * dt; Y[p] += VY[p] * dt;
        }
      }
      if (!calm) {                                   // wave equation: ends are fixed, so ripples bounce and die out
        const c = .3 * Math.min(dt, 1.5), dm = Math.pow(.972, dt);
        for (let j = 1; j < M - 1; j++) { const p = base + j; WV[p] = (WV[p] + (W[p - 1] + W[p + 1] - 2 * W[p]) * c - W[p] * .0015) * dm; }
        for (let j = 1; j < M - 1; j++) { const p = base + j; W[p] += WV[p] * Math.min(dt, 1.5); sum += Math.abs(W[p]); }
        energy[i] = Math.max(energy[i] * Math.pow(.985, dt), Math.min(1.4, sum / M / 14));
      } else { W.fill(0, base, base + M); WV.fill(0, base, base + M); energy[i] = 0; }
    }
    if (!started) {                                  // let the first frame run as a flat veil that gathers into the V
      started = true;
      for (let i = 0; i < T; i++) for (let j = 0; j < M; j++) { const p = i * M + j; if (!calm) { X[p] = vw * (-.02 + 1.04 * j / (M - 1)); Y[p] = vh * (.32 + .36 * i / T); } }
    }
    draw(t);
    if (!calm && !document.hidden) request();
  }

  const UM = Float32Array.from({ length: M }, (_, j) => j / (M - 1)), SU = Float32Array.from(UM, u => Math.sin(Math.PI * u));   // per-point constants
  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, vw, vh);
    if (horA > .01) {                                // dusk behind the horizon
      const hy = box.y + box.h * .3, g = ctx.createRadialGradient(box.x + box.w / 2, hy, 0, box.x + box.w / 2, hy, Math.max(box.w * .55, 200));
      g.addColorStop(0, `rgba(205,168,102,${.2 * horA})`); g.addColorStop(1, 'rgba(205,168,102,0)');
      ctx.save(); ctx.translate(0, hy); ctx.scale(1, .22); ctx.translate(0, -hy); ctx.fillStyle = g; ctx.fillRect(0, hy - 900, vw, 1800); ctx.restore();
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < T; i++) {
      const base = i * M, amb = i >= N, e = Math.min(1, energy[i]);
      const sway = calm ? 0 : (amb ? 7 : 4.5) * (.6 + hash(i) * .8), sf = .55 + hash(i + 9) * .5, sp = i * .45;
      for (let j = 0; j < M; j++) {
        const p = base + j, a = Math.max(0, j - 1), b = Math.min(M - 1, j + 1);
        let dx = X[base + b] - X[base + a], dy = Y[base + b] - Y[base + a]; const l = Math.sqrt(dx * dx + dy * dy) || 1; dx /= l; dy /= l;
        const s = sway * Math.sin(t * sf + sp + UM[j] * 7) * SU[j];
        const w = W[p] + s;
        RX[p] = X[p] - dy * w; RY[p] = Y[p] + dx * w;
      }
      const gold = i % 5 === 0 || hl[i] > .05, mixg = gold ? Math.max(hl[i], .55) : 0;
      const c = CREAM.map((v, n) => Math.round(v + (GOLD[n] - v) * Math.max(mixg, e * .6)));
      const al = amb ? .1 + e * .3 : clamp(.34 + hash(i + 2) * .3 + hl[i] * .35 + e * .3, 0, 1);
      const lw = (amb ? 1 : 1.15) + hl[i] * .9 + e * 1.2;
      path(base);
      if (e > .2 || hl[i] > .4) { ctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${.05 + .1 * Math.max(e, hl[i])})`; ctx.lineWidth = lw * 5; ctx.stroke(); }
      ctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${al})`; ctx.lineWidth = lw; ctx.stroke();
    }
    if (sockA > .02) {                               // the sockets the lines plug into
      ctx.strokeStyle = `rgba(205,168,102,${.9 * sockA})`; ctx.lineWidth = 1.5;
      for (let g = 0; g < 6; g++) {
        const x = sockEnd(g, box), y = sockY(g, box), r = Math.max(8, box.h * .05);
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 3, y - r, r * 1.5, r * 2, 4) : ctx.rect(x - 3, y - r, r * 1.5, r * 2); ctx.stroke();
      }
    }
  }
  function path(base) {
    ctx.beginPath(); ctx.moveTo(RX[base], RY[base]);
    for (let j = 1; j < M - 1; j++) { const p = base + j; ctx.quadraticCurveTo(RX[p], RY[p], (RX[p] + RX[p + 1]) / 2, (RY[p] + RY[p + 1]) / 2); }
    ctx.lineTo(RX[base + M - 1], RY[base + M - 1]);
  }

  function request() { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); }
  addEventListener('resize', resize);
  addEventListener('scroll', () => { if (!calm) { const d = scrollY - lastScroll; for (let i = 0; i < N; i++) energy[i] = Math.min(1.4, energy[i] + Math.abs(d) / 900); } lastScroll = scrollY; request(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = 0; request(); } });
  addEventListener('motionchange', e => { calm = e.detail ? !!e.detail.calm : root.classList.contains('calm'); last = 0; request(); });
  addEventListener('pageshow', request);
  window.__strings = { shape: () => current, pluck, hl, energy };      // read-only hooks for tests
  resize();
})();
