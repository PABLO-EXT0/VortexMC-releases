// The blocks. A few hundred cubes drawn with one instanced WebGL2 call; each section's .slot says which shape
// they build and where. No libraries.
(() => {
'use strict';
const root = document.documentElement, canvas = document.getElementById('vortex');
const gl = canvas && canvas.getContext('webgl2', {antialias: true, alpha: true});
if (!canvas || !gl || !document.querySelector('main')) { root.classList.add('nogl'); return; } // page works without the blocks

/* ---------- shapes: drawn on a small 2D canvas, one block per filled cell ---------- */
const GRID = 34;
const DRAW = {
  logo: g => { g.scale(34 / 32, 34 / 32); g.fill(new Path2D((document.getElementById('mark-path') || {getAttribute: () => ''}).getAttribute('d'))); },
  ring: () => {},
  check: g => { line(g, 5, [4, 18], [13, 27], [30, 8]); },
  grid: g => { for (const [x, y] of [[3, 3], [19, 3], [3, 19], [19, 19]]) { g.lineWidth = 3.4; g.strokeRect(x + 1, y + 1, 10, 10); g.fillRect(x + 4, y + 4, 4, 4); } },
  search: g => { circle(g, 14, 14, 10, 3.8); line(g, 5, [21, 21], [30, 30]); },
  bolt: g => poly(g, [20, 2], [7, 20], [15, 20], [13, 32], [27, 13], [19, 13]),
  person: g => { g.fillRect(11, 3, 12, 11); g.fillRect(8, 16, 18, 11); g.fillRect(3, 16, 4, 11); g.fillRect(27, 16, 4, 11); g.fillRect(10, 28, 6, 5); g.fillRect(18, 28, 6, 5); },
  globe: g => { circle(g, 17, 17, 14, 2.6); g.beginPath(); g.ellipse(17, 17, 6, 14, 0, 0, 7); g.stroke(); line(g, 2.4, [3, 17], [31, 17]); },
  play: g => poly(g, [8, 3], [31, 17], [8, 31]),
  look: g => { circle(g, 17, 17, 14, 3); g.beginPath(); g.arc(17, 17, 13, -Math.PI / 2, Math.PI / 2); g.fill(); },
  download: g => { line(g, 5, [17, 2], [17, 21]); line(g, 5, [8, 13], [17, 22], [26, 13]); line(g, 4, [4, 23], [4, 30], [30, 30], [30, 23]); },
  shield: g => { g.lineWidth = 3.4; g.beginPath(); g.moveTo(17, 3); g.lineTo(30, 8); g.quadraticCurveTo(30, 25, 17, 32); g.quadraticCurveTo(4, 25, 4, 8); g.closePath(); g.stroke(); line(g, 3.4, [10, 17], [15, 22], [24, 12]); },
  question: g => { g.lineWidth = 5; g.beginPath(); g.arc(17, 11, 8, Math.PI, Math.PI * 2.4); g.quadraticCurveTo(17, 18, 17, 23); g.stroke(); g.fillRect(14.5, 27, 5, 5); },
  chat: g => { g.beginPath(); g.roundRect(2, 4, 30, 21, 6); g.fill(); poly(g, [8, 23], [8, 32], [18, 24]); g.globalCompositeOperation = 'destination-out'; for (const x of [8, 15, 22]) g.fillRect(x, 12, 4, 4); }
};
function line(g, w, ...p) { g.lineWidth = w; g.beginPath(); g.moveTo(...p[0]); p.slice(1).forEach(q => g.lineTo(...q)); g.stroke(); }
function poly(g, ...p) { g.beginPath(); g.moveTo(...p[0]); p.slice(1).forEach(q => g.lineTo(...q)); g.closePath(); g.fill(); }
function circle(g, x, y, r, w) { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }

const cache = {};
function shape(name) {
  if (cache[name]) return cache[name];
  const c = document.createElement('canvas'); c.width = c.height = GRID;
  const g = c.getContext('2d', {willReadFrequently: true});
  (DRAW[name] || DRAW.logo)(g);
  const a = g.getImageData(0, 0, GRID, GRID).data, on = (i, j) => i >= 0 && j >= 0 && i < GRID && j < GRID && a[(j * GRID + i) * 4 + 3] > 120;
  const pts = [];
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
    if (!on(i, j)) continue;
    const x = i - GRID / 2 + .5, y = j - GRID / 2 + .5;
    const inner = on(i - 1, j) && on(i + 1, j) && on(i, j - 1) && on(i, j + 1);
    pts.push([x, y, .5]);
    // the inside stands taller than the rim, which gives the shape a raised, bevelled body
    pts.push([x, y, -.5]);
    if (inner) pts.push([x, y, -1.5]);
  }
  // order by angle so a block keeps roughly its place around the centre from one shape to the next
  pts.sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]) || p[2] - q[2]);
  return (cache[name] = pts);
}

