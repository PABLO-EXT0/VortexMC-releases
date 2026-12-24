// The shell every page shares: routing, scroll and controls. The text works on its own; the 3D joins when it is ready.
//
// Every app has its own HTML file at its own address. A link to another world fetches that file and swaps
// the text while the camera is inside the clouds. If anything goes wrong the link simply loads the page.
import { ORDER, urlOf, appOf } from './map.js?v=09811e828a';
import { createHub } from './hub.js?v=09811e828a';
import { wireDownloads } from './downloads.js?v=09811e828a';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement, body = document.body, content = $('#content');
const query = new URLSearchParams(location.search);
let stage = null, page = body.dataset.page || null, heading = page; // the page on screen, and the one we are flying to
let stops = [], here = null, booted = false;
let controls = { plugins: [true, true, true], alarms: true, connections: 8, doors: [true, true, true], left: 61, cargo: [true, true, true, true], wifi: true, wind: 0, poke: { id: '', n: 0 }, phone: false, cards: 0, edited: true, unlocked: false }, EQ = {};
// Stacked: picture on top, text below. Same rule as the stylesheet.
const tall = matchMedia('(max-aspect-ratio:8/10),(max-width:1000px) and (min-height:521px) and (max-aspect-ratio:12/10)');
const stacked = () => tall.matches;

/* Motion: on for everyone, unless the visitor turned it off here. "calm" and "full" are the values the old site stored. */
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const motion = $('#motion');
const readCalm = () => store.get('vmc-motion') === 'calm';
let calm = false;
function setCalm(on) {
  calm = on; root.classList.toggle('calm', on);
  if (motion) { motion.textContent = on ? 'Motion off' : 'Motion on'; motion.setAttribute('aria-pressed', String(!on)); }
  measure(); stage?.setCalm(on); tick(true);
}
motion?.addEventListener('click', () => { store.set('vmc-motion', calm ? 'full' : 'calm'); setCalm(!calm); });

const hub = createHub({ wake: () => stage?.poke(), isCalm: () => calm, has3D: () => !!stage, zoomOut: done => stage.zoomOut(done), hitTest: (x, y) => stage && !stage.flying ? stage.space.hit(x, y) : null, land: app => visit(app), stacked });

/* Stops: which stretch of the page belongs to which camera frame */
function measure() {
  if (!page) { stops = []; return; }
  const vh = innerHeight;
  stops = $$('[data-key]', content).map(el => {
    const top = el.getBoundingClientRect().top + scrollY;
    return { el, key: el.dataset.key, from: top, to: Math.max(top, top + el.offsetHeight - vh * (stacked() ? .8 : 1)) };
  });
}
// The place on the shot list as a decimal: 2.5 is halfway from stop 2 to stop 3.
function locate() {
  const y = scrollY; let i = 0;
  while (i < stops.length - 1 && y >= stops[i + 1].from) i++;
  const a = stops[i], b = stops[i + 1];
  if (!b || y <= a.to) return i;
  const t = Math.min(1, (y - a.to) / (b.from - a.to)); return i + t * t * (3 - 2 * t);
}
function tick(force) {
  if (!page || !stops.length) return;
  const at = locate(), el = stops[Math.round(at)].el;
  if (force || el !== here) { here = el; if (!stage) still(el); }
  if (!stacked()) for (const c of $$('.copy', content)) { // text fades as it leaves, so it never runs into the header
    const top = c.getBoundingClientRect().top;
    if (top > -innerHeight && top < innerHeight) c.style.opacity = Math.max(0, Math.min(1, 1 + top / (innerHeight * .3)));
  } else if (force) for (const c of $$('.copy', content)) c.style.opacity = '';
  const top = $('.sheet', content)?.getBoundingClientRect().top ?? innerHeight, dock = $('#dock');
  $('#top').classList.toggle('over', top <= 40);
  $('#playhead').style.transform = `translateX(${(ORDER.indexOf(page) + Math.min(1, scrollY / Math.max(1, root.scrollHeight - innerHeight))) / ORDER.length * (dock.clientWidth - 12)}px)`;
  stage?.aim({ keys: stops.map(s => s.key), at: calm ? Math.round(at) : at, section: el.dataset.section }, top <= 0);
}
function still(el) { // a picture of the scene, for when there is no 3D
  const img = $('#still'), at = '/universe/stills/' + el.dataset.section;
  img.hidden = false; $('#still-tall').srcset = at + '-tall.jpg'; img.src = at + '-wide.jpg';
}

