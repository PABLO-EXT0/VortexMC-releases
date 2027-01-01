// Frame times of the 3D front page on a real graphics card. Needs Playwright.
//   node tools/bench.mjs https://vortexmc.space [1920x1080] [scale] [--phone] [--headless]
// Prints, for each step, the average and worst-5% frame time in ms, and how many frames took over 20 ms and 34 ms.
import { chromium } from 'playwright';
const [url = 'http://127.0.0.1:8000', size = '1920x1080', scale = '1'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const flag = (f) => process.argv.includes('--' + f), [width, height] = size.split('x').map(Number);
const browser = await chromium.launch({ headless: flag('headless'), args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl'] });
const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: +scale, hasTouch: flag('phone'), isMobile: flag('phone') });
const page = await ctx.newPage(), t0 = Date.now();
await page.goto(url + '/?3d'); await page.waitForSelector('body.live', { timeout: 120000 });
console.log('ready after ms', Date.now() - t0, await page.evaluate(() => { const gl = window.stageNow.R.getContext(), d = gl.getExtension('WEBGL_debug_renderer_info'); return d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unknown card'; }));
const record = (ms) => page.evaluate((ms) => new Promise((done) => { const f = []; let last; const end = performance.now() + ms; const tick = (t) => { if (last) f.push(t - last); last = t; if (t < end) requestAnimationFrame(tick); else { const s = [...f].sort((a, b) => a - b), n = f.length; done({ frames: n, avg: +(f.reduce((a, b) => a + b, 0) / n).toFixed(1), p95: +s[Math.floor(n * .95)].toFixed(1), max: +s[n - 1].toFixed(1), over20: f.filter((x) => x > 20).length, over34: f.filter((x) => x > 34).length, sharpness: window.stageNow.R.getPixelRatio() }); } }; requestAnimationFrame(tick); }), ms);
const step = async (name, click, ms = 3000) => { if (click) await page.evaluate((q) => document.querySelector(q).click(), click); console.log(name.padEnd(22), JSON.stringify(await record(ms))); };
await step('desk, first seconds', null, 2000); await page.waitForTimeout(4000);
await step('desk, idle', null);
await step('desk to all islands', '[data-far]'); await step('all islands, idle', null);
await step('all islands to desk', '.home');
await step('desk to one island', '.names [data-go="ledger"]'); await step('one island, idle', null);
await step('island to island', '.names [data-go="sleeve"]');
await step('island to desk', '.home');
await step('desk to island again', '.names [data-go="vidsize"]');
await browser.close();