/* ---------- without WebGL: the same shapes as flat block art, one still picture per slot ---------- */
function flat() {
  root.classList.add('nogl');
  for (const s of document.querySelectorAll('.slot[data-shape]')) {
    const c = s.querySelector('canvas') || s.appendChild(document.createElement('canvas')), g = c.getContext('2d');
    c.width = c.height = GRID * 12; g.clearRect(0, 0, c.width, c.height);
    for (const [x, y, z] of shape(s.dataset.shape)) {
      if (z !== .5) continue;
      g.fillStyle = `hsl(${36 + (x + y + 34) / 12} 50% ${50 + (x + y) / 8}%)`; g.fillRect((x + GRID / 2 - .5) * 12, (y + GRID / 2 - .5) * 12, 11, 11);
    }
  }
}
if (!gl) { flat(); addEventListener('vmc:change', flat); return; }

/* ---------- particles ---------- */
const SHAPE_MAX = Math.max(...Object.keys(DRAW).map(n => shape(n).length));
const AMBIENT = innerWidth < 900 ? 90 : 240;
const N = SHAPE_MAX + AMBIENT;
const rnd = (() => { let s = 7; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
const P = Array.from({length: N}, (_, i) => ({
  amb: i >= SHAPE_MAX, a: rnd(), b: rnd(), c: rnd(),
  x: (rnd() - .5) * 120, y: (rnd() - .5) * 120, z: (rnd() - .5) * 120,
  vx: 0, vy: 0, vz: 0, spin: 6 * rnd(), col: [.16, .14, .1], glow: 0, size: 0
}));

/* ---------- GL ---------- */
const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
layout(location=2) in vec4 at; layout(location=3) in vec4 col; layout(location=4) in float spin;
uniform vec2 view; uniform mat3 rot;
out vec3 vN, vW, vP; out vec4 vC;
void main(){
  float c=cos(spin), s=sin(spin);
  mat3 R = mat3(c,0.,-s, 0.,1.,0., s,0.,c) * mat3(1.,0.,0., 0.,c,s, 0.,-s,c);
  vec3 w = at.xyz + rot*(R*(p*at.w));
  vN = rot*(R*n); vW = w; vP = p*2.; vC = col;
  float d = 1. + w.z/1500.;
  gl_Position = vec4(w.x*2./view.x, -w.y*2./view.y, clamp(w.z/4000.,-1.,1.)*d, d);
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vN, vW, vP; in vec4 vC; out vec4 o;
uniform vec3 core; uniform float reach;
void main(){
  vec3 n = normalize(vN);
  float key = max(dot(n, normalize(vec3(-.45,-.75,-.5))), 0.);
  float rim = max(dot(n, normalize(vec3(.9,.25,-.25))), 0.);
  vec3 L = core - vW; float dist = length(L);
  float lamp = max(dot(n, L/dist), 0.) * exp(-dist/reach) * vC.a;
  vec3 col = vC.rgb * (.26 + .86*key) + vec3(.36,.30,.20)*rim*.38 + vec3(.9,.7,.4)*lamp*1.15;
  // bevel: a lit lip on each face edge, a soft dark one just inside
  vec3 q = abs(vP); float e = max(min(q.x,q.y), max(min(q.y,q.z), min(q.x,q.z)));
  col *= 1. + .55*smoothstep(.84,.93,e) - .16*smoothstep(.62,.84,e)*(1.-smoothstep(.84,.9,e));
  col += vec3(1.,.9,.7) * pow(max(dot(reflect(vec3(0.,0.,1.), n), normalize(vec3(-.4,-.7,-.55))),0.),18.) * .28;
  float fog = smoothstep(-80., 950., vW.z);
  o = vec4(mix(col, vec3(.055,.051,.043), fog), 1.);
}`;
const HVS = `#version 300 es
layout(location=0) in vec2 p; uniform vec2 view, at; uniform float r; out vec2 q;
void main(){ q=p; vec2 w=at+p*r; gl_Position=vec4(w.x*2./view.x,-w.y*2./view.y,0.,1.); }`;
const HFS = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform float power;
void main(){ float d=length(q); float a=power*pow(max(1.-d,0.),2.2); o=vec4(vec3(.8,.66,.4)*a, a); }`;

let prog, halo, vao, hvao, buf, U, HU;
const data = new Float32Array(N * 9);
function compile(vs, fs) {
  const p = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p); return p;
}
function setup() {
  prog = compile(VS, FS); halo = compile(HVS, HFS);
  U = n => gl.getUniformLocation(prog, n); HU = n => gl.getUniformLocation(halo, n);
  const cube = [];
  for (let axis = 0; axis < 3; axis++) for (const s of [-1, 1]) {
    const u = (axis + 1) % 3, v = (axis + 2) % 3, q = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    for (const [a, b] of (s > 0 ? q : q.slice().reverse())) {
      const pos = [0, 0, 0], nor = [0, 0, 0]; pos[axis] = s / 2; pos[u] = a / 2; pos[v] = b / 2; nor[axis] = s; cube.push(...pos, ...nor);
    }
  }
  const attr = (loc, size, stride, off, div) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(loc, div); };
  vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cube), gl.STATIC_DRAW);
  attr(0, 3, 24, 0, 0); attr(1, 3, 24, 12, 0);
  buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  attr(2, 4, 36, 0, 1); attr(3, 4, 36, 16, 1); attr(4, 1, 36, 32, 1);
  hvao = gl.createVertexArray(); gl.bindVertexArray(hvao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  attr(0, 2, 8, 0, 0);
}

