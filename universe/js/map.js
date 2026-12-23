// Where each world sits on the map: screen x, screen y (-1 to 1) and distance. SPAN is the width of each world.
export const ORDER = ['vortexmc', 'ledger', 'cueform', 'grabbit', 'vidsize', 'lastgig', 'boxcar'];
export const WIDE = { vortexmc: [-.5, .4, 17], ledger: [.02, .5, 27], cueform: [.1, -.17, 22], grabbit: [.78, .55, 27], vidsize: [.56, -.16, 16], lastgig: [.4, .57, 28], boxcar: [.84, .11, 28] };
export const TALL = { vortexmc: [-.42, .22, 27], ledger: [.46, .36, 33], cueform: [.5, .05, 31], grabbit: [-.5, -.18, 31], vidsize: [.3, -.36, 27], lastgig: [-.02, -.09, 32], boxcar: [.62, -.14, 34] };
export const SPAN = { vortexmc: 8.6, ledger: 6.1, cueform: 5.6, grabbit: 6.1, vidsize: 5.2, lastgig: 5.6, boxcar: 6.4 };
// Addresses. null is the hub; undefined is anywhere else on the site.
export const urlOf = app => app ? `/${app}/` : '/';
export function appOf(path) {
  const m = /^\/(?:([a-z]+)\/)?(?:index\.html)?$/.exec(path);
  return !m ? undefined : !m[1] ? null : ORDER.includes(m[1]) ? m[1] : undefined;
}
