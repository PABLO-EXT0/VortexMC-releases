// Runs every page: scrolling through the steps, moving between pages, and telling the swarm what to show.
//
// Each page is ordinary HTML that works without any of this. When the swarm can run, <html> has the class "swarm": the
// steps become empty stretches of page, their words stay in place on screen, and the pieces draw the pictures.
import { APPS } from './apps.js?v=8b607699a5';
import { clamp } from './gl.js?v=8b607699a5';
import { Swarm } from './swarm.js?v=8b607699a5';
import { wireDownloads } from './downloads.js?v=8b607699a5';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement, body = document.body, top = $('#top');
const query = new URLSearchParams(location.search);
const tall = matchMedia('(max-aspect-ratio:1/1)'); // words under the picture. The stylesheet has the same rule
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

let main = $('#content'), app = body.dataset.app || '', steps = [], sheet = null, at = -1, aim = null, swarm = null;
const indexOf = id => APPS.findIndex(a => a.id === id);
const view = () => $('#probe').offsetHeight; // the part of the window a phone's address bar leaves free

/* ---- motion: on, unless the visitor's system or the switch says otherwise ---- */
const less = matchMedia('(prefers-reduced-motion:reduce)');
let calm = false;
function readCalm() {
  const kept = store.get('vmc-motion');
  calm = kept ? kept === 'calm' : less.matches;
  root.classList.toggle('calm', calm);
  for (const b of $$('[data-motion]')) { b.textContent = calm ? 'Motion off' : 'Motion on'; b.setAttribute('aria-pressed', String(!calm)); }
  if (swarm) { swarm.calm = calm; swarm.jump = calm; swarm.wake(); }
}
less.addEventListener('change', readCalm);

/* ---- where things go on screen ---- */
// The home page gives every app a place. More apps means more rows, a little smaller.
function homeForm() {
  const W = root.clientWidth, H = view(), n = APPS.length, planets = [], counts = [];
  if (tall.matches) {
    const c = W < 600 ? 2 : 3, R = Math.ceil(n / c), start = Math.max(84, H * 0.105), row = Math.min(W * (c === 2 ? 0.43 : 0.36), (H - start - 26) / (R + (c === 2 ? 0.2 : 0)));
    const r = Math.min(W / c * 0.33, row * 0.41);
    for (let k = 0; k < n; k++) {
      const i = Math.floor(k / c), j = k % c, across = Math.min(c, n - i * c);
      if (!j) counts.push(across);
      planets.push({ x: W / 2 + (j - (across - 1) / 2) * W / c * 0.94, y: start + r * 1.05 + row * i + (c === 2 && j ? row * 0.3 : 0), r });
    }
  } else {
    const R = n < 6 ? 1 : n < 13 ? 2 : 3, most = Math.ceil(n / R), start = Math.min(76, H * 0.085), row = (H - start - Math.min(56, H * 0.05)) / R, gap = Math.min(row * 0.84, (W - 60) / most);
    const r = Math.min(gap * 0.42, row * 0.33);
    for (let k = 0, i = 0; i < R; i++) {
      const across = Math.ceil((n - k) / (R - i));
      counts.push(across);
      for (let j = 0; j < across; j++, k++) planets.push({ x: W / 2 + (j - (across - 1) / 2) * gap, y: start + row * (i + 0.44) + (j % 2 ? -1 : 1) * row * 0.018, r });
    }
  }
  return { key: 'home' + counts, type: 'home', counts, planets };
}
// The picture this window uses: a <source> made for tall windows, or the <img>.
function pictureOf(step) {
  const img = $('.frame img', step), source = tall.matches && $('.frame source', step), from = source || img;
  return { src: source ? source.getAttribute('srcset') : img.getAttribute('src'), ratio: from.getAttribute('width') / from.getAttribute('height') };
}
function formOf(step) {
  const kind = step.dataset.step, W = root.clientWidth, H = view();
  if (kind === 'home') return homeForm();
  const id = step.dataset.app || app, i = indexOf(id);
  if (kind === 'planet') return { key: 'planet ' + id, type: 'planet', app: i, x: W / 2, y: H * (tall.matches ? 0.43 : 0.44), r: Math.min(H * 0.41, W * 0.455) };
  const b = $('.frame', step).getBoundingClientRect();
  if (kind === 'why') return { key: 'why ' + id, type: 'planet', app: i, x: b.left + b.width / 2, y: b.top + b.height / 2, r: Math.min(b.width * 0.5, b.height * 0.47) };
  const p = pictureOf(step), w = Math.min(b.width, b.height * p.ratio), h = w / p.ratio;
  return { key: 'picture ' + p.src, type: 'picture', app: i, src: p.src, x: b.left + (b.width - w) / 2, y: b.top + (b.height - h) / 2, w, h };
}
function placeNames() {
  const names = $$('.names a', main); if (!names.length) return;
  const f = homeForm();
  names.forEach((a, i) => { const p = f.planets[i], w = tall.matches ? root.clientWidth / 2.1 : p.r * 2.3; a.style.cssText = `left:${p.x - w / 2}px;top:${p.y + p.r * (tall.matches ? 0.95 : 1.04)}px;width:${w}px;--room:${w * 0.8}px`; });
}