/* ---------- state ---------- */
const slots = [...document.querySelectorAll('.slot[data-shape]')];
let W = 0, H = 0, active = null, current = '', anchor = {x: 0, y: 0, u: 10}, mouse = {x: -1e5, y: -1e5}, look = {x: 0, y: 0};
let calm = root.classList.contains('calm'), last = 0, raf = 0, lastScroll = scrollY, kick = 0;
function resize() {
  W = canvas.clientWidth; H = canvas.clientHeight;
  const d = Math.min(devicePixelRatio || 1, 1.75);
  canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
  request();
}
// the slot with the most of itself on screen wins; the current one keeps a small head start so it does not flicker
function pick() {
  let best = null, score = -1;
  for (const s of slots) {
    const r = s.getBoundingClientRect(), seen = Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0));
    let v = seen / Math.min(r.height || 1, H) - Math.abs(r.top + r.height / 2 - H / 2) / H * .25;
    if (s === active) v += .08;
    if (v > score) { score = v; best = s; }
  }
  return best;
}
function target(s) {
  const r = s.getBoundingClientRect();
  return {x: r.left + r.width / 2 - W / 2, y: r.top + r.height / 2 - H / 2, u: Math.max(4, Math.min(r.width, r.height) / (GRID + 3))};
}

function frame(ms) {
  raf = 0;
  const dt = calm ? 1 : Math.min(2.5, (ms - last) / 16.67 || 1), t = calm ? 0 : ms / 1000; last = ms;
  const slot = pick(); if (!slot) return;
  const next = target(slot);
  if (slot !== active || slot.dataset.shape !== current) {
    // keep every block where it is on screen while the shape's centre jumps to the new slot
    for (const p of P) if (!p.amb) {
      p.x = (p.x * anchor.u + anchor.x - next.x) / next.u; p.y = (p.y * anchor.u + anchor.y - next.y) / next.u; p.z *= anchor.u / next.u;
      // far-off blocks start at the edge of the picture, so they arrive in about a second
      p.x = Math.max(-45, Math.min(45, p.x)); p.y = Math.max(-45, Math.min(45, p.y));
      if (!calm && current) { const s = .25 + p.a * .55, d = Math.hypot(p.x, p.y) + 6; p.vx += -p.y / d * s * 1.6; p.vy += p.x / d * s * 1.6; p.vz += (p.b - .62) * s * 3.2; }
    }
    active = slot; current = slot.dataset.shape;
  }
  anchor = next;
  const pts = shape(current), count = pts.length;
  const scrolled = scrollY - lastScroll; lastScroll = scrollY;
  kick += (Math.max(-1, Math.min(1, scrolled / 60)) - kick) * .12;
  look.x += ((mouse.x > -1e4 ? mouse.x / W : 0) - look.x) * .05; look.y += ((mouse.y > -1e4 ? mouse.y / H : 0) - look.y) * .05;
  const logo = current === 'logo';
  const yaw = calm ? -.32 : -.18 + Math.sin(t * .42) * (logo ? .36 : .26) + look.x * .85 + kick * .5;
  const pitch = calm ? .2 : .2 + Math.sin(t * .31) * .07 - look.y * .6;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const mx = mouse.x - W / 2, my = mouse.y - H / 2;
  const narrow = W < 900;
  const k = Math.pow(.82, dt);

  let n = 0;
  for (let i = 0; i < N; i++) {
    const p = P[i];
    let wx, wy, wz, size, tr, tg, tb, glow;
    if (p.amb) {
      // a slow galaxy around the screen; scrolling stirs it
      const rad = (.28 + p.a * .72) * Math.max(W, H) * .72, ang = p.b * 6.283 + t * (.03 + .05 * (1 - p.a)) + (calm ? 0 : scrollY * .0004 * (1 + p.c));
      wx = Math.cos(ang) * rad; wy = Math.sin(ang) * rad * .62 + Math.sin(t * .7 + p.c * 9) * 8; wz = 150 + p.c * 800 + Math.sin(ang) * 120;
      size = (narrow ? 4 : 6) + p.c * p.c * (narrow ? 9 : 16);
      const ember = p.a * 13 % 1 > .82;
      tr = ember ? .80 : .21; tg = ember ? .66 : .18; tb = ember ? .40 : .13; glow = 0;
      const f = 1 + wz / 1500, dx = wx / f - mx, dy = wy / f - my, d = Math.hypot(dx, dy);
      if (!calm && d < 150) { wx += dx / (d + 1) * (150 - d) * .7; wy += dy / (d + 1) * (150 - d) * .7; }
      p.spin += calm ? 0 : .004 * dt * (p.c - .5) * 3;
      p.x = wx; p.y = wy; p.z = wz;
    } else {
      const used = i * count / SHAPE_MAX | 0, has = count > 0 && (i === 0 || used !== ((i - 1) * count / SHAPE_MAX | 0));
      let gx, gy, gz, want;
      if (has) {
        const q = pts[used]; gx = q[0]; gy = q[1]; gz = q[2]; want = .97;
        if (!calm) gz += Math.sin(t * 1.7 - Math.hypot(gx, gy) * .42) * .55;
        const warm = Math.max(0, Math.min(1, (gx + gy + 22) / 44)), front = gz < -.9 ? 1.1 : 1;
        tr = (.62 + .27 * warm) * front; tg = (.46 + .31 * warm) * front; tb = (.22 + .28 * warm) * front; glow = 1;
      } else {
        // spare blocks orbit the shape as loose debris
        const rad = ring(current) + p.a * 9, ang = p.b * 6.283 + t * (.12 + p.c * .22) * (current === 'ring' ? .5 : 1);
        gx = Math.cos(ang) * rad * (current === 'ring' ? 1.35 : 1); gy = Math.sin(ang) * rad * .8; gz = (p.c - .5) * 10 + Math.sin(ang) * 5;
        want = p.c > (current === 'ring' ? .55 : .86) ? .25 + p.a * .45 : 0;
        const ember = p.c * 17 % 1 > .55; tr = ember ? .80 : .22; tg = ember ? .66 : .19; tb = ember ? .40 : .14; glow = .4;
      }
      if (calm) { p.x = gx; p.y = gy; p.z = gz; p.vx = p.vy = p.vz = 0; p.size = want; p.col = [tr, tg, tb]; }
      else {
        const s = (.016 + p.a * .022) * dt;
        p.vx = (p.vx + (gx - p.x) * s) * k; p.vy = (p.vy + (gy - p.y) * s) * k; p.vz = (p.vz + (gz - p.z) * s) * k;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.size += (want - p.size) * .08 * dt;
      }
      let x = p.x * anchor.u, y = p.y * anchor.u, z = p.z * anchor.u;
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      wx = anchor.x + x1; wy = anchor.y + y1; wz = z2;
      if (!calm) {
        const f = 1 + wz / 1500, dx = wx / f - mx, dy = wy / f - my, d = Math.hypot(dx, dy), reach = Math.max(70, anchor.u * 8);
        if (d < reach) { const push = (1 - d / reach) * .55 * dt; p.vx += dx / (d + 1) * push; p.vy += dy / (d + 1) * push; p.vz -= push * (.6 + p.b); }
        const speed = Math.hypot(p.vx, p.vy, p.vz);
        p.spin = speed > .12 ? p.spin + Math.min(speed, 2) * .09 * dt : p.spin - Math.sin(p.spin) * .12 * dt;
        if (!has) p.spin += .012 * dt;
      } else p.spin = 0;
      size = p.size * anchor.u;
    }
    const mix = calm || p.amb ? 1 : .07 * dt;
    p.col[0] += (tr - p.col[0]) * mix; p.col[1] += (tg - p.col[1]) * mix; p.col[2] += (tb - p.col[2]) * mix;
    if (size < .4) continue;
    data.set([wx, wy, wz, size, p.col[0], p.col[1], p.col[2], glow, p.spin], n * 9); n++;
  }
  draw(n, yaw, pitch);
  if (!calm) request();
}
const ring = name => name === 'ring' ? 22 : 20;  // orbit radius of the spare blocks, in cells

