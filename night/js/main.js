// Every page works as plain HTML over a still picture. Where the browser can, this swaps the picture for the 3D room and
// islands. ?stills keeps the pictures; ?3d keeps the 3D on a slow computer.
import { wireDownloads } from './downloads.js?v=2906d389aa';
import { APPS, ORBIT } from './content.js?v=2906d389aa';

const root = document.body, app = root.dataset.app || '', q = new URLSearchParams(location.search);
const ids = APPS.map((a) => a.id);
function where() {
  const hash = decodeURIComponent(location.hash.slice(1)), own = location.pathname.split('/')[1];
  if (ids.includes(own)) return { app: own, open: true, anchor: hash };
  return { app: ids.includes(hash) ? hash : null, open: false, far: hash === 'islands' };
}
// Old addresses on the first page: the map's links, and anchors from when VortexMC was the home page.
function old() {
  const hash = location.hash.slice(1);
  if (root.dataset.app || location.pathname !== '/') return false;
  if (hash === 'orbit') location.replace('/orbit/');
  else if (['install', 'features', 'faq', 'flatpak', 'download'].includes(hash)) location.replace('/vortexmc/#' + hash);
  else return false;
  return true;
}
function copy(b) {
  const code = b.parentElement.querySelector('code');
  navigator.clipboard.writeText(code.textContent).then(() => { b.textContent = 'Copied'; }, () => { getSelection().selectAllChildren(code); b.textContent = 'Selected'; });
  setTimeout(() => { b.textContent = 'Copy'; }, 2000);
}

function stills() {
  root.classList.add('stills'); root.classList.remove('loading');
  if (app) wireDownloads(document.querySelector('.pg'), [...APPS, ORBIT].find((a) => a.id === app).repo);
  const route = () => { if (old() || app) return; const w = where(); if (w.app) location.replace(`/${w.app}/`); else root.classList.toggle('islands', w.far); };
  addEventListener('hashchange', route); route();
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-copy]'); if (b) copy(b); });
}

// three.js needs WebGL 2.
const can = () => { try { const gl = document.createElement('canvas').getContext('webgl2'); gl?.getExtension('WEBGL_lose_context')?.loseContext(); return !!gl; } catch { return false; } };
const gaveUp = () => { try { return sessionStorage.getItem('night-stills') === '1'; } catch { return false; } };

async function live() {
  const fail = (why) => { console.warn('3D is off:', why); try { sessionStorage.setItem('night-stills', '1'); } catch { return; } location.reload(); };
  try {
    const [{ start }] = await Promise.all([import('./float.js?v=2906d389aa'), document.fonts.load('900 40px Figtree').catch(() => {})]);
    const scene = start(root, where(), () => { root.classList.remove('loading'); root.classList.add('live'); }, () => { if (!q.has('3d')) fail('too slow'); });
    addEventListener('popstate', () => { if (!old()) scene.to(where()); });
    document.querySelector('canvas.sc').addEventListener('webglcontextlost', () => { if (document.visibilityState === 'visible') fail('lost'); });
  } catch (e) {
    console.warn('3D is off:', e); root.querySelector('canvas.sc')?.remove(); root.classList.remove('live'); stills();
  }
}

if (!old()) {
  if (app !== ORBIT.id && !q.has('stills') && (q.has('3d') || !gaveUp()) && can()) live(); else stills();
}