/* Pages: fetched once, kept as parsed documents */
const loading = new Map(), docs = new Map();
function load(app) {
  if (!loading.has(app)) {
    const p = fetch(urlOf(app) + '?v=' + (root.dataset.build || '')).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).then(text => {
      const d = new DOMParser().parseFromString(text, 'text/html');
      // A page from another build may not fit the scripts that are running: load it the ordinary way instead.
      if (d.documentElement.dataset.build !== root.dataset.build || !$('#content > *', d)) throw new Error('another build');
      docs.set(app, d);
    });
    p.catch(() => loading.delete(app)); loading.set(app, p);
  }
  return loading.get(app);
}
const HEAD = ['meta[name=description]', 'link[rel=canonical]', 'meta[name=theme-color]', 'link[rel=icon]'];
function swap(app) {
  const d = docs.get(app);
  content.replaceChildren(document.importNode($('#content > *', d), true));
  document.title = d.title;
  for (const s of HEAD) { const now = $(s), then = $(s, d); if (now && then) now.replaceWith(document.importNode(then, true)); }
  const get = $('#get'), from = $('#get', d); get.hidden = from.hidden; get.href = from.getAttribute('href'); get.setAttribute('aria-label', from.getAttribute('aria-label'));
  page = app;
}

/* Routing */
let wanted = { hash: location.hash, y: history.state?.y ?? null }, trip = 0, dog = 0;
// During a flight this happens inside the clouds.
function arrive(app) {
  if (app !== page) swap(app);
  body.classList.toggle('on-hub', !app); body.classList.toggle('on-page', !!app);
  $$('#dock a').forEach(a => a.dataset.app === app ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#top').classList.remove('over');
  wire();
  if (!app) { stops = []; here = null; $('#still').hidden = true; hub.reset(); scrollTo({ top: 0, behavior: 'instant' }); return; }
  body.dataset.light = app;
  measure();
  scrollTo({ top: wanted.y ?? placeOf(target(wanted.hash)), behavior: 'instant' });
  here = null; tick(true);
}
const target = hash => { try { return hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null; } catch { return null; } };
const placeOf = el => !el ? 0 : Math.max(0, el.getBoundingClientRect().top + scrollY - (el.closest('.sheet') ? 90 : 0));
function focus(el) { if (!el) return; if (!el.hasAttribute('tabindex')) el.tabIndex = -1; el.focus({ preventScroll: true }); }
function landed() {
  root.classList.remove('flight'); clearTimeout(dog);
  if (booted) { const el = target(wanted.hash); focus(el && el !== content ? $('h1,h2,h3', el) || el : $('h1', content)); }
}
// Remember how far down this page was, for the back button and for a refresh.
const keep = () => { if (page === heading) history.replaceState({ ...history.state, y: Math.round(scrollY) }, ''); };
function jump(hash, y) { // to a place on the page we are already on
  wanted = { hash, y };
  if (page !== heading) return; // still in the air: arrive() picks it up
  const el = target(hash);
  scrollTo({ top: y ?? placeOf(el), behavior: calm || y !== null ? 'instant' : 'smooth' });
  if (el && y === null) focus(el === content ? el : $('h1,h2,h3', el) || el);
}
async function travel(url, { push, y = null }) {
  const app = appOf(url.pathname), turn = ++trip, step = () => { if (push) { keep(); history.pushState(null, '', url); } };
  if (app === heading) { root.classList.remove('loading'); if (url.href !== location.href) step(); if (app) jump(url.hash, y); else hub.home(); return; }
  if (!docs.has(app) && app !== page) {
    root.classList.add('loading');
    try { await Promise.race([load(app), new Promise((_, no) => setTimeout(no, 6000, new Error('slow')))]); }
    catch { if (turn === trip) { if (push) location.assign(url); else location.reload(); } return; }
    if (turn !== trip) return;
    root.classList.remove('loading');
  }
  step();
  heading = app; wanted = { hash: url.hash, y };
  if (stage) {
    if (!calm) root.classList.add('flight');
    clearTimeout(dog); dog = setTimeout(overdue, 12000);
    stage.go(app);
  } else { arrive(app); landed(); }
}
// A flight that takes this long is on a struggling device: cut straight to the page.
function overdue() { if (document.hidden) dog = setTimeout(overdue, 3000); else if (stage?.flying) { root.classList.remove('flight'); stage.go(heading, true); } }
const visit = app => travel(new URL(urlOf(app), location.href), { push: true });

const routeOf = a => { if (!a || a.target || a.hasAttribute('download') || a.origin !== location.origin) return; const app = appOf(a.pathname); return app === undefined ? undefined : { app, url: new URL(a.href) }; };
document.addEventListener('click', e => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const r = routeOf(e.target.closest?.('a[href]')); if (!r) return;
  e.preventDefault(); travel(r.url, { push: true });
});
document.addEventListener('pointerover', e => { const r = routeOf(e.target.closest?.('a[href]')); if (r && r.app !== page) load(r.app).catch(() => { }); });
addEventListener('popstate', e => {
  const app = appOf(location.pathname); if (app === undefined) return;
  if (app === heading && !e.state) return; // someone typed a new #place: the browser goes there by itself
  travel(new URL(location.href), { push: false, y: e.state?.y ?? null });
});
addEventListener('keydown', e => { if (page && heading && e.key === 'Escape') visit(null); });
let saving = 0;
addEventListener('scroll', () => { tick(); clearTimeout(saving); saving = setTimeout(keep, 400); }, { passive: true });
addEventListener('pagehide', keep);