/* ---- the steps ---- */
const sheetTop = () => (sheet ? sheet.offsetTop : Infinity);
function here() { // the step the page is scrolled to. The sheet after the last step still belongs to that one
  if (aim !== null) return Math.min(aim, steps.length - 1);
  return clamp(Math.round(scrollY / view()), 0, steps.length - 1);
}
let wait = 0;
function enter(i, delay = 0) {
  const step = steps[i]; if (!step) return;
  at = i;
  steps.forEach((s, k) => { if (k !== i) { if (s.classList.contains('in')) s.classList.add('out'); s.classList.remove('in'); } });
  clearTimeout(wait);
  const words = () => { step.classList.remove('out'); void step.offsetWidth; step.classList.add('in'); };
  delay && !calm ? (wait = setTimeout(words, delay)) : words();
  top.classList.toggle('first', i === 0);
  body.style.cursor = '';
  if (!swarm) return;
  const f = formOf(step);
  swarm.show(f);
  swarm.focus = -1;
  const near = [steps[i + 1], steps[i - 1], steps[i + 2]].filter(Boolean).map(formOf);
  swarm.prepare({ pictures: near.filter(n => n.src).map(n => n.src), planets: near.filter(n => n.type === 'planet').map(n => n.app) });
}
function scrolled() {
  const y = scrollY, covered = sheet ? sheetTop() - y : Infinity;
  top.classList.toggle('over', covered < 60);
  swarm?.pause(covered <= 0);
  const i = here();
  if (i !== at && root.classList.contains('swarm')) enter(i);
}
let lastY = 0, settle = 0, left = 0;
addEventListener('scroll', () => {
  if (swarm) swarm.stir += Math.abs(scrollY - lastY) / innerHeight * 1.6;
  lastY = scrollY;
  scrolled();
  clearTimeout(settle); settle = setTimeout(rest, 160);
}, { passive: true });
// The scroll came to an end. Between two steps (a scrollbar can do that) it goes on to the nearest one.
const placeOf = i => (i >= steps.length ? sheetTop() : i * view());
function rest() {
  // Still on the way? A busy computer can start late.
  if (aim !== null && Math.abs(scrollY - placeOf(aim)) > 2 && performance.now() - left < 2500) { settle = setTimeout(rest, 160); return; }
  aim = null;
  keep(); scrolled();
  if (!root.classList.contains('swarm') || pressed || coarse.matches) return;
  const y = scrollY, end = sheetTop();
  if (y < end - 2 && Math.abs(y / view() - Math.round(y / view())) > 0.01) go(Math.round(y / view()));
}
const coarse = matchMedia('(pointer:coarse)');
function go(i) { // to a step; one past the last is the sheet
  i = clamp(i, 0, steps.length - (sheet ? 0 : 1));
  aim = i; left = performance.now();
  scrollTo({ top: placeOf(i), behavior: calm ? 'instant' : 'smooth' });
  scrolled();
  clearTimeout(settle); settle = setTimeout(rest, 700); // also when there was nowhere to scroll
}
const staged = () => root.classList.contains('swarm') && steps.length;

