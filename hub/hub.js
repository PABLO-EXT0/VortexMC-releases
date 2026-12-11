// Gilt hub sky: an ambient starfield behind the landing page. Three depth layers and a gold nebula that follow the pointer.
// Calm mode (switch or OS setting) draws one still frame. The loop stops while the tab is hidden. DPR is capped at 2.
// Exposes Gilt.sky.pause() / resume() / redraw() for later phases.
(() => {
  const root = document.documentElement, cv = document.getElementById('sky');
  const cx = cv && cv.getContext('2d');
  if (!cx) return;
  const calm = () => root.classList.contains('calm');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const TAU = Math.PI * 2, GOLD = 'rgb(205,168,102)', CREAM = 'rgb(241,235,223)';

  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const LAYERS = [
    { n: 170, r: [.45, .85], a: [.14, .5], f: .1, dr: .5 },
    { n: 90, r: [.8, 1.3], a: [.22, .65], f: .3, dr: 1.2 },
    { n: 34, r: [1.3, 2.2], a: [.35, .85], f: .65, dr: 2.4, glow: true },
  ];
  const field = LAYERS.map(L => Array.from({ length: L.n }, () => ({
    x: rnd(), y: rnd(), r: lerp(L.r[0], L.r[1], rnd()), a: lerp(L.a[0], L.a[1], rnd()),
    gold: rnd() < .2, tw: rnd() < .45 ? .4 + rnd() * 1.2 : 0, ph: rnd() * 6.28,
  })));
  const motes = Array.from({ length: 6 }, () => ({ x: rnd(), y: rnd(), r: 140 + rnd() * 160, a: .05 + rnd() * .05, dr: (rnd() - .5) * 3 }));
  const sprite = rgb => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(.25, `rgba(${rgb},.35)`); r.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c; };
  const sprGold = sprite('205,168,102'), sprCream = sprite('241,235,223');

  let W = 0, H = 0, dpr = 1, raf = 0, last = 0, running = false;
  const T0 = performance.now(), ptr = { x: 0, y: 0 }, off = { x: 0, y: 0 };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    render(performance.now(), 0);
  }

  function render(now, dt) {
    const still = calm(), T = still ? 99 : (now - T0) / 1000;
    if (still) { off.x = off.y = 0; }
    else {
      const k = Math.min(1, dt * 4);
      off.x = lerp(off.x, ptr.x * 22 + Math.sin(T * .13) * 5, k); off.y = lerp(off.y, ptr.y * 16 + Math.cos(T * .1) * 4, k);
    }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    const fade = still ? 1 : clamp(T / 1.6, 0, 1), small = W < 768;
    // nebula first: soft gold clouds in the back
    motes.forEach((m, i) => {
      const x = ((m.x * (W + 300) + m.dr * T + (W + 300) * 4) % (W + 300)) - 150 + off.x * 1.7, y = m.y * H + off.y * 1.7, r = m.r;
      cx.globalAlpha = m.a * fade; cx.drawImage(i % 3 === 2 ? sprCream : sprGold, x - r, y - r, r * 2, r * 2);
    });
    LAYERS.forEach((L, li) => {
      const N = small ? Math.ceil(field[li].length * .6) : field[li].length;
      for (let i = 0; i < N; i++) {
        const p = field[li][i];
        const x = ((p.x * (W + 80) + L.dr * T) % (W + 80)) - 40 + off.x * L.f, y = ((p.y * (H + 80) - L.dr * .3 * T + (H + 80) * 4) % (H + 80)) - 40 + off.y * L.f;
        const tw = p.tw && !still ? .72 + .28 * Math.sin(T * p.tw + p.ph) : 1, a = p.a * tw * fade;
        cx.fillStyle = p.gold ? GOLD : CREAM; cx.globalAlpha = a; cx.beginPath(); cx.arc(x, y, p.r, 0, TAU); cx.fill();
        if (L.glow) { cx.globalAlpha = a * .45; cx.drawImage(p.gold ? sprGold : sprCream, x - p.r * 5, y - p.r * 5, p.r * 10, p.r * 10); }
      }
    });
    cx.globalAlpha = 1;
  }

  function frame(now) {
    raf = 0; if (!running) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    render(now, dt);
    if (!calm()) raf = requestAnimationFrame(frame);
  }
  function resume() { if (running || document.hidden) return; running = true; last = performance.now(); if (!calm()) raf = requestAnimationFrame(frame); else render(last, 0); }
  function pause() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { ptr.x = e.clientX / W - .5; ptr.y = e.clientY / H - .5; } }, { passive: true });
  addEventListener('resize', resize);
  addEventListener('motionchange', () => { pause(); resume(); render(performance.now(), 0); });
  document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume());
  window.Gilt = Object.assign(window.Gilt || {}, { sky: { pause, resume, redraw: () => render(performance.now(), 0) } });
  resize(); resume();
})();
