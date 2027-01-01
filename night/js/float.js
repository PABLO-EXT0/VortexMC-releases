/* Both in one. It opens as the desk at night. Pick something up, or let everything go: the room comes apart, the things
   float out over the city, and each one lands on an island made of its own stuff. Come back and the room builds itself again. */
import { T, V, C, APPS, stage, Spring, halo, keys, clamp, mix, smooth, add, slab, cyl, std, lit, rng, still } from './lib.js?v=a0c088c248';
import { freshMat, lampLevel } from './vox.js?v=a0c088c248';
import { THINGS, makeRoom } from './desk.js?v=a0c088c248';
import { page } from './content.js?v=a0c088c248';
import { wireDownloads } from './downloads.js?v=a0c088c248';
const copy = (b) => { const code = b.parentElement.querySelector('code'); navigator.clipboard.writeText(code.textContent).then(() => { b.textContent = 'Copied'; }, () => { getSelection().selectAllChildren(code); b.textContent = 'Selected'; }); setTimeout(() => { b.textContent = 'Copy'; }, 2000); };
import { LANDS, LAMPS } from './lands.js?v=a0c088c248';
/* How much room a thing takes, leaving out its glows, beams and rings. */
function extent(g, id) {
  const all = new T.Box3(), one = new T.Box3(); g.updateMatrixWorld(true);
  g.traverse((q) => { const m = q.material; if (!q.isMesh || (m && (m.blending === T.AdditiveBlending || (m.isMeshBasicMaterial && m.transparent)))) return; if (q.isInstancedMesh) { q.computeBoundingBox(); one.copy(q.boundingBox); } else { if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); one.copy(q.geometry.boundingBox); } all.union(one.applyMatrix4(q.matrixWorld)); });
  if (id === 'yardshift') { all.min.x -= .85; all.max.x += .85; }
  return all;
}
const PI = Math.PI, TAU = PI * 2, N = 12, RAD = 37, UP = 9, ang = (i) => i / N * TAU, AR = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
/* Soft noise that repeats every 16 steps, five sizes of it added up: the shape of the clouds. */
function clouds() {
  const N = 512, P = 16, r = rng(9), d = new Uint8Array(N * N * 4), sum = new Float32Array(N * N);
  for (let o = 0, amp = .5; o < 5; o++, amp *= .5) {
    const n = P << o, g = Float32Array.from({ length: n * n }, r), s = n / N;
    for (let y = 0; y < N; y++) { const fy = y * s, j = Math.floor(fy), v = smooth(fy - j), a = j * n, b = (j + 1) % n * n; for (let x = 0; x < N; x++) { const fx = x * s, i = Math.floor(fx), u = smooth(fx - i), k = (i + 1) % n; sum[y * N + x] += amp * mix(mix(g[a + i], g[a + k], u), mix(g[b + i], g[b + k], u), v); } }
  }
  sum.forEach((v, i) => { d[i * 4] = v * 255; d[i * 4 + 3] = 255; });
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
/* once it floats: how big the thing is, where it stands on its island, which way the island first faces */
const SET = { vortexmc: [1, 0, 0, .5], cueform: [1.05, .02, -.1, -.1], boxcar: [1, .02, 0, .35], grabbit: [1.15, 0, -.5, .2], sleeve: [1.02, 2.35, 0, .3], underpass: [1.35, -.16, 0, .75], ledger: [1.15, .02, 0, .1], backseat: [1.35, -.12, .1, .3], vidsize: [1.02, -.02, -.1, .3], spool: [.98, .02, .1, .42], lastgig: [1, 0, -.45, .5], yardshift: [.62, .03, 0, .4] };
const SHOTS = [[.42, .17, 16, .7, 1.25], [1.05, .26, 15, .8, -1.5], [-.55, .2, 14.5, .7, 1.5], [.16, .4, 16, .4, -1.5], [.62, .12, 10.5, 1.2, 0], [2.6, .3, 18, .6, -1.25]];
/* The page arrives with its words and links already in it (tools/build.mjs); this puts the room and the islands behind them.
   at: { app: id or null, open: show its page, far: see every island, anchor: a section to scroll to } */
export function start(root, at, onReady, onSlow) {
  freshMat(); lampLevel.value = .62; const cv = document.createElement('canvas'); cv.className = 'sc'; root.prepend(cv); const st = stage(cv, { glow: .5, from: 1.25, expo: 1, vig: .46 }), { S, R, cam } = st;
  const ui = root.querySelector('.ui');
  const $ = (q) => ui.querySelector(q), tag = $('.tag'), pg = $('.pg'), say = $('.say'), sd = ui.querySelectorAll('.sd'), far = $('[data-far]'), home = $('.home'), names = [...ui.querySelectorAll('.names a')];
  let shown = root.dataset.app || '', here = null, quiet = true;
  /* ---- the room, and how each piece of it leaves ---- */
  const { room, rain, lamp, key, moon, lp, fill } = makeRoom(S, R); S.background = null; const rr = rng(77), bits = room.children.map((o) => ({ o, p: o.position.clone(), r: o.rotation.clone(), d: Math.abs(o.position.x) * .018 + rr() * .12 + (o.position.z < -3 ? -.12 : .06), s: [rr() - .5, rr() - .5, rr() - .5], cast: o.castShadow }));
  /* ---- the night outside ---- */
  const F = C('#2a1b45'), F2 = C('#2a1b45'); S.fog = new T.FogExp2('#2a1b45', .0085);
  const dome = new T.Mesh(new T.SphereGeometry(300, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, f: { value: F } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform float t;uniform vec3 f;float h(vec2 q){q=fract(q*vec2(123.34,345.45));q+=dot(q,q+34.35);return fract(q.x*q.y);}
    void main(){vec3 d=normalize(p);float y=d.y,a=atan(d.z,d.x)/6.28318+.5;vec3 c=mix(f*.95,vec3(.012,.016,.06),smoothstep(-.02,.6,y));c+=vec3(.42,.15,.17)*exp(-abs(y+.02)*7.)*.55;
    vec2 g=vec2(a*420.,y*120.),i=floor(g);float s=h(i);vec2 w=fract(g)-.5;c+=vec3(1.5,1.5,1.9)*step(.985,s)*smoothstep(.22,.03,length(w))*smoothstep(.06,.4,y)*(.55+.45*sin(t*1.6+s*700.));
    for(int l=0;l<3;l++){float k=float(l),n=120.+k*60.,x=floor(a*n),e=h(vec2(x,k+2.)),top=.045-k*.03+.12*e*e*e;float b=smoothstep(top+.002,top-.002,y);c=mix(c,mix(vec3(.05,.035,.1),f*.5,.45)*(1.35-k*.3),b);vec2 q=vec2(fract(a*n)*7.,y*(330.-k*40.)),j=floor(q),v=fract(q)-.5;float o=step(.74,h(j+x*7.+k*31.))*(.3+.7*h(j+5.));c+=mix(vec3(1.5,.78,.3),vec3(.5,.8,1.4),step(.8,h(j*1.7+x)))*o*b*smoothstep(.4,.2,abs(v.x))*smoothstep(.4,.2,abs(v.y))*step(y,top-.006)*(.5-.1*k)*smoothstep(-.12,.02,y);}
    gl_FragColor=vec4(c,1.);}` })); dome.renderOrder = -5; S.add(dome);
  const sea = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, f: { value: F }, k: { value: 0 }, nz: { value: clouds() } }, vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `varying vec3 w;uniform float t,k;uniform vec3 f;uniform sampler2D nz;float b(vec2 p){return texture2D(nz,(p+t*.05)/16.).r;}
    void main(){vec2 p=w.xz*.075+vec2(t*.014,w.y);float q=b(p*1.4)*.9,d=b(p+q),e=b(p+vec2(.1,.08)+q),r=length(w.xz-cameraPosition.xz);float l=clamp((d-e)*3.+.5,0.,1.6);vec3 c=mix(f*.4,f*1.5+vec3(.14,.09,.15),d*l*1.5);float g=b(w.xz*.05+9.);g*=g;c+=vec3(.7,.32,.16)*g*g*1.3;c=mix(c,f*1.05+vec3(.2,.08,.09),smoothstep(30.,130.,r)*.8);gl_FragColor=vec4(c,k*smoothstep(.2,.55,d+smoothstep(20.,110.,r))*smoothstep(210.,110.,r));}` }); const seas = [[-5.5, 0], [-2.6, 1.3]].map(([y, r]) => { const m = new T.Mesh(new T.PlaneGeometry(420, 420).rotateX(-PI / 2), sea); m.position.y = y; m.rotation.y = r; m.renderOrder = 1; S.add(m); return m; });
  const disc = new T.Group(); { const m = new T.Mesh(new T.CircleGeometry(6.6, 64), new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float r=length(u);float s=.62+.38*smoothstep(-.8,.6,dot(u,vec2(-.6,.6)));float c=0.;c+=smoothstep(.26,.22,length(u-vec2(.25,.2)))+smoothstep(.17,.14,length(u-vec2(-.35,-.3)))+smoothstep(.12,.09,length(u-vec2(-.2,.45)))+smoothstep(.1,.07,length(u-vec2(.4,-.42)));gl_FragColor=vec4(vec3(.66,.55,.43)*(s-.12*c),smoothstep(1.,.98,r));}' })); const h = halo('#ffc58a', 50, .2); h.position.z = -.5; disc.add(h, m); S.add(disc); }
  const sun = new T.DirectionalLight('#efe6ff', 0), warm = new T.DirectionalLight('#ff9a62', 0); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 }); S.add(sun, sun.target, warm, warm.target); const L0 = [key, moon, lp, fill].map((l) => [l, l.intensity]);
  const emb = Array.from({ length: 26 }, (_, i) => { const h = halo('#ffcf8a', .22, .8); h.i = i; S.add(h); return h; });
  /* ---- the things and their islands ---- */
  const fog = ['#2a2458', '#2a2060', '#173b58', '#2f1c5c', '#48203c', '#123f3c', '#4a1f22', '#1b3560', '#0f3f4a', '#432a22', '#45212e', '#33235c'];
  const items = APPS.map((a, i) => { const [, , , , h, f] = THINGS[a.id], g = new T.Group(), inner = new T.Group(), land = new T.Group(); S.add(g); g.add(inner, land); const tick = f(inner); land.visible = false; const o = { id: a.id, i, g, inner, land, tick, h, base: V(0, 0, 0), size: 1, box: extent(inner, a.id), lift: new Spring(0, 150, .4), set: SET[a.id], a: ang(i) }; g.traverse((q) => { if (q.isSprite) q.raycast = () => {}; }); if (LAMPS[a.id]) { const [c, p, reach, fall, at] = LAMPS[a.id], l = new T.PointLight(c, 0, reach, fall); g.add(l); o.lamp = { l, p, at: V(...at) }; } if (a.id === 'vortexmc') { o.vox = inner.children.find((c) => c.isGroup); o.jar = inner.children.filter((c) => c.isMesh); o.jar.forEach((m) => { m.p0 = m.position.clone(); }); } return o; });
  /* ---- the desk, laid out for the screen it is on: rows of shelves, one app to a place, nothing in front of anything ---- */
  const planks = Array.from({ length: 5 }, () => { const m = add(room, new T.BoxGeometry(1, .16, 1.5), std('#7a4730', .5)); const b = { o: m, p: m.position.clone(), r: m.rotation.clone(), d: .1, s: [rr() - .5, rr() - .5, rr() - .5] }; bits.push(b); return b; });
  const dcam = new T.PerspectiveCamera(33, 1, .1, 100), FAR = 22, TALL = 2 * FAR * Math.tan(33 * PI / 360); let deskY = 2.5;
  const layout = (w, h) => {
    const top = w < 761 ? 62 : 76, side = w / h > 1.5 && h > 520 ? w * .09 : 6, label = w < 761 ? 62 : 66, wide = w - side * 2, high = h - top - 8;
    const [cols] = [2, 3, 4, 6].map((c) => [c, Math.min(wide / c, (high / (N / c) - label) * 1.35)]).sort((a, b) => b[1] - a[1])[0], rows = N / cols, cw = wide / cols, ch = high / rows, line = (r) => top + r * ch + ch - label - 4;
    const ray0 = new T.Raycaster(), floor = new T.Plane(V(0, 0, 1), 0), at0 = (x, y, out) => { ray0.setFromCamera(new T.Vector2(x / w * 2 - 1, 1 - y / h * 2), dcam); return ray0.ray.intersectPlane(floor, out); };
    const aim = (y) => { dcam.aspect = w / h; dcam.position.set(0, y + 1.6, FAR); dcam.lookAt(0, y, 0); dcam.updateMatrixWorld(); dcam.updateProjectionMatrix(); };
    aim(0); deskY = -at0(w / 2, line(rows - 1), V(0, 0, 0)).y; aim(deskY); const ppu = h / TALL;
    items.forEach((o, i) => { const c = i % cols, r = Math.floor(i / cols), x = side + cw * (c + .5), b = o.box, slot = at0(x, line(r), V(0, 0, 0)); o.size = Math.min(1.5, cw * .9 / ppu / (b.max.x - b.min.x), (ch - label - 12) / ppu / (b.max.y - b.min.y)); o.base.set(slot.x - (b.min.x + b.max.x) / 2 * o.size, slot.y - b.min.y * o.size, -(b.min.z + b.max.z) / 2 * o.size); const s = names[i].style; s.setProperty('--x', `${x}px`); s.setProperty('--y', `${line(r) + 8}px`); s.setProperty('--w', `${cw - 6}px`); });
    const edge = bits.find((b) => b.o === lamp); edge.off = !(w / h > 1.5 && h > 520); edge.p.x = -TALL * w / h / 2 + .9; lamp.position.copy(edge.p);
    planks.forEach((b, r) => { b.off = r >= rows - 1; b.o.visible = !b.off; if (r >= rows - 1) return; const y = at0(w / 2, line(r), V(0, 0, 0)).y; b.p.set(0, y - .09, -.2); b.o.position.copy(b.p); b.o.scale.x = (wide - 8) / ppu; });
  };
  st.onSize(layout);
  const grow = (o) => { if (o.made || !LANDS[o.id]) return; o.made = LANDS[o.id](o.land); o.land.traverse((q) => { if (q.isSprite) q.raycast = () => {}; }); };
  /* ---- moving about ---- */
  const out = new Spring(0, 2.3, 1), A = new Spring(0, 9, .95), yaw = new Spring(.4, 22, .95), pit = new Spring(.18, 22, 1), dist = new Spring(17, 14, 1), side = new Spring(1.2, 16, 1), look = new Spring(.8, 20, 1), over = new Spring(0, 10, 1); let OFF = 0, t = 0, sky = false, lifted = false, open = false, cur = 0, drag = 0, dv = 0, px = 0, py = 0, hov = null, down = null, moved = 0;
  const phone = () => st.w < 761, address = () => { const a = APPS[cur], path = open ? `/${a.id}/` : lifted ? '/#islands' : sky ? `/#${a.id}` : '/'; document.title = open ? a.title : 'Pablo’s apps'; if (path === here) return; const push = here !== null && !quiet && (open || here.length > 1 && !here.includes('#')); if (!quiet) history[push ? 'pushState' : 'replaceState'](null, '', path); here = path; }, state = () => { root.classList.toggle('sky', sky); root.classList.toggle('far', lifted); root.classList.toggle('open', open); const ph = phone(); far.textContent = open ? 'Back to the islands' : lifted ? 'Back down' : ph && sky ? 'Every island' : 'See every island'; home.textContent = ph ? 'Desk' : 'Back to the desk'; names.forEach((b, i) => b.classList.toggle('on', sky && !lifted && i === cur)); tag.style.opacity = 0; hov = null; address(); };
  const words = () => { const a = APPS[cur]; root.style.setProperty('--c', a.c); say.className = 'say'; void say.offsetWidth; say.className = 'say in'; say.innerHTML = `<h1>${a.name}</h1><p>${a.line}</p><div class="row"><a class="btn go" href="/${a.id}/#download" data-get>Download</a><button class="btn" data-open>Look around</button></div>`; };
  const goTo = (i) => { i = (i + N) % N; items.forEach(grow); if (!sky && out.x < .2) { OFF = -ang(i); A.x = A.to = 0; A.v = 0; } else { let d = i - cur; if (d > N / 2) d -= N; if (d < -N / 2) d += N; if (!sky) d = i - Math.round((A.to - OFF) / TAU * N); A.to += d * TAU / N; } cur = i; sky = true; lifted = false; drag = 0; out.to = 1; F2.set(fog[i]); items[i].lift.v += 5; words(); if (open) land(); else state(); };
  const fillPage = (a) => { if (shown !== a.id) { pg.innerHTML = page(a); shown = a.id; wireDownloads(pg, a.repo); motion(); } pg.scrollTop = 0; };
  const motion = () => { for (const b of pg.querySelectorAll('[data-motion]')) b.textContent = still ? 'Motion off' : 'Motion on'; };
  const scrollTo = (id) => { const el = id && pg.querySelector('#' + CSS.escape(id)); if (el) { for (let d = el.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; pg.scrollTop = el.getBoundingClientRect().top - pg.getBoundingClientRect().top + pg.scrollTop; } };
  const land = (anchor) => { open = true; lifted = false; fillPage(APPS[cur]); state(); scrollTo(anchor); pg.focus({ preventScroll: true }); }, leave = () => { open = false; state(); }, desk = () => { sky = lifted = open = false; out.to = 0; F2.set('#2a1b45'); state(); };
  const every = () => { if (open) return leave(); items.forEach(grow); if (!sky) { sky = lifted = true; out.to = 1; if (out.x < .2) { OFF = A.x = A.to = 0; cur = 0; } words(); } else lifted = !lifted; state(); };
  const ray = new T.Raycaster(), hit = (x, y) => { ray.setFromCamera(new T.Vector2(x / st.w * 2 - 1, 1 - y / st.h * 2), cam); const h = ray.intersectObjects(items.map((o) => o.g), true)[0]; let o = h?.object; while (o && !items.some((i) => i.g === o)) o = o.parent; return o && items.find((i) => i.g === o); };
  const name = (o) => { if (hov === o) return; hov = o; cv.style.cursor = o ? 'pointer' : ''; if (o) { o.lift.v += 3.4; const a = APPS[o.i]; tag.innerHTML = `${a.name}<small>${a.role}</small>`; } tag.style.opacity = o && sky ? 1 : 0; if (!sky || lifted) names.forEach((b, i) => b.classList.toggle('on', i === o?.i)); };
  cv.style.touchAction = 'none'; cv.onpointerdown = (e) => { down = e.clientX; moved = 0; try { cv.setPointerCapture(e.pointerId); } catch {} }; cv.onpointermove = (e) => { px = e.clientX / st.w - .5; py = e.clientY / st.h - .5; if (down !== null) { const d = e.clientX - down; moved += Math.abs(d); down = e.clientX; if (sky) { drag -= d * .008; dv = -d * .4; } } else if (!open && t > .5 && e.pointerType !== 'touch') { const o = hit(e.clientX, e.clientY) || null; name(sky && !lifted && o?.i === cur ? null : o); } }; cv.onpointerleave = () => { name(null); down = null; }; cv.onpointercancel = () => { down = null; };
  cv.onpointerup = (e) => { down = null; if (moved > 8 || open) return; const o = hit(e.clientX, e.clientY); if (o) sky && !lifted && o.i === cur ? land() : goTo(o.i); };
  let wl = 0; cv.onwheel = (e) => { e.preventDefault(); const n = performance.now(); if (!sky || n - wl < 650 || Math.abs(e.deltaY) + Math.abs(e.deltaX) < 8) return; wl = n; goTo(cur + (e.deltaY + e.deltaX > 0 ? 1 : -1)); };
  const nm = $('.names'); nm.onpointerover = (e) => { const b = e.target.closest('[data-go]'); if (b && e.pointerType !== 'touch' && (!sky || lifted)) name(items[+b.dataset.go]); }; nm.onpointerleave = () => name(null);
  const onClick = (e) => {
    const b = e.target.closest('button, a[data-go], a[data-desk], a[data-far], a[data-back], a[data-get], a[data-hero]'); if (!b || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return; const d = b.dataset;
    if ('go' in d) goTo(APPS.findIndex((a) => a.id === d.go)); else if ('d' in d) goTo(cur + +d.d); else if ('open' in d) land(); else if ('get' in d) land('download'); else if ('far' in d) every(); else if ('desk' in d) desk(); else if ('back' in d) leave();
    else if (b.getAttribute('href') === '#download') scrollTo('download');
    else if ('motion' in d) { try { localStorage.setItem('vmc-motion', JSON.stringify(still ? 'full' : 'calm')); } catch {} location.reload(); }
    else if ('copy' in d) { copy(b); return; }
    else return;
    e.preventDefault(); if (document.activeElement === b && e.detail) b.blur();
  };
  ui.addEventListener('click', onClick);
  const off = keys((k) => (k === 'back' ? (open ? leave() : desk()) : sky ? goTo(cur + (k === 'next' ? 1 : -1)) : goTo(k === 'next' ? 0 : N - 1)));
  /* Go where an address says. */
  const to = (w) => { const i = APPS.findIndex((a) => a.id === w.app); if (w.far) { if (open) leave(); if (!sky || !lifted) every(); } else if (i < 0) { if (sky) desk(); } else { open = false; goTo(i); if (w.open) land(w.anchor); } };
  const camAt = () => { const ss = [...pg.querySelectorAll('section')], y = pg.scrollTop + pg.clientHeight * .5; let k = 0; ss.forEach((s, i) => { if (s.offsetTop <= y) k = i; }); const s = ss[k], n = ss[k + 1], one = (q) => { const c = [...SHOTS[+q.dataset.cam % 6]]; if (q.classList.contains('r')) c[4] = -Math.abs(c[4]); else if (!q.classList.contains('wide')) c[4] = Math.abs(c[4]); return c; }; if (!s) return SHOTS[0]; const a = one(s), b = n ? one(n) : a, q = smooth((clamp((y - s.offsetTop) / s.offsetHeight) - .55) / .45); return a.map((v, i) => mix(v, b[i], q)); };
  const P = V(0, 0, 0), Q = V(0, 0, 0), U = V(0, 0, 0), D = V(0, 0, 0), DT = V(0, 0, 0), ring = V(0, 0, 0), vt = V(0, 0, 0), CZ = -14, hgt = (a) => UP + Math.sin(a * 2) * 1.1;
  /* A light that is off still costs every dot on the screen, so it is taken out: the room's lamps among the islands, the
     islands' sun at the desk. Each mix of lights has its own shaders, all compiled before the room is shown. */
  const lights = (desk, sky) => { L0.forEach(([l]) => { l.visible = desk; }); sun.visible = warm.visible = sky; };
  st.onTick((dt) => {
    t += dt; const e = out.step(dt), tall = phone(); [A, yaw, pit, dist, side, look, over].forEach((s) => s.step(dt)); const ov = over.x, sq = tall ? mix(1, .66, ov) : 1;
    F.lerp(F2, 1 - Math.exp(-dt * 1.8)); S.fog.color.copy(F).multiplyScalar(1.15); dome.material.uniforms.t.value = sea.uniforms.t.value = t; sea.uniforms.k.value = smooth(e * 2.2); seas.forEach((m) => { m.visible = e > .002; }); rain.uniforms.t.value = t; rain.uniforms.m.value.set(-px, py);
    /* the room comes apart from the outside in, and drops into the clouds */
    room.visible = e < .985; if (room.visible) bits.forEach((b) => { const k = clamp(e * 1.9 - Math.max(0, b.d)), s = k * k; b.o.visible = k < 1 && !b.off; b.o.position.set(b.p.x * (1 + k * .55), b.p.y + 1.6 * Math.sin(Math.min(1, k * 2.2) * PI) * .3 - s * 30, b.p.z + (b.p.z < -3 ? -14 : 5) * s); b.o.rotation.set(b.r.x + b.s[0] * s * 3.4, b.r.y + b.s[1] * s * 2.4, b.r.z + b.s[2] * s * 3); });
    L0.forEach(([l, v]) => { l.intensity = v * (1 - smooth(e * 1.6)); }); const so = smooth(e * 1.5 - .25); lights(e < .625, so > 0); sun.intensity = 3.1 * so; warm.intensity = 2.4 * so;
    items.forEach((o) => { const d = Math.abs(o.i - cur), n = Math.min(d, N - d), k = smooth(clamp(e * 1.5 - n * .045)), [s, y, z, vy] = o.set, a = o.a + OFF, f = o === hov; ring.set(Math.sin(a) * RAD * sq, hgt(a) + Math.sin(t * .55 + o.i * 1.7) * .22, CZ + Math.cos(a) * RAD * sq); o.lift.to = f && k < .5 ? .2 : 0; const lf = o.lift.step(dt);
      o.g.position.lerpVectors(o.base, ring, k); o.g.rotation.x = o.id === 'boxcar' ? .5 * (1 - k) : 0; if (o.id === 'boxcar') o.inner.userData.desk = 1 - k; o.g.position.y += Math.sin(k * PI) * 5 + (k > .5 ? lf * .6 : Math.max(0, lf)); o.g.rotation.y = k * a; o.g.scale.setScalar(mix(o.size, o.id === "boxcar" ? 1.1 : 1.32, k) * (1 + ov * (tall ? .25 : .75))); const near = k < .02 || n < 3 || lifted || ov > .05; if (near) { o.tick(t, dt, f || (o.i === cur && sky)); if (k > 0) o.made?.(t, dt); }
      const b = smooth((k - .3) / .6), bb = b * (1 + .12 * Math.sin(b * PI)); o.land.visible = b > .001; o.land.scale.set(bb, bb * bb, bb); if (o.lamp) { const { l, p, at } = o.lamp; l.intensity = p * b; l.position.set(at.x * bb, at.y * bb * bb, at.z * bb); } o.inner.position.set(0, y * b, z * b); o.inner.scale.setScalar(mix(1, s, b)); o.inner.rotation.y = 0;
      if (o.id === 'yardshift' && b > 0) { const q = -t * .32; o.inner.position.set(Math.cos(q) * 2.05 * b, .03, Math.sin(q) * 1.85 * b); o.inner.rotation.y = (-q + PI / 2) * (b < .99 ? b : 1); }
      if (o.vox) { o.vox.scale.setScalar(mix(.083, .172, b)); o.vox.position.y -= b * 2.6; o.jar.forEach((m) => { m.visible = b < .97; m.position.set(m.p0.x * (1 + b * 1.2), m.p0.y - b * b * 9, m.p0.z * (1 + b)); }); } });
    /* the camera at the desk */
    D.set(px * .3, deskY + 1.6 - py * .2, FAR); DT.set(0, deskY, 0);
    /* the camera among the islands */
    if (down === null) { drag += dv * dt; dv *= Math.exp(-dt * 3); if (!open) drag *= Math.exp(-dt * .5); } let s = [items[cur].set[3] + drag + Math.sin(t * .13) * .1 + px * .3, .17 + py * .14, 17.6, .1, 1.15]; if (open) { s = camAt(); s[0] += px * .16 + Math.sin(t * .1) * .05; s[1] += py * .1; }
    yaw.to = s[0]; pit.to = s[1]; dist.to = s[2] * 1.12 * (tall ? 1.42 : Math.max(1, 1.45 / cam.aspect)); look.to = s[3]; side.to = s[4]; over.to = lifted ? 1 : 0; const a = A.x, yy = a + yaw.x, d = dist.x + Math.abs(A.v) * 5, cp = Math.cos(pit.x); P.set(Math.sin(a) * RAD, hgt(a) + look.x * 1.3 - .2, CZ + Math.cos(a) * RAD); vt.set(P.x + Math.sin(yy) * cp * d, P.y + Math.sin(pit.x) * d, P.z + Math.cos(yy) * cp * d); U.set(Math.cos(yy), 0, -Math.sin(yy)); const sh = tall ? 0 : -side.x * d * .125 * Math.min(1.35, cam.aspect / 1.5); Q.copy(P).addScaledVector(U, sh); vt.addScaledVector(U, sh); if (tall) { const l = d * .125; Q.y -= l; vt.y -= l; }
    if (ov > .001) { Q.lerp(ring.set(0, tall ? -14 : 3, CZ), ov); const m = tall ? 146   : 104 * Math.max(1, 1.7 / cam.aspect), q = yy + Math.sin(t * .07) * .15; vt.lerp(ring.set(Math.sin(q) * m, tall ? 186 : 66, CZ + Math.cos(q) * m), ov); } S.fog.density = mix(.0085, .0014, ov) * smooth(e * 2);
    /* while things are in the air the camera travels with the one you picked, so it never leaves the picture */
    const c = smooth(e), H = items[cur], hk = smooth(clamp(e * 1.5)); ring.set(Math.sin(a) * RAD, hgt(a), CZ + Math.cos(a) * RAD); const wx = mix(H.base.x, ring.x, hk), wy = mix(H.base.y, ring.y, hk) + Math.sin(hk * PI) * 5, wz = mix(H.base.z, ring.z, hk), far2 = 1 + .5 * Math.sin(c * PI);
    if (e < .999) { cam.position.set(wx + mix(D.x - H.base.x, vt.x - ring.x, c) * far2, wy + mix(D.y - H.base.y, vt.y - ring.y, c) * far2, wz + mix(D.z - H.base.z, vt.z - ring.z, c) * far2); Q.set(wx + mix(DT.x - H.base.x, Q.x - ring.x, c), wy + mix(DT.y - H.base.y, Q.y - ring.y, c), wz + mix(DT.z - H.base.z, Q.z - ring.z, c)); } else cam.position.copy(vt);
    cam.lookAt(Q); cam.rotateZ(-A.v * .05); cam.fov = 33 + Math.min(12, Math.abs(A.v) * 5); cam.far = 700; cam.updateProjectionMatrix();
    dome.position.set(cam.position.x, cam.position.y * .6 + 3, cam.position.z); const mo = yy + PI + .3; disc.position.set(cam.position.x + Math.sin(mo) * 150, cam.position.y + (tall ? 30 : 24) - pit.x * 110, cam.position.z + Math.cos(mo) * 150); disc.lookAt(cam.position); disc.visible = e > .3 && ov < .5 && !(open && !tall && side.x < 0);
    const G = items[cur].g.position; sun.position.set(G.x + Math.sin(yy - .9) * 12, G.y + 15, G.z + Math.cos(yy - .9) * 12); sun.target.position.copy(G); warm.position.set(G.x + Math.sin(yy + 1.9) * 12, G.y + 2, G.z + Math.cos(yy + 1.9) * 12); warm.target.position.copy(G); emb.forEach((h) => { const i = h.i; h.position.set(G.x + Math.sin(i * 7.3 + t * .11) * 5.5, G.y + (i % 8) * .7 - 1.5 + Math.sin(t * .7 + i) * .5, G.z + Math.cos(i * 3.1 + t * .13) * 5); h.material.opacity = .6 * so * Math.max(0, Math.sin(t * 1.3 + i * 5)) ** 2; });
    sd[0].style.opacity = open ? clamp(side.x) : 0; sd[1].style.opacity = open ? clamp(-side.x) : 0;
    if (hov) { hov.g.getWorldPosition(vt); vt.y += sky ? 5 * (1 + ov * .6) : hov.id === 'sleeve' ? .6 : hov.id === 'vortexmc' ? 4 : hov.h * 1.75 + .75; if (!sky && hov.id === 'boxcar') vt.set(-2.4, .9, 1); vt.project(cam); tag.style.transform = `translate(${(vt.x * .5 + .5) * st.w}px,${Math.max(74, (.5 - vt.y * .5) * st.h)}px) translate(-50%,-100%)`; }
  });
  st.size();
  const i = APPS.findIndex((a) => a.id === at.app);
  if (at.far) every();
  else if (i >= 0) {
    items.forEach(grow); cur = i; sky = true; OFF = -ang(i); out.x = out.to = 1; F.set(fog[i]); F2.set(fog[i]); words(); open = !!at.open; if (open) fillPage(APPS[i]); state();
    for (let n = 0; n < 90; n++) st.step(.05);
    scrollTo(at.anchor);
  } else state();
  if (shown) { wireDownloads(pg, APPS.find((a) => a.id === shown).repo); motion(); }
  quiet = false; st.onSlow = onSlow;
  st.step(.016); st.render();
  /* Get everything ready before the room is shown, behind the still picture: build the islands, have the graphics card
     compile their materials, then draw each part once so it is all uploaded. No flight then has to stop for any of it.
     Anyone who picks something before that is done gets the rest at once. */
  let busy = false, ready = false;
  const compile = (desk, sky) => () => { busy = true; lights(desk, sky); const done = () => { busy = false; }; st.compile().then(done, done); };
  const jobs = [...items.map((o) => () => grow(o)), compile(true, false), compile(true, true), compile(false, true), ...[room, disc, dome, ...seas, ...items.map((o) => o.g)].map((q) => () => st.prime(q))];
  const show = () => { if (ready) return; ready = true; st.sharp(true); st.settle(); onReady(); };
  st.onTick(() => { if (!busy && jobs.length) jobs.shift()(); else if (!busy) show(); });
  ui.addEventListener('click', show, { once: true }); setTimeout(show, 6000);
  /* nobody sees these frames, so draw them tiny */
  st.sharp(false);
  st.start();
  return { to(w) { quiet = true; to(w); quiet = false; here = location.pathname === '/' ? '/' + location.hash : location.pathname; }, stop() { off(); ui.removeEventListener('click', onClick); st.stop(); } };
}