// One push of the wheel is one step. A trackpad keeps sending little pushes after the fingers stop: those are let go.
let sum = 0, locked = 0, lastWheel = 0, lastSize = 0;
addEventListener('wheel', e => {
  if (!staged() || e.ctrlKey || e.defaultPrevented) return;
  const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1) : 0;
  const inSheet = scrollY >= sheetTop() - 1;
  if (inSheet && (d >= 0 || scrollY > sheetTop() + 1) && aim === null) return; // the sheet scrolls like any page
  e.preventDefault();
  const t = e.timeStamp, size = Math.abs(d), gap = t - lastWheel, fresh = gap > 140 || size > lastSize * 1.5 + 6;
  lastWheel = t; lastSize = size;
  if (t < locked || (t < locked + 700 && !fresh)) return;
  if (gap > 300) sum = 0;
  sum += d;
  if (Math.abs(sum) < 24) return;
  const from = aim ?? (inSheet ? steps.length : here());
  go(from + Math.sign(sum)); sum = 0; locked = t + 420;
}, { passive: false });

addEventListener('keydown', e => {
  if (!staged() || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'Escape') { if (app) travel(new URL('/', location.href)); else go(0); return; }
  const d = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key];
  if (!d || e.target.closest('input,textarea,select') || (e.key === ' ' && e.target.closest('a,button,summary'))) return;
  const inSheet = scrollY >= sheetTop() - 1;
  if (inSheet && (d > 0 || scrollY > sheetTop() + 1)) return;
  e.preventDefault();
  go((aim ?? (inSheet ? steps.length : here())) + d);
});
// Tab reaches the words of every step, so bring that step on screen.
document.addEventListener('focusin', e => {
  if (!staged()) return;
  const step = e.target.closest?.('.step'), i = steps.indexOf(step);
  if (i >= 0 && i !== here()) go(i);
  if (swarm) { swarm.focus = e.target.closest?.('.names a') && e.target.matches(':focus-visible') ? $$('.names a', main).indexOf(e.target) : -1; swarm.wake(); }
});
document.addEventListener('focusout', () => { if (swarm) swarm.focus = -1; });

/* ---- the pointer ---- */
let pressed = false;
// the planet beside an app's name on the first page is a link too, and plays like the others
const overUI = e => !!e.target.closest?.('a:not(.names a,[data-step=planet] .frame),button,summary,.sheet,code');
function point(e, on = true) {
  if (!swarm) return;
  const p = swarm.pointer;
  if (!p.on) swarm.last = [(e.clientX * 2 - swarm.W) / swarm.H, 1 - (e.clientY / swarm.H) * 2]; // arriving is not a push
  Object.assign(p, { x: e.clientX, y: e.clientY, on });
  swarm.wake();
}
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { if (swarm) swarm.pointer.mouse = true; point(e, !overUI(e)); } }, { passive: true });
addEventListener('pointerdown', e => {
  pressed = true;
  if (swarm && !overUI(e)) { Object.assign(swarm.pointer, { down: true, mouse: e.pointerType === 'mouse' }); point(e); }
});
const lift = e => { pressed = false; if (swarm) { swarm.pointer.down = false; if (e.pointerType !== 'mouse') swarm.pointer.on = false; swarm.wake(); } };
addEventListener('pointerup', lift);
addEventListener('pointercancel', e => { if (e.pointerType === 'mouse') lift(e); });
document.addEventListener('pointerleave', () => { if (swarm) swarm.pointer.on = false; });
// A finger that scrolls still brushes through the pieces.
addEventListener('touchmove', e => { if (swarm && !overUI(e)) point(e.touches[0]); }, { passive: true });
for (const type of ['touchend', 'touchcancel']) addEventListener(type, () => { pressed = false; if (swarm) { swarm.pointer.on = swarm.pointer.down = false; swarm.wake(); } }, { passive: true });