/* Controls: each one is a real setting of the app it belongs to */
const PROFILES = {
  Large: 'Closest to the original. For masters and clips you will edit again.', Medium: 'Much smaller, and the default. Good for most videos.',
  Small: 'As small as most clips can go. For messages, uploads and phones.', 'Exact size': 'Starts each video at a size you can change to the MB.'
};
const TINT = ['#7cc55a', '#ecdcb4', '#c06be0', '#7f93b8', '#f2703a', '#ffc93a'];
const PICK = {
  loader: { list: ['Vanilla', 'Fabric', 'Quilt', 'Forge', 'NeoForge', 'Horizon'], on: -1, set(i) { controls.loader = i; } },
  minutes: { list: ['5', '10', '15', '20', '25', '30'], on: 4, set(i, v) { controls.minutes = +v; } },
  eq: { list: ['Flat', 'Bass Boost', 'Vocal', 'Treble', 'Rock', 'Electronic'], on: 0, set(i, v) { controls.eq = EQ[v]; } },
  cards: { list: ['Original', 'Sunset', 'Forest', 'Sea', 'Candy', 'Stone'], on: 0, set(i) { controls.cards = i; } },
  profile: { list: Object.keys(PROFILES), on: 1, set(i, v) { controls.profile = i; const p = $('#profile-text'); if (p) p.textContent = PROFILES[v]; } }
};
for (const p of Object.values(PICK)) p.set(p.on, p.list[p.on]);
const wired = new WeakSet();
function wire() { // everything on the page that can be pressed; runs once for each page that comes in
  const el = content.firstElementChild; if (!el || wired.has(el)) return; wired.add(el);
  hub.mount(page ? null : $('#hub'));
  for (const box of $$('[data-control]', el)) {
    const name = box.dataset.control, p = PICK[name]; if (!p) continue;
    const paint = () => $$('button', box).forEach((b, i) => b.setAttribute('aria-pressed', String(i === p.on)));
    p.list.forEach((label, i) => {
      const b = document.createElement('button'); b.type = 'button';
      if (name === 'loader') { const s = document.createElement('i'); s.style.setProperty('--c', TINT[i]); b.append(s); }
      b.append(label);
      b.addEventListener('click', () => { p.on = name === 'loader' && p.on === i ? -1 : i; p.set(p.on, label); paint(); stage?.poke(); }); // a second click on a loader shows them all again
      box.append(b);
    });
    paint(); p.set(p.on, p.list[p.on]);
  }
  for (const s of $$('[role=switch]', el)) {
    // Which setting this switch is: one of a list (plugin, door, cargo), or a single one (the Wi-Fi link, the alarms).
    const d = s.dataset, list = ['plugin', 'door', 'cargo'].find(n => n in d);
    const key = list ? +d[list] : 'link' in d ? 'wifi' : ['phone', 'edited', 'unlocked'].find(n => n in d) || 'alarms';
    // Looked up at each use: the film sets hand in their own controls object once the 3D has loaded.
    const bag = () => list ? controls[list === 'cargo' ? list : list + 's'] : controls;
    s.setAttribute('aria-checked', String(bag()[key]));
    s.addEventListener('click', () => {
      const on = s.getAttribute('aria-checked') !== 'true'; s.setAttribute('aria-checked', String(on));
      bag()[key] = on; stage?.poke();
    });
  }
  // Orbit: wind the toy up, or ask one planet for its trick.
  for (const b of $$('[data-wind]', el)) b.addEventListener('click', () => { controls.wind++; stage?.poke(); });
  for (const b of $$('[data-poke]', el)) b.addEventListener('click', () => { controls.poke = { id: b.dataset.poke, n: controls.poke.n + 1 }; stage?.poke(); });
  const left = $('#left', el), leftOut = $('#left-out', el);
  if (left && leftOut) { leftOut.value = left.value = controls.left; left.addEventListener('input', () => { controls.left = +left.value; leftOut.value = left.value; stage?.poke(); }); }
  const conns = $('#conns', el), out = $('#conns-out', el);
  if (conns && out) { out.value = conns.value = controls.connections; conns.addEventListener('input', () => { controls.connections = +conns.value; out.value = conns.value; stage?.poke(); }); }
  for (const b of $$('.cmd button', el)) b.addEventListener('click', async () => {
    const code = $('code', b.parentElement);
    try { await navigator.clipboard.writeText(code.textContent); b.textContent = 'Copied'; } catch { getSelection().selectAllChildren(code); b.textContent = 'Selected'; }
    setTimeout(() => { b.textContent = 'Copy'; }, 1800);
  });
  wireDownloads(el);
}

