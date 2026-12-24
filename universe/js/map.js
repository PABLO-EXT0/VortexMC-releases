// Orbit is the sun in the middle of the map; the other worlds circle it. ORDER is the order of the tour and the dock.
export const ORDER = ['orbit', 'vortexmc', 'ledger', 'cueform', 'grabbit', 'vidsize', 'lastgig', 'boxcar', 'sleeve'];
export const RING = ORDER.slice(1);
// R is each world's radius in the 3D map. SPAN is the width of its picture in the same units.
export const R = { orbit: 3.2, vortexmc: 2.3, ledger: 2.3, cueform: 2.3, grabbit: 2.3, vidsize: 2.85, lastgig: 2.3, boxcar: 2.3, sleeve: 2.55 };
export const SPAN = { orbit: 9.4, vortexmc: 8.6, ledger: 6.1, cueform: 5.6, grabbit: 6.1, vidsize: 5.2, lastgig: 5.6, boxcar: 6.4, sleeve: 6.4 };
// How far under its centre each label hangs, in radii: more for the worlds with rings or debris.
export const UNDER = { vortexmc: 1.24, ledger: 1.2 };

// The ring in screen pixels, fitted round whatever the introduction text leaves free: beside it on a wide
// screen, under it on a stacked one. intro is that text's right and bottom edge.
export function ringOf(W, H, stacked, intro) {
  const short = H <= 520, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  if (stacked) {
    const top = intro.bottom + 10, bottom = H - 164, label = 26;
    const r = clamp(Math.min(W * .082, (bottom - top) * .072), 20, 52);
    const rx = Math.min(W / 2 - r - 16, 330), ry = Math.max(r * 2.6, (bottom - top - label) / 2 - r);
    return { cx: W / 2, cy: top + r + ry, rx, ry, r, sun: clamp(Math.min(rx, ry) - r * 1.24 - 39, 28, r * 2.1) };
  }
  // Wide screens say what each app does under its name; smaller ones give the names only (see style.css).
  const full = W >= 1360 && H >= 780, label = short ? 24 : full ? 60 : 36, half = full ? 112 : 52;
  const left = (short ? W * .12 : intro.right) + 12, right = W - Math.max(24, W * .03);
  const top = short ? 50 : 70, bottom = H - (short ? 62 : 106);
  const r = clamp(Math.min((bottom - top) * .082, (right - left) * .066), 20, 80), edge = Math.max(r * 1.3, half);
  const ry = Math.max(r * 2, (bottom - top - label) / 2 - r * 1.1);
  const rx = Math.min((right - left) / 2 - edge, ry * 1.6);
  const cx = clamp(W / 2, left + rx + edge, Math.max(left + rx + edge, right - rx - edge));
  // The sun leaves room for the label of the world above it.
  return { cx, cy: top + r * 1.1 + ry, rx, ry, r, sun: clamp(Math.min(rx - r * 1.2 - 20, ry - r * 1.24 - label - 4), 28, r * 1.75) };
}
// Where ring world i (0 to 7) is after the ring has turned by turn. near is -1 at the far side and 1 at the front.
export function ringAt(g, i, turn) {
  const a = turn + i / RING.length * Math.PI * 2 - Math.PI / 2 + .22, near = Math.sin(a);
  return { x: g.cx + Math.cos(a) * g.rx, y: g.cy + near * g.ry, near, r: g.r * (1 + near * .1) };
}
// Addresses. null is the hub; undefined is anywhere else on the site.
export const urlOf = app => app ? `/${app}/` : '/';
export function appOf(path) {
  const m = /^\/(?:([a-z]+)\/)?(?:index\.html)?$/.exec(path);
  return !m ? undefined : !m[1] ? null : ORDER.includes(m[1]) ? m[1] : undefined;
}
