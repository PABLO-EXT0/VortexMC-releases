// Where each world sits on the map: screen x, screen y (-1 to 1) and distance. SPAN is the width of each world.
export const ORDER = ['vortexmc', 'ledger', 'cueform', 'grabbit', 'vidsize', 'lastgig', 'boxcar'];
export const WIDE = { vortexmc: [-.51, .42, 18], ledger: [.02, .49, 27], cueform: [.05, -.18, 22], grabbit: [.75, .57, 28], vidsize: [.47, -.2, 16], lastgig: [.4, .57, 28], boxcar: [.84, .11, 29] };
export const TALL = { vortexmc: [-.41, .22, 28], ledger: [.48, .33, 36], cueform: [.53, .04, 32], grabbit: [-.57, -.19, 31], vidsize: [.15, -.41, 33], lastgig: [.02, -.06, 32], boxcar: [.65, -.26, 35] };
export const SPAN = { vortexmc: 8.6, ledger: 6.1, cueform: 5.6, grabbit: 6.1, vidsize: 5.2, lastgig: 5.6, boxcar: 6.4 };
// Addresses. null is the hub; undefined is anywhere else on the site.
export const urlOf = app => app ? `/${app}/` : '/';
export function appOf(path) {
  const m = /^\/(?:([a-z]+)\/)?(?:index\.html)?$/.exec(path);
  return !m ? undefined : !m[1] ? null : ORDER.includes(m[1]) ? m[1] : undefined;
}
