// The first page: every app as a planet on one map. A mouse or the keyboard previews an app and a click opens its page;
// with a finger the first tap previews and the second opens. The planets are the swarm's, and pictures where it can't run.
import { APPS } from './apps.js?v=4cd0448f51';
import { Swarm } from './swarm.js?v=4cd0448f51';
import { SHAPES, sample } from './shapes.js?v=4cd0448f51';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const body = document.body, stage = $('#stage'), chart = $('#chart'), lines = $('#lines');
const query = new URLSearchParams(location.search);
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

const FILTERS = [['', 'All apps', 'all'], ['play', 'Play & media', 'play'], ['everyday', 'Everyday', 'sun'], ['connections', 'Connections', 'wifi'], ['system', 'System', 'system']];
const groupName = id => FILTERS.find(f => f[0] === id)?.[1] || '';

/* ---- icons ---- */
const ICONS = {
  search: '<circle cx="10.6" cy="10.6" r="7.5"/><path d="m16 16 5 5"/>',
  github: '<path fill="currentColor" stroke="none" d="M12 .7a11.5 11.5 0 0 0-3.63 22.41c.58.11.79-.24.79-.55v-2.14c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.76 2.69 1.25 3.34.95.1-.74.4-1.25.73-1.54-2.56-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.12-3.05 0 0 .97-.31 3.17 1.18a10.94 10.94 0 0 1 5.76 0c2.2-1.49 3.17-1.18 3.17-1.18.64 1.59.24 2.76.12 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.55A11.5 11.5 0 0 0 12 .7Z"/>',
  mouse: '<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
  all: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  play: '<path d="M6 4.5a1 1 0 0 1 1.55-.85l12.1 7.5a1 1 0 0 1 0 1.7L7.55 20.4A1 1 0 0 1 6 19.5Z"/>',
  pause: '<path stroke-width="2.5" d="M9 5v14m6-14v14"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42m-11.3 11.3-1.42 1.42"/>',
  wifi: '<path d="M2 8a15 15 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-11 4a6.1 6.1 0 0 1 8 0M12 19h.01"/>',
  system: '<rect x="5" y="5" width="14" height="14" rx="3"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v3m6-3v3m-6 14v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
};
const glyph = k => `<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg></i>`;
for (const el of $$('[data-icon]')) el.outerHTML = glyph(el.dataset.icon);

/* ---- the apps, the filters and the motion switch ---- */
const nodes = APPS.map((a, i) => { const el = $(`.node[data-app="${a.id}"]`); el.dataset.i = i; el.setAttribute('aria-label', `${a.name}, ${a.role}`); return el; });
let category = '', active = -1, hot = -1, swarm = null;
let calm = store.get('vmc-motion') === 'calm'; // motion is on unless the switch turned it off

function motion() {
  body.classList.toggle('calm', calm);
  const b = $('#motion');
  b.setAttribute('aria-pressed', String(!calm)); b.setAttribute('aria-label', calm ? 'Enable motion' : 'Pause motion');
  b.innerHTML = glyph(calm ? 'play' : 'pause');
  if (swarm) { swarm.calm = calm; swarm.jump = true; swarm.wake(); }
}
$('#motion').onclick = () => { calm = !calm; store.set('vmc-motion', calm ? 'calm' : 'full'); motion(); };

$('.filters').innerHTML = FILTERS.map(([id, label, icon]) => `<button type="button" data-group="${id}">${glyph(icon)}${label}</button>`).join('');
for (const b of $$('.filters button')) b.onclick = () => { const id = b.dataset.group; if (id !== category) location.hash = id; };
function route() {
  const id = location.hash.slice(1);
  category = FILTERS.some(f => f[0] === id) ? id : '';
  for (const b of $$('.filters button')) b.setAttribute('aria-pressed', String(b.dataset.group === category));
  $('#map').classList.toggle('filtered', !!category);
  active = -1; point(-1); layout();
}

