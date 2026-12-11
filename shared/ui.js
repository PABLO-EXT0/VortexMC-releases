// Gilt UI: small shared behaviours. Load with defer. Every effect stops in calm mode.
// 1. Magnetic buttons: .btn leans a few px toward a fine pointer.
(() => {
  const root = document.documentElement;
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let el = null;
  const reset = b => { b.style.removeProperty('--mx'); b.style.removeProperty('--my'); };
  addEventListener('pointermove', e => {
    if (root.classList.contains('calm')) return;
    const b = e.target.closest && e.target.closest('.btn');
    if (el && el !== b) { reset(el); el = null; }
    if (!b) return;
    el = b;
    const r = b.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
    b.style.setProperty('--mx', (dx * 8).toFixed(1) + 'px');
    b.style.setProperty('--my', (dy * 6 - 1).toFixed(1) + 'px');
  }, { passive: true });
  addEventListener('motionchange', () => { if (el) { reset(el); el = null; } });
})();