/* ---- fingers: a phone has no hover ---- */
// Resting a finger on a planet makes it play; a quick tap still opens the app, and a finger that moves is scrolling.
// Beside an app's own words, where a tap opens nothing, a tap plays it for a few seconds.
let finger = null, swallow = 0;
function letGo() {
  if (!finger) return;
  clearTimeout(finger.timer);
  if (finger.held) swallow = performance.now() + 500; // the click that ends a long rest is not a tap
  finger = null;
  if (swarm) { swarm.held = -1; swarm.wake(); }
}
addEventListener('pointerdown', e => {
  letGo(); swallow = 0;
  if (e.pointerType === 'mouse' || !swarm || !staged() || overUI(e) || scrollY > sheetTop() - 60) return;
  const i = swarm.pick(e.clientX, e.clientY);
  if (i < 0) return;
  if (app && steps[at]?.dataset.step === 'why') return swarm.peek(i, 4);
  finger = { x: e.clientX, y: e.clientY, held: false };
  finger.timer = setTimeout(() => { finger.held = true; swarm.held = i; swarm.wake(); }, 320);
});
addEventListener('pointermove', e => { if (finger && e.pointerType !== 'mouse' && Math.hypot(e.clientX - finger.x, e.clientY - finger.y) > 10) letGo(); }, { passive: true });
for (const type of ['pointerup', 'pointercancel', 'blur']) addEventListener(type, letGo);
addEventListener('contextmenu', e => { if (finger) e.preventDefault(); }); // no menu under a resting finger
addEventListener('click', e => { if (performance.now() < swallow) { e.preventDefault(); e.stopImmediatePropagation(); swallow = 0; } }, true);

function touched(i) { // the planet under the pointer
  $$('.names a', main).forEach((a, k) => a.classList.toggle('hot', k === i));
  body.style.cursor = i >= 0 && steps[at]?.dataset.step !== 'why' ? 'pointer' : '';
}
document.addEventListener('click', e => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const copy = e.target.closest?.('.cmd button'); if (copy) return copyText(copy);
  if (e.target.closest?.('[data-motion]')) { store.set('vmc-motion', calm ? 'full' : 'calm'); readCalm(); return; }
  const a = e.target.closest?.('a[href]');
  if (a) {
    if (a.target || a.hasAttribute('download') || a.origin !== location.origin || !known(a.pathname)) return;
    e.preventDefault(); travel(new URL(a.href)); return;
  }
  // A planet itself: on the home page it brings that app closer, and up close it opens the app's page.
  if (!swarm || !staged() || app || overUI(e) || scrollY > sheetTop() - 60) return;
  const i = swarm.pick(e.clientX, e.clientY);
  if (i >= 0) at === 0 ? travel(new URL('/#' + APPS[i].id, location.href)) : travel(new URL(`/${APPS[i].id}/`, location.href));
});
function copyText(b) {
  const code = b.parentElement.querySelector('code'), say = t => { b.textContent = t; setTimeout(() => (b.textContent = 'Copy'), 2000); };
  const select = () => { getSelection().selectAllChildren(code); say('Selected'); };
  navigator.clipboard ? navigator.clipboard.writeText(code.textContent).then(() => say('Copied'), select) : select();
}