/* ---- pictures of the models, for browsers without the swarm ---- */
let sketch = null;
const turns = APPS.map(() => 0);
function releaseSketch() {
  if (!sketch) return;
  cancelAnimationFrame(sketch.frame); sketch.el.classList.remove('sketch'); sketch.layer.remove(); sketch = null;
}
function drawSketch(i) {
  if (i < 0) return releaseSketch();
  if (sketch?.i === i) return;
  releaseSketch();
  const el = nodes[i], shapes = SHAPES[APPS[i].id];
  if (!shapes) return;
  const layer = document.createElement('canvas'), g = layer.getContext('2d');
  if (!g) return;
  const size = (layer.width = layer.height = Math.min(800, Math.round(el.clientWidth * 2)));
  layer.className = 'sketch-layer'; el.append(layer);
  const now = performance.now(), scene = (sketch = { el, i, layer, frame: 0 });
  el.classList.add('sketch');
  const count = size > 450 ? 7800 : 3200, { Q, N, C } = sample(shapes[turns[i]++ % shapes.length], count, 1.2, 100);
  const c = Math.cos(0.36), s = Math.sin(0.36), r = 0.414 * size;
  const points = Array.from({ length: count }, (_, k) => {
    const j = k * 4, light = 0.72 + 0.48 * Math.max(0, N[j] * -0.4 + N[j + 1] * 0.66 + N[j + 2] * 0.63);
    const color = 'rgb(' + [0, 1, 2].map(n => Math.round(C[j + n] * light)).join(',') + ')';
    return { x: (c * Q[j] + s * Q[j + 2]) * r, y: -Q[j + 1] * r, z: c * Q[j + 2] - s * Q[j], w: Math.max(1.05, r * 0.091 * C[j + 3] / 255), color, k };
  }).sort((a, b) => a.z - b.z);
  (function draw(time) {
    if (sketch !== scene) return;
    const t = calm ? 1 : Math.max(0, Math.min(1, (time - now) / 600)), far = r * (1 - t) ** 2;
    g.clearRect(0, 0, size, size); g.save(); g.translate(size / 2, size / 2);
    g.globalAlpha = Math.min(1, t * 3); g.rotate(1.6 * (1 - t));
    for (const p of points) {
      g.fillStyle = p.color; g.beginPath();
      g.arc(p.x + Math.sin(p.k * 4) * far, p.y + Math.cos(p.k * 2.7) * far, p.w, 0, Math.PI * 2); g.fill();
    }
    g.restore();
    if (t < 1) scene.frame = requestAnimationFrame(draw);
  })(now);
}

/* ---- pointing at an app ---- */
function point(i, e) {
  if (hot !== i) { nodes[hot]?.classList.remove('hot'); nodes[i]?.classList.add('hot'); hot = i; }
  if (!swarm) return drawSketch(i);
  swarm.focus = i;
  const p = swarm.pointer;
  p.on = !!e && i >= 0 && e.pointerType !== 'touch'; p.mouse = p.on;
  if (p.on) { p.x = e.clientX + scrollX; p.y = e.clientY + scrollY; }
  swarm.wake();
}
let touched = false; // was the last press a finger? Not every browser says so on the click itself
addEventListener('pointerdown', e => { touched = e.pointerType === 'touch'; }, true);
addEventListener('keydown', () => { touched = false; }, true);
nodes.forEach((el, i) => {
  for (const type of ['pointerenter', 'pointermove']) el.addEventListener(type, e => { if (e.pointerType !== 'touch') point(i, e); });
  el.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') point(-1); });
  el.addEventListener('focus', () => { if (el.matches(':focus-visible')) point(i); });
  el.addEventListener('blur', () => point(-1));
  el.addEventListener('click', e => {
    if (!touched || active === i) return; // the link opens
    e.preventDefault(); active = i; point(i);
    swarm?.peek(i, 2.6);
  });
});

/* ---- the map ---- */
// Where each app sits. An app that has no place yet makes the map fall back to rows.
// On a wide window: a point on the outer orbit (degrees, radius), or a spot of its own.
const WIDE = {
  orbit: { at: [0.5, 0.463], r: 111 }, vortexmc: { on: 'mid', t: 172, r: 78 }, cueform: { at: [0.711, 0.371], r: 77 }, boxcar: { at: [0.634, 0.699], r: 66 },
  lastgig: { t: 194, r: 50 }, yardshift: { t: 224, r: 50 }, grabbit: { t: 244, r: 61 }, ledger: { t: 283, r: 59 }, backseat: { t: 321, r: 54 },
  underpass: { t: 9, r: 62 }, sleeve: { t: 45, r: 54 }, sweep: { t: 107, r: 54 }, vidsize: { t: 147, r: 55 },
};
// On a tall one: left, top and radius.
const TALL = {
  orbit: [0.5, 0.443, 64], vortexmc: [0.17, 0.265, 46], ledger: [0.45, 0.085, 37], cueform: [0.83, 0.33, 43], grabbit: [0.755, 0.136, 36],
  vidsize: [0.144, 0.51, 33], lastgig: [0.155, 0.738, 34], boxcar: [0.37, 0.659, 41], sleeve: [0.618, 0.826, 36], underpass: [0.835, 0.602, 39],
  sweep: [0.324, 0.886, 33], backseat: [0.862, 0.847, 31], yardshift: [0.5, 0.21, 32],
};
// How far under each planet its name starts, in radiuses.
const DROP = { orbit: 0.75, vortexmc: 0.87, ledger: 0.91, cueform: 0.94, grabbit: 0.88, vidsize: 0.92, lastgig: 0.99, boxcar: 0.96, sleeve: 0.94, underpass: 1, sweep: 0.95, backseat: 1, yardshift: 0.96 };
const rad = deg => deg * Math.PI / 180;

