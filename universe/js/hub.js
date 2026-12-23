// The hub's own state and controls: scroll, swipe, arrow keys, buttons and dragging. Knows nothing about WebGL.
import { ORDER, WIDE, TALL, SPAN } from './map.js?v=46fd1d4de1';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function createHub({ wake, isCalm, has3D, zoomOut, hitTest, land, stacked }) {
  const dock = $$('#dock a');
  let el = null, stop = null, marks = []; // the hub's own markup, while it is the page on screen
  let yawG = 0, pitchG = 0, shown = -2, snap, down = null, moved = 0;

  const hub = { tour: 0, goal: 0, yaw: 0, pitch: 0, mx: 0, my: 0, hot: null, active: false, mount, step, place, reset, show, flat };

  // tour: 0 is the whole map, 1 to ORDER.length are the worlds in order.
  const jump = () => isCalm() || !has3D();
  const go = d => { hub.goal = clamp(Math.round(hub.goal) + d, 0, ORDER.length); if (jump()) hub.tour = hub.goal; show(); wake(); };
  // Home goes straight out to the whole map from wherever the tour is, never back through the worlds in between.
  const home = () => {
    clearTimeout(snap); // a swipe still settling must not send us off again
    hub.goal = 0; yawG = pitchG = 0;
    const away = hub.tour > 0, node = el;
    if (jump() || away) hub.tour = 0;
    if (away) hub.yaw = hub.pitch = 0;
    show();
    // With motion on, the words wait until the camera is out.
    if (away && !jump()) { node.classList.add('moving'); zoomOut(() => node.classList.remove('moving')); }
    wake();
  };
  hub.home = home;
  function reset() { hub.tour = hub.goal = 0; hub.yaw = hub.pitch = yawG = pitchG = 0; shown = -2; setHot(null); show(); }
  function nudge(d) {
    clearTimeout(snap);
    if (jump()) { snap = setTimeout(() => go(Math.sign(d)), 60); return; }
    hub.goal = clamp(hub.goal + d, 0, ORDER.length);
    snap = setTimeout(() => { const base = Math.round(hub.tour), diff = hub.goal - base, near = Math.round(hub.goal); hub.goal = clamp(Math.abs(diff) > .12 ? (diff > 0 ? Math.max(base + 1, near) : Math.min(base - 1, near)) : base, 0, ORDER.length); }, 150);
    wake();
  }
  function step(dt, calm) {
    const m = hub.goal - hub.tour, s = calm ? 1 : Math.min(1, dt * 5);
    hub.tour += calm ? m : clamp(m * Math.min(1, dt * 4.2), -dt * 1.15, dt * 1.15);
    if (Math.abs(hub.goal - hub.tour) < .0015) hub.tour = hub.goal;
    hub.yaw += (yawG - hub.yaw) * s; hub.pitch += (pitchG - hub.pitch) * s;
    if (hub.active) show();
  }
  function show() {
    if (!hub.active) return;
    const at = Math.round(hub.tour), i = at - 1, there = Math.abs(hub.tour - at) < .22;
    el.classList.toggle('moving', !there); el.classList.toggle('at-world', i >= 0);
    if (!there || shown === i) return;
    shown = i; document.body.dataset.light = i < 0 ? 'hub' : ORDER[i];
    $$('#stop article').forEach((a, j) => { a.hidden = j !== i; }); $('#intro').hidden = i >= 0; stop.hidden = i < 0;
    dock.forEach((a, j) => i === j ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    $('#prev').disabled = i < 0; $('#next').disabled = i === ORDER.length - 1; $('#tomap').hidden = i < 0;
    $('#where').textContent = i < 0 ? 'Tour' : `${i + 1} of ${ORDER.length}`;
    if (!has3D()) flat();
  }
  function place(points) { if (hub.active) points.forEach(([x, y], i) => { marks[i].style.transform = `translate(-50%,0) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }); }
  // Without WebGL the same map is drawn with pictures of the worlds.
  function flat() {
    if (!hub.active) return;
    const tl = stacked(), L = tl ? TALL : WIDE, tn = tl ? 1.2 : .933, i = Math.round(hub.tour) - 1;
    $$('#flat img').forEach((m, j) => {
      const [x, y, d] = L[ORDER[j]], on = i === j;
      Object.assign(m.style, { left: (on ? (tl ? 50 : 70) : x * 50 + 50) + '%', top: (on ? (tl ? 32 : 46) : 50 - y * 50) + '%', width: (on ? (tl ? 46 : 62) : SPAN[ORDER[j]] / d / tn * 100) + 'vh', opacity: i < 0 || on ? 1 : 0 });
    });
    place(ORDER.map(n => { const [x, y, d] = L[n]; return [(x * .5 + .5) * innerWidth, (.5 - y * .5 + (n === 'vidsize' ? 2.85 : 2.3) / d / tn) * innerHeight]; }));
  }
  const setHot = h => { if (h === hub.hot) return; hub.hot = h; el?.classList.toggle('pointing', h !== null); marks.forEach((m, i) => m.classList.toggle('hot', i === h)); wake(); };
  const point = a => { const i = ORDER.indexOf(a.dataset.app); a.onmouseenter = a.onfocus = () => hub.active && setHot(i); a.onmouseleave = a.onblur = () => setHot(null); };
  dock.forEach(point);

  function mount(node) { // the hub's markup, or null when a page takes its place
    el = node; hub.active = !!el; down = null; clearTimeout(snap);
    if (!el) { hub.hot = null; return; }
    stop = $('#stop'); marks = $$('#marks a'); marks.forEach(point);
    $('#prev').onclick = () => go(-1); $('#next').onclick = () => go(1); $('#tomap').onclick = home;
    el.addEventListener('wheel', e => { e.preventDefault(); nudge(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) / 420); }, { passive: false });
    el.addEventListener('pointerdown', e => { if (e.button || e.target.closest('a,button')) return; down = { x: e.clientX, y: e.clientY, yaw: yawG, pitch: pitchG, t: e.pointerType, ax: 0, used: 0 }; moved = 0; });
    reset();
  }
  addEventListener('keydown', e => {
    if (!hub.active || e.altKey || e.ctrlKey || e.metaKey) return;
    if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); go(1); }
    if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(-1); }
    if (e.key === 'Escape' || e.key === 'Home') home();
  });

  // Drag to look around, click a world to land on it.
  addEventListener('pointermove', e => {
    if (!hub.active) return;
    if (e.pointerType === 'mouse' && !isCalm()) { hub.mx = e.clientX / innerWidth * 2 - 1; hub.my = e.clientY / innerHeight * 2 - 1; }
    if (!down) { if (e.pointerType === 'mouse') setHot(e.target.closest?.('a,button') ? hub.hot : hitTest(e.clientX, e.clientY)); return; }
    const dx = e.clientX - down.x, dy = e.clientY - down.y; moved = Math.max(moved, Math.hypot(dx, dy));
    if (down.t !== 'mouse' && !down.ax && moved > 10) down.ax = Math.abs(dy) > Math.abs(dx) ? 2 : 1;
    if (down.ax === 2) { nudge((-dy - down.used) / (innerHeight * .42)); down.used = -dy; }
    else { const lim = hub.tour > .5 ? 1.25 : .7; yawG = clamp(down.yaw - dx * .006, -lim, lim); if (down.t === 'mouse') pitchG = clamp(down.pitch + dy * .005, -.6, .6); }
    wake();
  });
  const end = e => { if (down && hub.active && moved < 8 && e.type === 'pointerup') { const h = hitTest(e.clientX, e.clientY); if (h !== null) land(ORDER[h]); } down = null; };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  return hub;
}
