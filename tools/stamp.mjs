// Keeps the pages in step with each other. Run it after any change under swarm/css or swarm/js:
//
//   node tools/stamp.mjs           updates the pages
//   node tools/stamp.mjs --check   exits with an error if that was forgotten
//
// 1. The parts that every page repeats (the home page's planets, the links at the end) are written from the list in
//    swarm/js/apps.js, between <!-- list:… --> and <!-- /list -->. Don't edit those parts by hand.
// 2. Every CSS and JS address gets one version, so a browser can never mix files from two releases. GitHub Pages lets
//    browsers keep each file for 10 minutes. The version is a hash of all the CSS and JS together: it goes on <link>
//    and <script> addresses, on every import between modules, and on <html data-build>.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { APPS } from '../swarm/js/apps.js';

const root = fileURLToPath(new URL('..', import.meta.url)), check = process.argv.includes('--check');
const list = (dir, ext) => readdirSync(root + dir).filter(f => f.endsWith(ext)).sort().map(f => dir + f);
const assets = [...list('swarm/css/', '.css'), ...list('swarm/js/', '.js')];
const pages = ['index.html', 'flatpak.html', 'code-signing/index.html', ...APPS.map(a => a.id + '/index.html')];
for (const a of APPS) for (const f of [`${a.id}/index.html`, `swarm/img/${a.id}-planet.webp`]) if (!existsSync(root + f)) { console.error(`${a.name} needs the file ${f}`); process.exit(1); }

const planet = a => `<img src="/swarm/img/${a.id}-planet.webp" alt="" width="480" height="480" loading="lazy">`;
const lists = {
  // The first page: every app at once, then one app at a time.
  home: () => `
  <section class="step" data-step="home" id="apps">
    <h1 class="sr">Pablo's apps</h1>
    <div class="names">
${APPS.map((a, i) => `      <a class="fd" style="--i:${i}" href="#${a.id}" data-app="${a.id}">${planet(a)}<span class="name">${a.name}</span><small>${a.line}</small></a>`).join('\n')}
    </div>
  </section>
${APPS.map(a => `  <section class="step" data-step="planet" data-app="${a.id}" id="${a.id}">
    <a class="frame" href="/${a.id}/" aria-hidden="true" tabindex="-1">${planet(a)}</a>
    <div class="copy"><div><h2 class="name">${a.name}</h2><p class="line2 fd">${a.line}</p></div><a class="btn fd" href="/${a.id}/" aria-label="Open ${a.name}">Open</a></div>
  </section>`).join('\n')}
  `,
  // The end of every page: the next app, and a link to each of the others.
  end: page => {
    const i = APPS.findIndex(a => page === a.id + '/index.html'), next = i >= 0 && APPS[(i + 1) % APPS.length];
    return `${next ? `
      <p class="to">Next</p>
      <a class="next name" href="/${next.id}/" data-app="${next.id}">${next.name}</a>` : ''}
      <nav aria-label="All apps">${APPS.map(a => `<a href="/${a.id}/"${a === APPS[i] ? ' aria-current="page"' : ''}>${a.name}</a>`).join('')}${page === 'flatpak.html' || page === 'code-signing/index.html' ? '' : '<button type="button" data-motion aria-pressed="true">Motion on</button>'}</nav>${page === 'flatpak.html' || page === 'code-signing/index.html' ? '' : '\n      <p class="small"><a href="/code-signing/">Code signing policy</a></p>'}
      `;
  },
};
const fill = (text, page) => text.replace(/(<!-- list:(\w+) -->)[^]*?(<!-- \/list -->)/g, (_, a, name, b) => a + lists[name](page) + b);

const bare = text => text.replace(/\?v=[0-9a-z]+(?=['"])/g, '');
const hash = createHash('sha256');
for (const f of assets) hash.update(f).update(bare(readFileSync(root + f, 'utf8')));
const v = hash.digest('hex').slice(0, 10);

let stale = 0;
for (const f of [...assets, ...pages]) {
  const now = readFileSync(root + f, 'utf8');
  const next = f.endsWith('.html')
    ? fill(now, f).replace(/(["']\/swarm\/(?:css|js)\/[\w-]+\.(?:css|js))(?:\?v=\w+)?(?=["'])/g, `$1?v=${v}`).replace(/data-build="\w*"/, `data-build="${v}"`)
    : now.replace(/((?:from |import\(|new URL\()'\.\/[\w.-]+\.js)(?:\?v=\w+)?(?=')/g, `$1?v=${v}`);
  if (next === now) continue;
  stale++; if (check) console.error('out of date:', f); else writeFileSync(root + f, next);
}
if (check && stale) { console.error('Run: node tools/stamp.mjs'); process.exit(1); }
console.log(check ? `All files carry version ${v}` : `Version ${v}, ${stale} files updated`);
