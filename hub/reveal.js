// Shared scroll-in for [data-reveal] on the hub. Calm mode shows everything at once (CSS does not hide it).
// The hiding rule in hub.css only applies under .js-ready, set here, so content is never hidden if this script does not run.
(() => {
  const root = document.documentElement;
  root.classList.add('js-ready');
  const els = document.querySelectorAll('[data-reveal]');
  const all = () => els.forEach(e => e.classList.add('in'));
  setTimeout(all, 4000); // failsafe
  if (!('IntersectionObserver' in window)) { all(); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  els.forEach(e => io.observe(e));
})();
