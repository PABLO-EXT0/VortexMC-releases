// Points <a data-asset="regex"> links at the newest matching file in the GitHub releases of one repository, and fills
// in versions, sizes and older releases. Without an answer from GitHub every link keeps the address it has in the HTML.
const TTL = 2 * 60e3, OSNAME = { win: 'Windows', linux: 'Linux', android: 'Android' };
const ua = navigator.userAgent; // Android also says Linux, so it goes first. Systems without a build give ''.
const OS = /Android/.test(ua) ? 'android' : /iPhone|iPad|iPod|Mac OS X|Macintosh/.test(ua) ? '' : /Windows/.test(ua) ? 'win' : /Linux|X11/.test(ua) ? 'linux' : '';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };
const version = (r, a) => (/\d+(?:\.\d+)+/.exec(r.tag_name) || /\d+(?:\.\d+)+/.exec(a.name) || [''])[0];
const newer = (a, b) => a.localeCompare(b, 'en', { numeric: true });
const mb = (n) => (n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + ' KB' : (n < 1e7 ? (n / 1e6).toFixed(1) : Math.round(n / 1e6)) + ' MB');
const day = (s) => (s ? new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : '');

// Every release that has a matching file, newest version first.
function find(rels, pattern) {
  const re = new RegExp(pattern), out = [];
  for (const r of rels) {
    if (r.draft || r.prerelease) continue;
    const a = r.assets.find((x) => re.test(x.name));
    if (a) out.push({ url: a.browser_download_url, size: a.size, version: version(r, a), date: day(r.published_at) });
  }
  return out.sort((a, b) => newer(b.version, a.version));
}

function apply(el, rels) {
  for (const a of el.querySelectorAll('a[data-asset]')) {
    const hit = find(rels, a.dataset.asset)[0]; if (!hit) continue;
    a.href = hit.url;
    const note = a.querySelector('small'); if (note) note.textContent = `, ${hit.version}, ${mb(hit.size)}`;
  }
  for (const p of el.querySelectorAll('[data-ver]')) { const hit = find(rels, p.dataset.ver)[0]; if (hit) p.textContent = `Version ${hit.version}${hit.date ? ', ' + hit.date : ''}`; }
  for (const box of el.querySelectorAll('[data-older]')) {
    const old = find(rels, box.dataset.older).slice(1, 9); if (!old.length) continue;
    box.replaceChildren(...old.map((o) => { const a = document.createElement('a'), b = document.createElement('b'), s = document.createElement('span'); a.href = o.url; a.rel = 'noopener'; b.textContent = o.version; s.textContent = o.date; a.append(b, s); return a; }));
  }
  hero(el);
}
// The first button of a page becomes the download for this visitor's system, if there is one.
function hero(el) {
  const own = OS && el.querySelector(`a[data-asset][data-os="${OS}"]`); if (!own) return;
  for (const h of el.querySelectorAll('a[data-hero]')) if (/\.\w+$/.test(own.href) && own.href.includes('/releases/download/')) { h.href = own.href; h.textContent = 'Download for ' + OSNAME[OS]; }
}

export function wireDownloads(el, repo) {
  el.dataset.repo = repo; // one box shows one app after another: a late answer must not fill the next one
  const key = 'night-dl:' + repo, kept = store.get(key);
  if (Array.isArray(kept?.rels)) { apply(el, kept.rels); if (Date.now() - kept.t < TTL) return; }
  fetch(`https://api.github.com/repos/PABLO-EXT0/${repo}/releases?per_page=30`, { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((all) => {
      const rels = all.map((r) => ({ tag_name: r.tag_name, draft: r.draft, prerelease: r.prerelease, published_at: r.published_at, assets: (r.assets || []).map((a) => ({ name: a.name, size: a.size, browser_download_url: a.browser_download_url })) }));
      if (el.dataset.repo === repo) apply(el, rels);
      store.set(key, { t: Date.now(), rels });
    }).catch(() => {}); // blocked, offline or rate-limited
}
