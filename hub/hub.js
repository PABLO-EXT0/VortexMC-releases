// Gilt hub: Constellation. One canvas (depth starfield, lines, per-star behaviours) behind four real links.
(() => {
  const root = document.documentElement, stage = document.getElementById('stage');
  const cons = stage.querySelector('.cons'), cv = document.getElementById('sky');
  const cx = cv.getContext('2d');
  if (!cx) { root.classList.remove('js'); return; }
  const bloom = document.getElementById('bloom'), veil = document.getElementById('veil');
  const stars = [...stage.querySelectorAll('.star')].map((a, i) => ({ a, i, I: 1, clk: 0, q: { x: 0, y: 0 } }));
  const AT = [.6, 1.35, 1.95, 2.5]; // star appear times (s), match hub.css --d
  const EDGES = [[0, 1, .9, 1.45], [1, 2, 1.5, 2.05], [2, 3, 2.05, 2.6], [1, 3, 2.2, 2.75]];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const mobileMQ = matchMedia('(max-width:47.99rem)');
  const calm = () => root.classList.contains('calm');

  let W = 0, H = 0, dpr = 1, U = 1; // U: px per layout unit, same as CSS --u
  let T0 = performance.now() - (root.classList.contains('noint') ? 10000 : 0);
  let running = false, last = 0, raf = 0, falling = null, shoot = null, nextShoot = 9;
  const off = { x: 0, y: 0 }, ptr = { x: 0, y: 0 }, dg = { x: 0, y: 0 };
  let dragging = false, moved = 0, lastPT = 'mouse', lastXY = { x: 0, y: 0 };
  let cam = { z: 1, ox: 0, oy: 0 };

  // ---------- starfield ----------
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const LAYERS = [
    { n: 170, r: [.45, .85], a: [.14, .5], f: .1, zf: .22, dr: .5 },
    { n: 90, r: [.8, 1.3], a: [.22, .65], f: .3, zf: .5, dr: 1.2 },
    { n: 34, r: [1.3, 2.2], a: [.35, .85], f: .65, zf: 1, dr: 2.4, glow: true },
  ];
  const field = LAYERS.map(L => Array.from({ length: L.n }, () => ({
    x: rnd(), y: rnd(), r: lerp(L.r[0], L.r[1], rnd()), a: lerp(L.a[0], L.a[1], rnd()),
    gold: rnd() < .16, tw: rnd() < .45 ? .4 + rnd() * 1.2 : 0, ph: rnd() * 6.28,
  })));
  const motes = Array.from({ length: 7 }, () => ({ x: rnd(), y: rnd(), r: 70 + rnd() * 90, a: .035 + rnd() * .04, gold: rnd() < .6, dr: (rnd() - .5) * 3 }));
  const spr = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c; })();

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    U = mobileMQ.matches ? .8 : Math.min(W / 1440, H / 900);
    measure(); if (!running) render(performance.now(), 0);
  }
  function measure() { // rest centres, stage-relative (unaffected by transforms)
    stars.forEach(s => { s.q.x = cons.offsetLeft + s.a.offsetLeft + s.a.offsetWidth / 2; s.q.y = cons.offsetTop + s.a.offsetTop + s.a.offsetHeight / 2; });
  }

  // ---------- behaviours ----------
  const h2 = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
  const TAU = Math.PI * 2;
  function fxVortex(c, s, clk, A) {
    for (let i = 0; i < 44; i++) {
      const u = (clk / 10 + (i * .618034) % 1) % 1, arm = i % 3;
      const r = (11 + 80 * Math.pow(1 - u, 1.5)) * s, th = arm * 2.094 + h2(i, 1) * .5 + u * 5.4 + clk * .05;
      const a = Math.pow(Math.sin(Math.PI * u), .8) * .62 * A;
      cx.fillStyle = i % 4 === 0 ? GOLD : CREAM; cx.globalAlpha = i % 4 === 0 ? a : a * .8;
      cx.beginPath(); cx.arc(c.x + Math.cos(th) * r, c.y + Math.sin(th) * r, (.6 + h2(i, 2) * 1.1) * Math.max(.8, s), 0, TAU); cx.fill();
    }
    cx.globalAlpha = 1;
  }
  function fxLedger(c, s, clk, A) {
    const hf = clk * 7.5, hi = Math.floor(hf), fr = hf - hi, head = hi + (fr < .35 ? 1 - Math.pow(1 - fr / .35, 3) : 1);
    cx.lineWidth = Math.max(1, 1.1 * s); cx.lineCap = 'round';
    for (let j = 0; j < 60; j++) {
      const d = ((head - j) % 60 + 60) % 60, tr = d < 16 ? Math.pow(1 - d / 16, 1.6) : 0, ang = j / 60 * TAU - Math.PI / 2;
      const r0 = 28 * s, len = ((j % 5 === 0 ? 7 : 4.5) + (d < 1.2 ? 2.5 : 0)) * s, ca = Math.cos(ang), sa = Math.sin(ang);
      if (tr > .02) { cx.strokeStyle = GOLD; cx.globalAlpha = A * (.2 + .8 * tr); } else { cx.strokeStyle = GREY; cx.globalAlpha = A * .2; }
      cx.beginPath(); cx.moveTo(c.x + ca * r0, c.y + sa * r0); cx.lineTo(c.x + ca * (r0 + len), c.y + sa * (r0 + len)); cx.stroke();
    }
    cx.globalAlpha = 1;
  }
  function fxVesper(c, s, clk, A) {
    cx.lineWidth = Math.max(1, s);
    for (let k = 0; k < 3; k++) {
      const u = (clk / 5.4 + k / 3) % 1, e = 1 - Math.pow(1 - u, 2.2), a = .6 * Math.pow(1 - u, 1.6) * A, r = (16 + 70 * e) * s;
      cx.strokeStyle = `rgba(205,168,102,${a})`; cx.beginPath(); cx.arc(c.x, c.y, r, 0, TAU); cx.stroke();
      cx.strokeStyle = `rgba(241,235,223,${a * .35})`; cx.beginPath(); cx.arc(c.x, c.y, r - 5 * s, 0, TAU); cx.stroke();
    }
  }
  function fxGrabbit(c, s, clk, A) {
    for (let i = 0; i < 9; i++) {
      const P = 2.8 + h2(i, 5) * 2.4, cyc = clk / P + h2(i, 9), n = Math.floor(cyc), u = cyc - n;
      const ang = h2(i, n) * TAU, D = (80 + h2(n, i) * 44) * s, r0 = 15 * s, r = r0 + (D - r0) * (1 - Math.pow(u, 2.3));
      const x = c.x + Math.cos(ang) * r, y = c.y + Math.sin(ang) * r, a = Math.min(1, u * 6) * .75 * A;
      const tl = Math.pow(u, 1.5) * 13 * s;
      cx.strokeStyle = `rgba(205,168,102,${a * .5})`; cx.lineWidth = Math.max(.8, s); cx.beginPath();
      cx.moveTo(x, y); cx.lineTo(x + Math.cos(ang) * tl, y + Math.sin(ang) * tl); cx.stroke();
      cx.save(); cx.translate(x, y); cx.rotate(ang + 1.2 * u); cx.fillStyle = `rgba(241,235,223,${a})`;
      const w = (1.6 + h2(i, 3) * 1.6) * Math.max(.8, s); cx.fillRect(-w, -w * .6, w * 2, w * 1.2); cx.restore();
      const age = u * P; // snap: a short flash where the previous cycle landed
      if (age < .4) { const f = age / .4; cx.strokeStyle = `rgba(241,235,223,${.55 * (1 - f) * A})`; cx.lineWidth = Math.max(1, s);
        cx.beginPath(); cx.arc(c.x, c.y, (15 + 14 * f) * s, 0, TAU); cx.stroke(); }
    }
  }
  const GREY = 'rgb(170,163,152)', GOLD = 'rgb(205,168,102)', CREAM = 'rgb(241,235,223)';
  const FX = [fxVortex, fxLedger, fxVesper, fxGrabbit];

  // ---------- frame ----------
  const ease3 = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
  function render(now, dt) {
    const still = calm(), T = still ? 99 : (now - T0) / 1000;
    const sr = stage.getBoundingClientRect();
    // active star (hover / focus / tap)
    const act = still ? -1 : stars.findIndex(s => s.a.matches(':hover, :focus-visible, .open'));
    // parallax target
    if (still) { off.x = off.y = 0; } else {
      if (!dragging) { dg.x *= Math.exp(-dt * .9); dg.y *= Math.exp(-dt * .9); }
      const sway = { x: Math.sin(T * .13) * 5, y: Math.cos(T * .1) * 4 };
      const k = Math.min(1, dt * 4);
      off.x = lerp(off.x, ptr.x * 16 + dg.x + sway.x, k); off.y = lerp(off.y, ptr.y * 12 + dg.y + sway.y, k);
    }
    // fall (zoom into a star)
    let fp = 0; if (falling) { fp = clamp((now - falling.t0) / falling.dur, 0, 1); cam.z = Math.exp(Math.log(9) * Math.pow(fp, 2.2)); cam.ox = falling.ox; cam.oy = falling.oy; }
    else { cam.z = 1; cam.ox = cam.oy = 0; }
    const zPrev = falling ? falling.zPrev : 1; if (falling) falling.zPrev = cam.z;
    const settle = .07 * (1 - ease3(T / 3.4));
    const scr = (q) => { // rest position -> screen
      const x0 = sr.left + q.x + off.x, y0 = sr.top + q.y + off.y;
      return falling ? { x: cam.ox + cam.z * (x0 - cam.ox), y: cam.oy + cam.z * (y0 - cam.oy) } : { x: x0, y: y0 };
    };
    // DOM layer follows the same mapping
    const tx = falling ? (cam.ox * (1 - cam.z) + cam.z * off.x) : off.x, ty = falling ? (cam.oy * (1 - cam.z) + cam.z * off.y) : off.y;
    const A = tx + (cam.z - 1) * sr.left, B = ty + (cam.z - 1) * sr.top;
    cons.style.transform = still && !falling ? '' : `translate3d(${A.toFixed(2)}px,${B.toFixed(2)}px,0) scale(${cam.z.toFixed(4)})`;
    cons.style.transformOrigin = '0 0';

    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    // starfield: three depth layers + foreground motes
    const mob = mobileMQ.matches, ccx = W / 2, ccy = H / 2;
    const oX = falling ? cam.ox : ccx, oY = falling ? cam.oy : ccy;
    const fade = still ? 1 : ease3(T / 1.8);
    LAYERS.forEach((L, li) => {
      const ls = (1 + (cam.z - 1) * L.zf) * (1 + settle * L.zf), lp = (1 + (zPrev - 1) * L.zf) * (1 + settle * L.zf);
      const N = mob ? Math.ceil(field[li].length * .6) : field[li].length;
      for (let i = 0; i < N; i++) {
        const p = field[li][i];
        let x = ((p.x * (W + 80) + L.dr * T) % (W + 80)) - 40 + off.x * L.f, y = ((p.y * (H + 80) - L.dr * .3 * T + (H + 80) * 4) % (H + 80)) - 40 + off.y * L.f;
        const X = oX + ls * (x - oX), Y = oY + ls * (y - oY);
        if (X < -20 || X > W + 20 || Y < -20 || Y > H + 20) continue;
        const tw = p.tw && !still ? .72 + .28 * Math.sin(T * p.tw + p.ph) : 1, a = p.a * tw * fade;
        // two fixed colours + globalAlpha: no colour string is built and parsed per star per frame
        if (falling && li > 0) { // streak: stars rush outward as we fall
          const PX = oX + lp * (x - oX), PY = oY + lp * (y - oY);
          cx.strokeStyle = p.gold ? GOLD : CREAM; cx.globalAlpha = Math.min(1, a * (1 + fp * 1.2)); cx.lineWidth = p.r * (1 + fp); cx.beginPath(); cx.moveTo(PX, PY); cx.lineTo(X, Y); cx.stroke();
        } else {
          cx.fillStyle = p.gold ? GOLD : CREAM; cx.globalAlpha = a; cx.beginPath(); cx.arc(X, Y, p.r * (1 + (ls - 1) * .5), 0, TAU); cx.fill();
        }
        if (L.glow) { cx.globalAlpha = a * .45; cx.drawImage(spr, X - p.r * 5, Y - p.r * 5, p.r * 10, p.r * 10); }
        cx.globalAlpha = 1;
      }
    });
    motes.forEach(m => {
      const ls = 1 + (cam.z - 1) * 2.2;
      const x = ((m.x * (W + 300) + m.dr * T + (W + 300) * 4) % (W + 300)) - 150 + off.x * 1.7, y = m.y * H + off.y * 1.7;
      const X = oX + ls * (x - oX), Y = oY + ls * (y - oY), r = m.r * ls;
      cx.globalAlpha = m.a * fade * (falling ? 1 - fp * .8 : 1); cx.fillStyle = m.gold ? '#CDA866' : '#F1EBDF';
      cx.drawImage(spr, X - r, Y - r, r * 2, r * 2); cx.globalAlpha = 1;
      cx.globalCompositeOperation = 'source-over';
    });
    // shooting star (rare, only at rest)
    if (!still && !falling && T > nextShoot && !shoot) { shoot = { t: T, x: W * (.5 + rnd() * .45), y: H * (.04 + rnd() * .22) }; nextShoot = T + 16 + rnd() * 12; }
    if (shoot) { const k = (T - shoot.t) / 1.1; if (k > 1) shoot = null; else {
      const x = shoot.x - k * 260, y = shoot.y + k * 110, a = Math.sin(Math.PI * k) * .5, g = cx.createLinearGradient(x, y, x + 90, y - 38);
      g.addColorStop(0, `rgba(241,235,223,${a})`); g.addColorStop(1, 'rgba(241,235,223,0)'); cx.strokeStyle = g; cx.lineWidth = 1.1;
      cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + 90, y - 38); cx.stroke(); } }

    // constellation lines
    const pos = stars.map(s => scr(s.q));
    const dimK = act >= 0 ? .2 : 1;
    stars.forEach(s => { s.dimA = lerp(s.dimA ?? 1, dimK, Math.min(1, dt * 8) || 1); });
    const lineA = (falling ? 1 - clamp(fp * 3, 0, 1) : 1);
    cx.lineWidth = 1.2; cx.lineCap = 'butt';
    EDGES.forEach(([i, j, t0, t1]) => {
      if (mob && i === 1 && j === 3) return;
      const p = still ? 1 : ease3((T - t0) / (t1 - t0)); if (p <= 0) return;
      const a = pos[i], b = pos[j], a0 = .55 * lineA * Math.min(stars[i].dimA, stars[j].dimA) * (act >= 0 ? 1 : 1);
      cx.strokeStyle = `rgba(205,168,102,${a0})`; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(lerp(a.x, b.x, p), lerp(a.y, b.y, p)); cx.stroke();
    });
    // behaviours
    stars.forEach((s, i) => {
      const fa = still ? 1 : clamp((T - AT[i] - .5) / 1.3, 0, 1); if (fa <= 0) return;
      s.I = lerp(s.I, act === i ? 1.8 : 1, Math.min(1, dt * 5) || 1);
      s.clk = still ? 3.3 : s.clk + dt * s.I;
      let A = fa * (act >= 0 && act !== i ? .3 : 1) * (falling && falling.star !== s ? 1 - clamp(fp * 3, 0, 1) : 1);
      A *= (1 + (s.I - 1) * .35);
      const sc = U * cam.z;
      FX[i](pos[i], sc, s.clk, A);
    });
    // fall: bloom + veil
    if (falling) {
      const k = Math.pow(fp, 2.6);
      bloom.style.opacity = clamp(fp * 2.2, 0, 1); bloom.style.transform = `scale(${(.01 + k * 1.1).toFixed(4)})`;
      veil.style.opacity = clamp((fp - .78) / .22, 0, 1);
      if (fp >= 1 && !falling.done) { falling.done = true; location.href = falling.href; }
    }
  }

  // ---------- loop ----------
  function tick(now) {
    if (!running) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now; render(now, dt);
    raf = requestAnimationFrame(tick);
  }
  function start() { if (running || calm() || document.hidden) return; running = true; last = performance.now(); raf = requestAnimationFrame(tick); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  function sync() { if (calm() || document.hidden) { stop(); render(performance.now(), 0); } else start(); }
  addEventListener('motionchange', sync);
  document.addEventListener('visibilitychange', sync);
  addEventListener('resize', resize);
  mobileMQ.addEventListener('change', resize);

  // ---------- interaction ----------
  const closeOpen = except => stars.forEach(s => { if (s.a !== except) s.a.classList.remove('open'); });
  addEventListener('pointerdown', e => {
    lastPT = e.pointerType; moved = 0; lastXY = { x: e.clientX, y: e.clientY };
    dragging = e.pointerType === 'mouse' && e.button === 0 && !calm();
    if (!e.target.closest('.star')) closeOpen();
  }, true);
  addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { ptr.x = e.clientX / innerWidth - .5; ptr.y = e.clientY / innerHeight - .5; }
    if (!dragging) return;
    const dx = e.clientX - lastXY.x, dy = e.clientY - lastXY.y; lastXY = { x: e.clientX, y: e.clientY }; moved += Math.abs(dx) + Math.abs(dy);
    dg.x = clamp(dg.x + dx * .5, -34, 34); dg.y = clamp(dg.y + dy * .5, -26, 26);
    if (moved > 6) root.classList.add('drag');
  });
  const up = () => { dragging = false; root.classList.remove('drag'); };
  addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  addEventListener('keydown', e => { lastPT = 'key'; if (e.key === 'Escape') { closeOpen(); document.activeElement?.blur?.(); } });

  stars.forEach(s => s.a.addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (moved > 6) { e.preventDefault(); moved = 0; return; }
    if (falling) { e.preventDefault(); return; }
    if ((lastPT === 'touch' || lastPT === 'pen') && !s.a.classList.contains('open')) { e.preventDefault(); closeOpen(s.a); s.a.classList.add('open'); return; }
    if (calm()) return; // plain navigation
    e.preventDefault(); fall(s);
  }));

  function fall(s) {
    const sr = stage.getBoundingClientRect(), x = sr.left + s.q.x + off.x, y = sr.top + s.q.y + off.y;
    falling = { star: s, t0: performance.now(), dur: 1150, ox: x, oy: y, zPrev: 1, href: s.a.href };
    root.classList.add('leaving'); s.a.classList.add('chosen');
    bloom.style.setProperty('--bx', x + 'px'); bloom.style.setProperty('--by', y + 'px');
    start();
    setTimeout(() => { if (falling && !falling.done) { falling.done = true; location.href = falling.href; } }, 1800);
  }

  // Our own fall already covers the page change; skip the cross-document crossfade.
  addEventListener('pageswap', e => { if (falling && e.viewTransition) e.viewTransition.skipTransition(); });

  // Back to a usable hub (bfcache restores the page as it left it)
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    falling = null; root.classList.remove('leaving'); stars.forEach(s => s.a.classList.remove('chosen', 'open'));
    bloom.style.opacity = 0; veil.style.opacity = 0; cons.style.transform = '';
    T0 = performance.now() - 10000; measure(); stop(); sync();
  });

  document.fonts?.ready.then(() => { measure(); if (!running) render(performance.now(), 0); });
  resize(); sync();
  window.GiltHub = { stars, get falling() { return falling; } };
})();