/* ---- moving between pages ---- */
// Every page has its own file and address. Its words are fetched and swapped in while the pieces fly.
// If anything goes wrong the browser simply loads the page.
const idOf = path => path.replace(/index\.html$/, '').replace(/^\/|\/$/g, '');
const known = path => { const id = idOf(path); return id === '' || indexOf(id) >= 0; };
const pages = new Map();
function load(id) {
  if (!pages.has(id)) {
    const p = fetch((id ? `/${id}/` : '/') + '?v=' + root.dataset.build).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).then(text => {
      const d = new DOMParser().parseFromString(text, 'text/html');
      if (d.documentElement.dataset.build !== root.dataset.build || !$('#content', d)) throw new Error('another build');
      return d;
    });
    p.catch(() => pages.delete(id));
    pages.set(id, p);
  }
  return pages.get(id);
}
document.addEventListener('pointerover', e => { const a = e.target.closest?.('a[href]'); if (a && a.origin === location.origin && known(a.pathname)) load(idOf(a.pathname)).catch(() => { }); }, { passive: true });

const keep = () => history.replaceState({ y: Math.round(scrollY) }, ''); // for the back button and a refresh
const target = hash => { try { return hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null; } catch { return null; } };
let turn = 0;
async function travel(url, { push = true, y = null } = {}) {
  const id = idOf(url.pathname), mine = ++turn;
  if (id !== app) {
    let d;
    root.classList.add('loading');
    try { d = await Promise.race([load(id), new Promise((_, no) => setTimeout(no, 6000, new Error('slow')))]); }
    catch { if (mine === turn) push ? location.assign(url) : location.reload(); return; }
    if (mine !== turn) return;
    root.classList.remove('loading');
    if (push) { keep(); history.pushState({}, '', url); }
    swap(d, id);
    arrive(url.hash, y, 'instant');
    const h = $('h1,h2', (staged() && steps[at]) || main) || main; h.tabIndex = -1; h.focus({ preventScroll: true });
    return;
  }
  if (push && url.href !== location.href) { keep(); history.pushState({}, '', url.pathname + url.search + url.hash); }
  arrive(url.hash, y, y === null ? 'smooth' : 'instant', true);
}
function arrive(hash, y, behavior, moveFocus) {
  const el = target(hash), i = steps.indexOf(el);
  if (y === null && staged() && (i >= 0 || !el)) { // a step: jump next to it if it is far, so the pieces fly straight there
    const to = Math.max(i, 0);
    if (behavior === 'instant') { aim = null; scrollTo({ top: to * view(), behavior }); at = -1; scrolled(); }
    else if (Math.abs(to - here()) > 1 || scrollY > sheetTop() - 60) { aim = to; left = performance.now(); scrollTo({ top: to * view(), behavior: 'instant' }); scrolled(); }
    else go(to);
  } else {
    aim = null;
    const place = y ?? (el ? Math.max(0, el.getBoundingClientRect().top + scrollY - 84) : 0);
    left = performance.now();
    if (behavior === 'smooth' && !calm) aim = staged() && place >= sheetTop() ? steps.length : null;
    scrollTo({ top: place, behavior: calm ? 'instant' : behavior });
    if (behavior === 'instant') at = -1;
    scrolled();
  }
  if (moveFocus && el) { const h = $('h1,h2,h3', el) || el; if (!h.hasAttribute('tabindex')) h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
const HEAD = ['meta[name=description]', 'link[rel=canonical]', 'meta[name=theme-color]', 'link[rel=icon]'];
function swap(d, id) {
  // The old words slide away on their own while the new page is already there.
  const old = main, offset = sheet ? sheetTop() - scrollY : innerHeight, ghost = document.createElement('div');
  main = document.importNode($('#content', d), true);
  old.replaceWith(main);
  if (staged() && !calm) {
    for (const el of $$('[id]', old)) el.removeAttribute('id');
    ghost.className = 'ghost'; ghost.inert = true; ghost.style.setProperty('--from', offset + 'px');
    ghost.append(...$$('.step.in', old), ...(offset < innerHeight ? $$('.sheet', old) : []));
    body.append(ghost); void ghost.offsetWidth;
    ghost.classList.add('go'); $$('.step', ghost).forEach(s => { s.classList.add('out'); s.classList.remove('in'); });
    setTimeout(() => ghost.remove(), 700);
  }
  document.title = d.title;
  for (const s of HEAD) { const now = $(s), then = $(s, d); if (now && then) now.replaceWith(document.importNode(then, true)); }
  app = id;
  if (id) body.dataset.app = id; else delete body.dataset.app;
  $('#get').href = $('#get', d).getAttribute('href');
  wire();
}
addEventListener('popstate', e => travel(new URL(location.href), { push: false, y: e.state?.y ?? null }));

/* ---- each page, once its words are in place ---- */
function wire() {
  steps = $$('.step', main); sheet = $('.sheet', main); at = -1; aim = null;
  if (root.classList.contains('swarm')) for (const h of $$('.step h1,.step h2', main)) riseWords(h);
  for (const el of $$('[data-repo]', main)) wireDownloads(el);
  placeNames(); readCalm();
}
function riseWords(h) { // each word gets a little window to rise through
  if (h.dataset.split) return; h.dataset.split = 1; let i = 0;
  const words = h.textContent.trim().split(/\s+/);
  h.replaceChildren(...words.flatMap(w => { const o = document.createElement('span'), s = document.createElement('span'); o.className = 'rise'; s.textContent = w; o.style.setProperty('--i', i++); o.append(s); return [o, ' ']; }));
}
function plain() { // no swarm on this computer: the page is an ordinary one, with pictures
  root.classList.remove('swarm');
  swarm?.destroy(); swarm = null; at = -1;
  steps.forEach(s => s.classList.remove('in', 'out'));
  body.style.cursor = '';
}
let canvas = $('#swarm');
function start() {
  if (!root.classList.contains('swarm')) return plain();
  try { swarm = new Swarm(canvas, { stacked: tall.matches, calm, onTouch: touched, onSlow: query.has('3d') ? null : plain }); }
  catch (e) { console.warn('Showing the site without the swarm:', e.message); return plain(); }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (swarm?.canvas === canvas && !swarm.gone) restart(); }, { once: true });
}
let restarts = 0;
function restart() { // another number of pieces, or the graphics card let go of the canvas
  const next = canvas.cloneNode(); next.classList.remove('on');
  swarm?.destroy(); swarm = null;
  canvas.replaceWith(next); canvas = next;
  if (++restarts > 12) return plain();
  start(); at = -1; scrolled();
}
let resized = 0, width = root.clientWidth;
addEventListener('resize', () => {
  if (swarm && swarm.stacked !== tall.matches) { restart(); placeNames(); return; }
  clearTimeout(resized); resized = setTimeout(() => {
    const step = at;
    swarm?.resize(); placeNames();
    if (!staged()) return;
    if (root.clientWidth !== width && step >= 0 && scrollY < sheetTop() - 60) scrollTo({ top: step * view(), behavior: 'instant' }); // turned or resized: stay on the same step
    width = root.clientWidth;
    if (swarm && steps[at]) swarm.show(formOf(steps[at]));
  }, 60);
});

history.scrollRestoration = 'manual';
wire(); start();
const back = history.state?.y;
if (staged()) {
  arrive(location.hash, back ?? null, 'instant');
  if (at >= 0) { const i = at; steps[i].classList.remove('in'); enter(i, 1100); } // the pieces gather first
} else if (back) scrollTo(0, back);
document.fonts?.ready.then(placeNames);
setTimeout(() => { for (const id of new Set(['', app])) load(id).catch(() => { }); }, 3000); // so going back is instant
if (query.has('3d') || query.has('debug')) window.site = { get swarm() { return swarm; }, get at() { return at; }, go }; // for tests