function mapLayout() {
  const w = chart.offsetWidth, h = chart.offsetHeight, x0 = chart.offsetLeft, y0 = chart.offsetTop;
  const compact = w / h < 1.17, scale = Math.min(w / 1260, h / 560);
  const spots = APPS.map(() => ({ x: w / 2, y: h * 0.47, r: 0.01 }));
  const cx = w / 2, cy = h * 0.463, lean = compact ? -0.26 : -0.238;
  let svg = '';
  function orbit(rx, ry, opacity, dash = '', tilt = lean) {
    svg += `<ellipse cx="${cx}" cy="${cy}" rx="${w * rx}" ry="${h * ry}" fill="none" stroke="#bcc8ef" stroke-opacity="${opacity}" stroke-width=".92" stroke-dasharray="${dash}" transform="matrix(1,${h / w * tilt},0,1,0,${-cx * h / w * tilt})"/>`;
    return t => [cx + w * rx * Math.cos(rad(t)), cy + h * (ry * Math.sin(rad(t)) + tilt * rx * Math.cos(rad(t)))];
  }
  function beacon(path, t, size = 2, color = '#cedeef') {
    const [x, y] = path(t);
    svg += `<g transform="translate(${x} ${y})"><circle r="${size * 3.4}" fill="${color}" opacity=".1"/><circle class="beacon" r="${size}" fill="${color}" style="animation-delay:-${t % 5}s"/></g>`;
  }
  const set = (i, [x, y], r) => { spots[i] = { x, y, r }; };
  const shown = APPS.map((a, i) => i).filter(i => !category || APPS[i].group === category);
  const placed = APPS.every(a => (compact ? TALL : WIDE)[a.id]);

  if (!category && placed && !compact) {
    const out = orbit(0.416, 0.35, 0.28), mid = orbit(0.252, 0.235, 0.32), inner = orbit(0.159, 0.153, 0.21, '2 5');
    orbit(0.481, 0.405, 0.17, '1 6'); orbit(0.62, 0.543, 0.11); orbit(0.624, 0.547, 0.07);
    APPS.forEach((a, i) => { const p = WIDE[a.id]; set(i, p.at ? [p.at[0] * w, p.at[1] * h] : (p.on === 'mid' ? mid : out)(p.t), p.r * scale); });
    [211, 259, 300, 353, 32, 79, 132, 174].forEach((t, i) => beacon(out, t, i % 2 ? 1.35 : 2.1));
    [204, 251, 278, 313, 20, 115, 157].forEach((t, i) => beacon(mid, t, i % 2 ? 1.42 : 2.1));
    [124, 226, 344].forEach(t => beacon(inner, t, 1.9, '#ffdea2'));
  } else if (!category && placed) {
    const unit = Math.min(w / 390, h / 570);
    const out = orbit(0.387, 0.385, 0.24, '', -0.1), mid = orbit(0.314, 0.233, 0.22, '', 0.21);
    orbit(0.487, 0.446, 0.23, '1 5'); orbit(0.58, 0.55, 0.13); orbit(0.225, 0.151, 0.22, '2 6');
    APPS.forEach((a, i) => { const [x, y, r] = TALL[a.id]; set(i, [x * w, y * h], r * unit); });
    [205, 255, 313, 20, 87, 130].forEach(t => beacon(out, t, 1.5));
    [312, 83, 166].forEach(t => beacon(mid, t, 1.8));
  } else { // one kind of app, or an app with no place of its own: rows
    const count = shown.length;
    const path = orbit(compact ? 0.297 : 0.32, compact ? 0.285 : 0.26, 0.27);
    orbit(0.46, 0.395, 0.21, '1 5'); orbit(0.565, 0.51, 0.1); orbit(0.17, 0.142, 0.27, '2 5');
    [30, 110, 183, 250, 302].forEach(t => beacon(path, t, 2.1));
    const cols = compact ? (count > 8 ? 3 : 2) : count <= 4 ? count : Math.ceil(count / 2 > 6 ? count / 3 : count / 2), rows = Math.ceil(count / cols);
    shown.forEach((i, k) => {
      let x, y, r;
      if (count === 2) {
        [x, y] = compact ? [[0.5, 0.224], [0.5, 0.659]][k] : [[0.295, 0.52], [0.705, 0.397]][k];
        r = compact ? Math.min(h * 0.151, w * 0.218) : scale * 149;
      } else if (compact) {
        const row = Math.floor(k / cols);
        x = cols === 2 ? (k % 2 ? 0.74 : 0.26) : (k % cols + 0.5) / cols;
        y = rows === 2 ? row * 0.435 + 0.224 : (row + 0.42) / rows;
        r = Math.min(h * 0.3 / rows, w * 0.32 / cols);
      } else if (count === 4) {
        [x, y] = [[0.138, 0.405], [0.372, 0.58], [0.62, 0.31], [0.857, 0.46]][k];
        r = scale * 110;
      } else {
        x = (k % cols + 0.5) / cols;
        y = (Math.floor(k / cols) + 0.4) / rows + (k % 2 ? 0.05 : -0.02);
        r = Math.min(h * 0.24 / rows, w * 0.32 / cols);
      }
      set(i, [x * w, y * h], r);
    });
  }
  lines.innerHTML = svg;
  nodes.forEach((el, i) => {
    const { x, y, r } = spots[i];
    el.hidden = r < 1;
    el.style.setProperty('--x', x + 'px'); el.style.setProperty('--y', y + 'px'); el.style.setProperty('--d', 2 * r + 'px');
    el.style.setProperty('--drop', r * (DROP[APPS[i].id] ?? 1) + 'px');
  });
  // the pieces are shared out in rows of four apps
  const counts = Array.from({ length: Math.ceil(APPS.length / 4) }, (_, i) => Math.min(4, APPS.length - i * 4));
  return { key: 'map', type: 'home', counts, planets: spots.map(({ x, y, r }) => ({ x: x + x0, y: y + y0, r })) };
}
function layout() {
  releaseSketch();
  swarm?.resize();
  const form = mapLayout();
  if (swarm) { swarm.show(form); swarm.wake(); }
  paintSky();
}