/* Start */
let width = innerWidth;
addEventListener('resize', () => { if (innerWidth !== width || !stacked()) { width = innerWidth; measure(); } stage?.resize(); tick(true); if (!stage && !page) hub.flat(); });
// Answers open and close, and lettering arrives late: both move what is below them.
content.addEventListener('toggle', () => { measure(); tick(true); }, true);
history.scrollRestoration = 'manual';
root.classList.add('ready');
calm = readCalm(); setCalm(calm); arrive(page); hub.flat();
document.fonts?.ready.then(() => { measure(); tick(true); });

function no3D() {
  stage = null; root.classList.remove('live', 'flight', 'moving'); clearTimeout(dog);
  if (heading !== page) arrive(heading);
  here = null; tick(true); if (!page) { hub.reset(); hub.flat(); }
}
const FLAT = 'vmc-flat', force = query.has('3d'); // ?stills shows the pictures, ?3d insists on 3D however slow it is
function tooSlow() { try { sessionStorage.setItem(FLAT, '1'); } catch { /* private mode */ } no3D(); }
try {
  let flat = query.has('stills'); try { flat ||= !force && !!sessionStorage.getItem(FLAT); } catch { /* private mode */ }
  if (flat) throw new Error('pictures preferred');
  // Ask for WebGL first: without it there is no reason to download the 3D library.
  const test = document.createElement('canvas').getContext('webgl2');
  if (!test) throw new Error('no WebGL');
  test.getExtension('WEBGL_lose_context')?.loseContext();
  const [{ createStage }, sets] = await Promise.all([import('./stage.js?v=09811e828a'), import('./sets.js?v=09811e828a')]);
  await document.fonts?.load('20px "League Gothic"').catch(() => { }); // the plugin blocks carry lettering
  Object.assign(sets.controls, controls); controls = sets.controls; EQ = sets.EQ; controls.eq = EQ[PICK.eq.list[PICK.eq.on]];
  stage = createStage($('#view'), hub, { calm, force, stacked, arrive, landed, near: () => root.classList.remove('flight'), page: () => heading, moving: on => root.classList.toggle('moving', on), lost: no3D, slow: tooSlow });
  wanted = { hash: '', y: scrollY }; // the visitor may have scrolled while the 3D was loading
  stage.go(heading, true); root.classList.add('live');
  // Get the pages ready one by one while nothing else is happening, nearest guess first.
  const idle = window.requestIdleCallback || (f => setTimeout(f, 300)), queue = [...ORDER];
  const prep = () => {
    if (!stage) return; if (stage.flying) { setTimeout(prep, 500); return; }
    const app = queue.shift(); if (!app) { load(null).catch(() => { }); stage.ready().then(() => stage?.poke()); return; }
    if (app !== page) load(app).catch(() => { });
    stage.warm(app); stage.poke(); setTimeout(() => idle(prep), 250);
  };
  setTimeout(prep, 900);
  window.stage = stage; // for rendering stills and for tests
} catch (err) { console.info('Showing pictures instead of 3D:', err.message); no3D(); }
booted = true;