function draw(n, yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const R = GRID * anchor.u, beat = calm ? 1 : 1 + Math.sin(last / 900) * .08;
  gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
  gl.useProgram(prog); gl.bindVertexArray(vao);
  gl.uniform2f(U('view'), W, H);
  gl.uniformMatrix3fv(U('rot'), false, [cy, sy * sp, -sy * cp, 0, cp, sp, sy, -cy * sp, cy * cp]);
  gl.uniform3f(U('core'), anchor.x, anchor.y, -anchor.u * 6); gl.uniform1f(U('reach'), R * .3 * beat);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * 9);
  gl.frontFace(gl.CCW);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, n);
  gl.disable(gl.CULL_FACE);
  // the glow goes on top, screened, so it lifts the dark far blocks along with the background
  if (current !== 'ring') {
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
    gl.useProgram(halo); gl.bindVertexArray(hvao);
    gl.uniform2f(HU('view'), W, H); gl.uniform2f(HU('at'), anchor.x, anchor.y); gl.uniform1f(HU('r'), R * .82); gl.uniform1f(HU('power'), (W < 900 ? .2 : .27) * beat);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
}

function request() { if (!raf && !gl.isContextLost()) raf = requestAnimationFrame(frame); }
addEventListener('resize', resize);
addEventListener('scroll', request, {passive: true});
addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, {passive: true});
// a finger leaves no resting cursor behind
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (e.pointerType !== 'mouse') mouse = {x: -1e5, y: -1e5}; });
document.addEventListener('mouseleave', () => mouse = {x: -1e5, y: -1e5});
addEventListener('vmc:change', () => { calm = root.classList.contains('calm'); request(); });
// with motion off nothing redraws by itself, so follow layout changes (fonts arriving, an answer opening)
new ResizeObserver(request).observe(document.querySelector('main'));
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; flat(); });
canvas.addEventListener('webglcontextrestored', () => { setup(); root.classList.remove('nogl'); request(); });
try { setup(); resize(); } catch (err) { console.warn('VortexMC blocks are off:', err.message); flat(); }
})();
