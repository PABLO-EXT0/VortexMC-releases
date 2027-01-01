// Writes the first page and every app's page from night/js/content.js, and gives the CSS and JS one version so a browser
// can never mix files from two releases.
//
//   node tools/build.mjs           writes the pages
//   node tools/build.mjs --check   exits with an error if that was forgotten
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { APPS, ORBIT, SITE, page, releases } from '../night/js/content.js';

const root = fileURLToPath(new URL('..', import.meta.url)), check = process.argv.includes('--check');
const bare = (t) => t.replace(/\?v=[0-9a-z]+(?=['"])/g, '');
const assets = ['night/css/', 'night/js/'].flatMap((dir) => readdirSync(root + dir).sort().map((f) => dir + f));
const hash = createHash('sha256');
for (const f of assets) hash.update(f).update(bare(readFileSync(root + f, 'utf8')));
const v = hash.digest('hex').slice(0, 10);

const arrow = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${p}"/></svg>`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const icon = (c) => `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><circle cx='16' cy='16' r='13' fill='%23${c.slice(1)}'/></svg>`;
const still = (name) => `<picture class="bg"><source media="(max-aspect-ratio:1/1)" srcset="/night/img/still/${name}-tall.webp"><img src="/night/img/still/${name}.webp" alt=""></picture>`;

function html(a) {
  const path = a ? `/${a.id}/` : '/', title = a ? a.title : 'Pablo’s apps', about = a ? a.about : 'Apps for Windows, Linux and Android, made by Pablo. Pick one up from the desk.';
  const og = `${SITE}/swarm/og/night-${a ? (a.id === 'spool' ? 'home' : a.id) : 'home'}.jpg`;
  const data = a && { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: a.name, url: SITE + path, description: about, operatingSystem: a.systems, downloadUrl: releases(a), offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } };
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(about)}">
<link rel="canonical" href="${SITE}${path}">
<meta name="theme-color" content="#05060c">
<meta name="color-scheme" content="dark">
<link rel="icon" type="${a && a.logo ? 'image/webp' : 'image/svg+xml'}" href="${a ? a.logo || (a.id === 'vortexmc' ? '/img/icon.svg' : icon(a.color)) : '/img/icon.svg'}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Apps by Pablo">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(about)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${data ? `<script type="application/ld+json">${JSON.stringify(data)}</script>\n` : ''}<link rel="preload" href="/night/fonts/caprasimo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/night/css/site.css?v=${v}">
<script type="module" src="/night/js/main.js?v=${v}"></script>
</head>
<body class="desk float loading${a ? ' sky open' : ''}"${a ? ` data-app="${a.id}" style="--c:${a.color}"` : ''}>
${a ? still(a === ORBIT ? 'islands' : a.id) : still('desk').replace('class="bg"', 'class="bg at-desk"') + still('islands').replace('class="bg"', 'class="bg at-islands"')}
<div class="ui">
<div class="tag"></div>
<div class="hi"><h1>Things I made.</h1><p>Pick one up, or let them all float away.</p></div>
<div class="say"></div>
<div class="ar"><button type="button" data-d="-1" aria-label="Previous app">${arrow('M15 5l-7 7 7 7')}</button><button type="button" data-d="1" aria-label="Next app">${arrow('M9 5l7 7-7 7')}</button></div>
<nav class="names" aria-label="All apps">${APPS.map((x) => `<a href="/${x.id}/" data-go="${x.id}" style="--c:${x.color}"><b>${x.name}</b><small>${x.does}</small></a>`).join('')}</nav>
<div class="sd"></div><div class="sd r"></div>
<main class="pg" tabindex="-1">${a ? '\n' + page(a) + '\n' : ''}</main>
<header class="top"><a class="brand" href="/" data-desk>Pablo</a><div class="rt"><a class="t home" href="/" data-desk>Back to the desk</a><a class="t" href="/#islands" data-far>See every island</a></div></header>
</div>
<div class="load" aria-hidden="true"><i></i><i></i><i></i></div>
<noscript><style>.load{display:none}</style></noscript>
</body>
</html>
`;
}

const files = [['index.html', html(null)], ...[...APPS, ORBIT].map((a) => [`${a.id}/index.html`, html(a)])];
for (const f of assets.filter((f) => f.endsWith('.js'))) files.push([f, readFileSync(root + f, 'utf8').replace(/((?:from |import\()'\.\/[\w.-]+\.js)(?:\?v=\w+)?(?=')/g, `$1?v=${v}`)]);
let stale = 0;
for (const [f, next] of files) {
  let now = ''; try { now = readFileSync(root + f, 'utf8'); } catch { /* new */ }
  if (now === next) continue;
  stale++; if (check) console.error('out of date:', f); else writeFileSync(root + f, next);
}
if (check && stale) { console.error('Run: node tools/build.mjs'); process.exit(1); }
console.log(check ? `All files carry version ${v}` : `Version ${v}, ${stale} files written`);
