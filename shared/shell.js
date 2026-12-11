// Gilt shell: motion switch. Load in <head> WITHOUT defer so html.calm is set before first paint.
// Stored in localStorage "vmc-motion" ("calm" | "full"), same as the live VortexMC site. Nothing stored: follow prefers-reduced-motion.
(() => {
  const root = document.documentElement, KEY = 'vmc-motion';
  const stored = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const calm = () => root.classList.contains('calm');
  const initial = stored();
  root.classList.toggle('calm', initial === 'calm' || (initial !== 'full' && matchMedia('(prefers-reduced-motion: reduce)').matches));
  root.classList.toggle('full', initial === 'full'); // an explicit "Motion on" overrides the OS reduced-motion CSS

  // Any page can call this; the header button does.
  function set(on) {
    root.classList.toggle('calm', on);
    root.classList.toggle('full', !on);
    try { localStorage.setItem(KEY, on ? 'calm' : 'full'); } catch (e) {}
    paint();
    dispatchEvent(new CustomEvent('motionchange', { detail: { calm: on } }));
  }
  const paint = () => document.querySelectorAll('[data-motion-switch]').forEach(b => {
    b.setAttribute('aria-pressed', String(!calm()));
    b.textContent = calm() ? 'Motion off' : 'Motion on';
  });
  addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-motion-switch]').forEach(b => b.addEventListener('click', () => set(!calm())));
    paint();
  });
  window.Gilt = Object.assign(window.Gilt || {}, { isCalm: calm, setCalm: set });
})();
