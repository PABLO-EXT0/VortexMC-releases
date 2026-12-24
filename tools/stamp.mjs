// Gives every CSS and JS address one version, so a browser can never mix files from two releases.
//
//   node tools/stamp.mjs           run this after any change under universe/css or universe/js
//   node tools/stamp.mjs --check   exits with an error if that was forgotten
//
// GitHub Pages lets browsers keep each file for 10 minutes. The version is a hash of all the CSS and JS together:
// it goes on <link> and <script> addresses, on every import between modules, and on <html data-build>.
// universe/vendor is not stamped: its folder name holds the library's version, so use a new folder for a new one.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), check = process.argv.includes('--check');
const list = (dir, ext) => readdirSync(root + dir).filter(f => f.endsWith(ext)).sort().map(f => dir + f);
const assets = [...list('universe/css/', '.css'), ...list('universe/js/', '.js')];
const pages = ['index.html', 'flatpak.html', ...['orbit', 'vortexmc', 'ledger', 'cueform', 'grabbit', 'vidsize', 'lastgig', 'boxcar', 'sleeve'].map(a => a + '/index.html')];
const bare = text => text.replace(/\?v=[0-9a-z]+(?=['"])/g, '');

const hash = createHash('sha256');
for (const f of assets) hash.update(f).update(bare(readFileSync(root + f, 'utf8')));
const v = hash.digest('hex').slice(0, 10);

let stale = 0;
for (const f of [...assets, ...pages]) {
  const now = readFileSync(root + f, 'utf8');
  const next = f.endsWith('.html')
    ? now.replace(/(["']\/universe\/(?:css|js)\/[\w-]+\.(?:css|js))(?:\?v=\w+)?(?=["'])/g, `$1?v=${v}`).replace(/data-build="\w*"/, `data-build="${v}"`)
    : now.replace(/((?:from |import\()'\.\/[\w-]+\.js)(?:\?v=\w+)?(?=')/g, `$1?v=${v}`);
  if (next === now) continue;
  stale++; if (check) console.error('out of date:', f); else writeFileSync(root + f, next);
}
if (check && stale) { console.error('Run: node tools/stamp.mjs'); process.exit(1); }
console.log(check ? `All files carry version ${v}` : `Version ${v}, ${stale} files updated`);