/* ---- search ---- */
const search = $('#search'), field = $('#search input');
function results() {
  const q = field.value.trim().toLowerCase();
  const found = APPS.filter(a => [a.name, a.about, a.line, a.role, groupName(a.group)].join(' ').toLowerCase().includes(q));
  $('#results').innerHTML = found.map(a => `<a class="result" href="/${a.id}/"><img src="/swarm/img/${a.id}-planet.webp" alt="" width="480" height="480"><b>${a.name}</b><span>${a.role}</span></a>`).join('') || '<p>No apps found. Try “music” or “files”.</p>';
  $('#results').scrollTop = 0;
}
function showSearch() { point(-1); field.value = ''; results(); search.showModal(); field.focus(); }
$('#searchBtn').onclick = showSearch;
field.oninput = results;
field.onkeydown = e => {
  if (e.key !== 'Enter' && e.key !== 'ArrowDown') return;
  e.preventDefault();
  e.key === 'Enter' ? $('.result')?.click() : $('.result')?.focus();
};
search.onclick = e => { if (e.target === search) search.close(); };
addEventListener('keydown', e => {
  if (search.open) {
    if (e.target.matches('.result') && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      (e.key === 'ArrowUp' ? e.target.previousElementSibling || field : e.target.nextElementSibling)?.focus();
    }
    return;
  }
  if (e.key === '/' || (e.key === 'k' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); showSearch(); return; }
  if (e.key === 'Escape' && category) location.hash = '';
});

