// Takes the still pictures that stand behind the pages where 3D can't run. Needs Playwright with Chromium.
//   node tools/stills.mjs            all of them
//   node tools/stills.mjs desk ledger
// Writes PNG files to /tmp/stills; turn them into night/img/still/*.webp afterwards.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APPS } from '../night/js/content.js';

const { chromium } = createRequire(import.meta.url)('playwright'), root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = createServer(async (q, r) => { let f = join(root, q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; try { const d = await readFile(f); r.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise((done) => server.listen(0, done));
await mkdir('/tmp/stills', { recursive: true });
const want = process.argv.slice(2), names = ['desk', 'islands', ...APPS.map((a) => a.id)].filter((n) => !want.length || want.includes(n));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [suffix, width, height, scale] of [['', 1280, 800, 1], ['-tall', 390, 844, 1.5]]) {
  const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  await p.route('https://api.github.com/**', (r) => r.abort());
  await p.addInitScript(() => { window.frozen = true; });
  for (const name of names) {
    const path = name === 'desk' ? '/?3d' : name === 'islands' ? '/?3d#islands' : `/?3d#${name}`;
    await p.goto('about:blank');
    await p.goto(`http://localhost:${server.address().port}${path}`);
    await p.waitForFunction(() => document.body.classList.contains('live'), null, { timeout: 180000 });
    await p.addStyleTag({ content: '.ui,.load,.bg{display:none!important}canvas.sc{transition:none!important}' });
    await p.evaluate(() => { for (let i = 0; i < 280; i++) window.stageNow.step(1 / 40); window.stageNow.render(); });
    await p.waitForTimeout(500);
    await p.screenshot({ path: `/tmp/stills/${name}${suffix}.png` });
    console.log(name + suffix);
  }
  await p.close();
}
await browser.close(); server.close();
