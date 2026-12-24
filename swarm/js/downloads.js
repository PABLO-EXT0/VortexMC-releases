// Points <a data-asset="regex"> links at the newest matching file in the GitHub releases of the nearest [data-repo].
// Without an answer from GitHub every link keeps its address in the HTML, which is the releases page.
const TTL = 10 * 60e3, OSNAME = { win: 'Windows', linux: 'Linux', android: 'Android' };
// Android also says Linux, so it goes first. Systems without a build give '', so nothing is claimed.
const ua = navigator.userAgent;
const OS = /Android/.test(ua) ? 'android' : /iPhone|iPad|iPod|Mac OS X|Macintosh/.test(ua) ? '' : /Windows/.test(ua) ? 'win' : /Linux|X11/.test(ua) ? 'linux' : '';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };

function pick(rels, pattern) {
  const re = new RegExp(pattern);
  for (const r of rels) {
    const a = r.draft ? null : (r.assets || []).find(a => re.test(a.name));
    if (a) return { url: a.browser_download_url, size: a.size, version: (/\d+(?:\.\d+)+/.exec(r.tag_name) || [''])[0] };
  }
  return null;
}
const mb = n => n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + ' KB' : (n < 1e7 ? (n / 1e6).toFixed(1) : Math.round(n / 1e6)) + ' MB';

function apply(el, rels) {
  for (const a of el.querySelectorAll('a[data-asset]')) {
    const hit = pick(rels, a.dataset.asset); if (!hit) continue;
    a.href = hit.url;
    const note = a.querySelector('small'); if (note) note.textContent = [hit.version, mb(hit.size)].filter(Boolean).join(', ');
  }
  hero(el);
}
// The first button on a page becomes the download for this visitor's system, if there is one.
function hero(el) {
  const own = OS && el.querySelector(`a[data-asset][data-os="${OS}"]`); if (!own) return;
  own.classList.add('is-you');
  for (const h of el.querySelectorAll('a[data-hero]')) { h.href = own.href; h.textContent = 'Download for ' + OSNAME[OS]; }
}

export function wireDownloads(el) {
  const repo = el.dataset.repo; if (!repo) return;
  // data-tag names a release once for the whole page: links made from data-file point into it until GitHub answers.
  const tag = el.dataset.tag;
  if (tag) for (const a of el.querySelectorAll('a[data-file]')) a.href = `https://github.com/${repo}/releases/download/${tag}/${a.dataset.file.replace('{v}', tag.replace(/^\D+/, ''))}`;
  hero(el);
  const key = 'gilt-dl:' + repo, kept = store.get(key);
  if (Array.isArray(kept?.rels)) { apply(el, kept.rels); if (Date.now() - kept.t < TTL) return; }
  fetch(`https://api.github.com/repos/${repo}/releases?per_page=10`, { headers: { Accept: 'application/vnd.github+json' } })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(rels => {
      apply(el, rels);
      store.set(key, { t: Date.now(), rels: rels.map(r => ({ tag_name: r.tag_name, draft: r.draft, assets: (r.assets || []).map(a => ({ name: a.name, size: a.size, browser_download_url: a.browser_download_url })) })) });
    }).catch(() => { }); // blocked, offline or rate-limited
}
