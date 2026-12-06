// Gilt downloads: point <a data-asset> links at the newest matching GitHub release asset. Load with defer, project pages only.
// Without JS (or when the API is blocked) links keep their href, which should be the repo's /releases/latest.
(() => {
  const TTL = 10 * 60e3;
  // Android UAs also say Linux, so it goes first. iOS, macOS and the rest give '' (no build, so no claim).
  const osOf = ua => /Android/.test(ua) ? 'android' : /iPhone|iPad|iPod|Mac OS X|Macintosh/.test(ua) ? '' : /Windows/.test(ua) ? 'win' : /Linux|X11/.test(ua) ? 'linux' : '';
  const visitorOS = osOf(navigator.userAgent), OSNAME = { win: 'Windows', linux: 'Linux', android: 'Android' };

  // Hero button [data-hero] ships neutral ("Download", href #download). If the visitor's system has a download link, it becomes that link.
  function hero() {
    const src = visitorOS && document.querySelector('a[data-asset][data-os="' + visitorOS + '"]:not([data-hero])');
    document.querySelectorAll('a[data-hero]').forEach(h => {
      if (!src) return;
      const size = src.querySelector('[data-size]');
      h.href = src.href;
      h.textContent = 'Download for ' + OSNAME[visitorOS];
      if (size && size.textContent) { const m = document.createElement('span'); m.setAttribute('data-size', ''); m.textContent = size.textContent; h.append(' ', m); }
    });
  }

  // Newest non-draft release that has an asset matching the regex string, or null.
  function pick(rels, pattern) {
    const re = new RegExp(pattern);
    for (const r of rels) {
      if (r.draft) continue;
      const a = (r.assets || []).find(a => re.test(a.name));
      if (a) return { url: a.browser_download_url, name: a.name, size: a.size, version: String(r.tag_name || '').replace(/^v/, '') };
    }
    return null;
  }
  const newest = rels => { const r = rels.find(r => !r.draft); return r ? String(r.tag_name || '').replace(/^v/, '') : ''; };
  const mb = n => n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + ' KB' : (n < 1e7 ? (n / 1e6).toFixed(1) : Math.round(n / 1e6)) + ' MB';

  function apply(repo, rels) {
    document.querySelectorAll('a[data-asset]').forEach(a => {
      if ((a.closest('[data-repo]') || {}).dataset?.repo !== repo) return;
      const hit = pick(rels, a.dataset.asset);
      if (!hit) return;
      a.href = hit.url;
      a.querySelectorAll('[data-size]').forEach(e => e.textContent = mb(hit.size));
      a.querySelectorAll('[data-version]').forEach(e => e.textContent = hit.version);
      if (visitorOS && a.dataset.os === visitorOS) a.classList.add('is-you');
    });
    document.querySelectorAll('[data-version]:not(a *)').forEach(e => {
      if ((e.closest('[data-repo]') || {}).dataset?.repo === repo) e.textContent = newest(rels) || e.textContent;
    });
    hero();
  }

  function run() {
    hero();
    new Set([...document.querySelectorAll('a[data-asset]')].map(a => (a.closest('[data-repo]') || {}).dataset?.repo).filter(Boolean)).forEach(repo => {
      const key = 'gilt-dl:' + repo;
      let cached = null;
      try { cached = JSON.parse(localStorage.getItem(key)); } catch (e) {}
      if (cached) apply(repo, cached.rels);
      if (cached && Date.now() - cached.t < TTL) return;
      fetch('https://api.github.com/repos/' + repo + '/releases?per_page=10', { headers: { Accept: 'application/vnd.github+json' } })
        .then(r => { if (!r.ok) throw 0; return r.json(); })
        .then(rels => {
          apply(repo, rels);
          try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), rels: rels.map(r => ({ tag_name: r.tag_name, draft: r.draft, assets: (r.assets || []).map(a => ({ name: a.name, size: a.size, browser_download_url: a.browser_download_url })) })) })); } catch (e) {}
        }).catch(() => {}); // blocked, offline, rate-limited or repo missing: the /releases/latest href stays
    });
  }
  window.Gilt = Object.assign(window.Gilt || {}, { pickAsset: pick, osOf });
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', run) : run();
})();
