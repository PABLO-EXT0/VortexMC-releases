// Page behaviour: entrance effects, feature tabs, tilting screenshots, downloads.
(() => {
'use strict';
const root = document.documentElement, $ = id => document.getElementById(id);
// Reveal hiding in CSS only applies under .js-ready, which is set here, so a mismatched or failed script can never leave content hidden.
root.classList.add('js-ready');
const revealAll = () => document.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('in'));
setTimeout(revealAll, 4000); // failsafe
const calm = () => root.classList.contains('calm');
const changed = () => dispatchEvent(new Event('vmc:change'));

// Motion switch, calm mode and the header live in shared/shell.js. Changes arrive as the 'motionchange' event.
addEventListener('motionchange', () => { tilt(); changed(); });

// Reveals: browsers with CSS scroll timelines animate [data-reveal] in style.css with no script (phase 4.1).
// Others get the same effect from this observer, which adds .in.
// .in is always added as a fallback; with scroll timelines the animation drives the look and .in is harmless.
if (!('IntersectionObserver' in window)) revealAll();
else {
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), {rootMargin: '0px 0px -8% 0px'});
  document.querySelectorAll('[data-reveal]').forEach(el => seen.observe(el));
}

// Feature tabs: the selected topic also decides which shape the blocks build.
const tabs = [...document.querySelectorAll('[role="tab"]')], slot = $('tab-slot');
function select(tab, animate) {
  for (const t of tabs) {
    const on = t === tab, panel = $(t.getAttribute('aria-controls'));
    t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
    if (panel) { panel.hidden = !on; panel.classList.toggle('enter', on && animate); }
  }
  if (slot && tab.dataset.shape) slot.dataset.shape = tab.dataset.shape;
  changed();
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => select(t, true));
  t.addEventListener('keydown', e => {
    const to = {ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1}[e.key];
    if (to === undefined) return;
    e.preventDefault(); const n = tabs[(to + tabs.length) % tabs.length]; n.focus(); select(n, true);
  });
});
if (tabs.length) select(tabs[0], false);

// Screenshots lean toward the cursor; the large one also stands up as it scrolls into view.
const shots = [...document.querySelectorAll('[data-tilt]')];
let px = null, py = null, queued = false;
function tilt() {
  queued = false;
  for (const el of shots) {
    if (calm()) { el.style.transform = ''; continue; }
    if (!el.parentElement) continue;
    const r = el.parentElement.getBoundingClientRect(), box = el.getBoundingClientRect();
    if (box.bottom < -100 || box.top > innerHeight + 100) continue;
    const over = px !== null && px > box.left && px < box.right && py > box.top && py < box.bottom;
    let rx = over ? -((py - box.top) / box.height - .5) * 7 : 0, ry = over ? ((px - box.left) / box.width - .5) * 9 : 0, s = 1;
    if (el.dataset.tilt === 'scroll') {
      const p = Math.max(0, Math.min(1, (r.top + r.height * .1) / (innerHeight * .85)));
      rx += p * 28; s = 1 - p * .12; ry *= .5;
    }
    el.style.transform = `perspective(1600px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${s.toFixed(3)})`;
  }
}
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(tilt); } };
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { px = e.clientX; py = e.clientY; queue(); } }, {passive: true});
addEventListener('scroll', queue, {passive: true});
addEventListener('resize', queue);
tilt();

document.querySelectorAll('button.copy').forEach(copy => copy.addEventListener('click', () => {
  const code = copy.previousElementSibling;
  if (!code) return;
  const done = text => { copy.textContent = text + ' ✓'; copy.classList.add('ok'); setTimeout(() => { copy.textContent = 'Copy'; copy.classList.remove('ok'); }, 2000); };
  const select = () => { getSelection().selectAllChildren(code); done('Selected'); };
  navigator.clipboard ? navigator.clipboard.writeText(code.textContent).then(() => done('Copied'), select) : select();
}));
})();

// Downloads: ask GitHub for the newest release and point each link at the right file. Remembers the last good
// answer; without one every link goes to the Releases page.
(()=>{
  const KEY='vmc-dl2',$=id=>document.getElementById(id);
  const ua=navigator.userAgent,os=/Windows/.test(ua)?'win':(/Linux/.test(ua)&&!/Android/.test(ua))?'linux':'';
  const KINDS={win:[/setup.*\.exe$/i,/\.exe$/i,/\.msi$/i],linux:[/\.AppImage$/i],'zip-win':[/windows.*portable.*\.zip$/i],'zip-linux':[/linux.*portable.*\.(zip|tar\.gz)$/i]};
  const pick=(as,tests)=>{for(const t of tests){const a=as.find(a=>t.test(a.name));if(a)return{url:a.browser_download_url,name:a.name,mb:Math.round(a.size/1e6)}}return null};
  function parse(rels){
    for(const r of rels){
      if(r.draft)continue;
      const d={};for(const k in KINDS)d[k]=pick(r.assets||[],KINDS[k]);
      if(d.win||d.linux){d.ver=String(r.tag_name||'').replace(/^v/,'');return d}
    }
    return null;
  }
  function apply(d){
    const set=(id,fn)=>{const el=$(id);if(el)fn(el)};
    if(d.ver){set('ver-shot',e=>e.textContent=' '+d.ver);set('ver-lead',e=>e.textContent=', '+d.ver+',')}
    for(const k of ['win','linux']){
      if(d[k]){set('dl-'+k,e=>e.href=d[k].url);set('file-'+k,e=>e.textContent=d[k].name+' · '+d[k].mb+' MB')}
      if(d['zip-'+k])set('zip-'+k,e=>e.href=d['zip-'+k].url);
    }
    const m=d[os];
    if(m){const lbl='Download for '+(os==='win'?'Windows':'Linux');set('card-'+os,c=>c.classList.add('you'));set('dl-end',e=>{e.href=m.url;e.textContent=lbl});set('dl-hero',e=>{e.href=m.url;e.textContent=lbl});set('file-hero',e=>e.textContent=m.name+' · '+m.mb+' MB · free, no telemetry')}
  }
  try{const c=JSON.parse(localStorage.getItem(KEY));if(c)apply(c)}catch(e){}
  fetch('https://api.github.com/repos/PABLO-EXT0/VortexMC-releases/releases?per_page=5',{headers:{Accept:'application/vnd.github+json'}})
    .then(r=>{if(!r.ok)throw 0;return r.json()}).then(rels=>{
      const d=parse(rels);if(!d)return;apply(d);
      try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}
    }).catch(()=>{});
})();