/* ---- the sky: dust, stars and a band of cloud, painted once for each window size ---- */
function seeded(start) { return () => (start = (Math.imul(1664525, start) + 1013904223) >>> 0) / 4294967296; }
let painted = '';
function paintSky() {
  const w = innerWidth, h = innerHeight, key = w + 'x' + h;
  if (key === painted) return;
  painted = key;
  const dust = $('#dust'), ctx = dust.getContext('2d'), rng = seeded(24502), dpr = Math.min(devicePixelRatio || 1, 2);
  dust.width = w * dpr; dust.height = h * dpr; ctx.scale(dpr, dpr);
  const tile = document.createElement('canvas'), size = (tile.width = tile.height = 220), tc = tile.getContext('2d'), grainy = tc.createImageData(size, size);
  for (let i = 0; i < grainy.data.length; i += 4) { grainy.data[i] = grainy.data[i + 1] = grainy.data[i + 2] = rng() < 0.5 ? 0 : 255; grainy.data[i + 3] = rng() * 9; }
  tc.putImageData(grainy, 0, 0); ctx.fillStyle = ctx.createPattern(tile, 'repeat'); ctx.fillRect(0, 0, w, h);
  // Several octaves of dust trail along a diagonal. The noisier filament is the middle of the band.
  const grain = Array.from({ length: 65536 }, rng), mix = (a, b, q) => a + (b - a) * q;
  function noise(x, y) {
    const i = Math.floor(x), j = Math.floor(y), p = x - i, q = y - j, a = p * p * (3 - 2 * p), b = q * q * (3 - 2 * q), at = (i + j * 256) & 65535;
    return mix(mix(grain[at], grain[(at + 1) & 65535], a), mix(grain[(at + 256) & 65535], grain[(at + 257) & 65535], a), b);
  }
  const cloudy = document.createElement('canvas'), nx = (cloudy.width = Math.ceil(Math.min(w, 1200) / 2)), ny = (cloudy.height = Math.ceil(Math.min(h, 950) / 2));
  const nc = cloudy.getContext('2d'), image = nc.createImageData(nx, ny);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const u = x / nx, v = y / ny, a = u * 4, b = v * 3, bend = noise(a * 0.86, b + 0.5) * 0.8;
    const cloud = noise(a + bend, b) * 0.46 + noise(a * 2, b * 2) * 0.27 + noise(a * 5, b * 5) * 0.14 + noise(a * 12, b * 12) * 0.08 + noise(a * 24, b * 24) * 0.05;
    const d = v - 0.83 + u * 0.72 + 0.16 * (noise(a * 1.1, b * 1.3) - 0.5);
    const wide = Math.max(0, cloud - 0.32) * Math.exp(-d * d * 13), thin = Math.max(0, cloud - 0.4) * Math.exp(-d * d * 52), i = (x + y * nx) * 4;
    image.data[i] = 84 + u * 44; image.data[i + 1] = 127 - u * 34; image.data[i + 2] = 226; image.data[i + 3] = (wide * 130 + thin * 108) * (0.8 + rng() * 0.33);
  }
  nc.putImageData(image, 0, 0); ctx.drawImage(cloudy, 0, 0, w, h);
  for (let i = 0; i < w * h / 505; i++) {
    const x = rng() * w;
    let y = rng() * h;
    const v = rng() ** 5, r = 0.23 + v * 0.78, bright = rng();
    if (i % 3 === 0) y = (0.84 - x / w * 0.72 + (rng() + rng() - 1) * 0.25) * h;
    ctx.globalAlpha = 0.19 + 0.58 * bright; ctx.fillStyle = i % 6 === 0 ? '#ffe3bd' : i % 4 ? '#bfceff' : '#fff';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    if (v > 0.81 && bright > 0.69) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 6); glow.addColorStop(0, '#a8c3ff80'); glow.addColorStop(1, '#a8beff00');
      ctx.fillStyle = glow; ctx.fillRect(x - 6, y - 6, 12, 12);
    }
  }
  const twinkle = $('#twinkle');
  twinkle.innerHTML = '';
  for (let i = 0; i < Math.min(31, w * h / 50000); i++) {
    const star = document.createElement('b');
    star.style.cssText = `left:${rng() * 99}%;top:${7 + rng() * 88}%;--w:${4 + rng() * 8}px;--s:${1.6 + rng() * 3.5}s;--d:-${rng() * 5}s`;
    twinkle.append(star);
  }
}

/* ---- start ---- */
function pictures() { swarm?.destroy(); swarm = null; body.classList.remove('gl'); } // no swarm: the planets stay pictures
const canvas = $('#planets');
if (window.WebGL2RenderingContext && !query.has('stills')) {
  try {
    swarm = new Swarm(canvas, { stacked: innerWidth < 740, calm, map: true, onSlow: query.has('3d') ? null : pictures });
    new MutationObserver(() => body.classList.toggle('gl', !!swarm && canvas.classList.contains('on'))).observe(canvas, { attributes: true, attributeFilter: ['class'] });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); pictures(); });
  } catch (e) { console.warn('Showing the map with pictures:', e.message); pictures(); }
}
motion(); route();
let frame = 0;
addEventListener('hashchange', route);
addEventListener('resize', () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(layout); });
document.fonts?.ready.then(layout);
document.addEventListener('visibilitychange', () => swarm?.pause(document.hidden));
addEventListener('blur', () => point(-1));
// back from an app's page, the browser may show this one as it was left
addEventListener('pageshow', e => { if (!e.persisted) return; active = -1; point(-1); if (search.open) search.close(); calm = store.get('vmc-motion') === 'calm'; motion(); });
if (query.has('3d') || query.has('debug')) window.site = { get swarm() { return swarm; } }; // for tests
