// The strings: one set of long thin lines that rebuilds into a new shape for each section.
// Lines sway at rest, ring when the pointer crosses them, and decay. No sound, no libraries.
(() => {
  let canvas = document.getElementById('strings');
  if (!canvas) return;
  // WebGL2 draws the strings (one buffer of ribbon triangles); the 2D canvas is the fallback when it is missing or fails
  let gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false }), ctx = gl ? null : canvas.getContext('2d');
  if (!gl && !ctx) return;
  const root = document.documentElement;
  const slots = [...document.querySelectorAll('.slot[data-shape]')];
  const N = 36, A = 8, T = N + A, M = 120;          // shape strings, ambient strings, points per string
  const GOLD = [205, 168, 102], CREAM = [241, 235, 223];
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };

  const X = new Float32Array(T * M), Y = new Float32Array(T * M), VX = new Float32Array(T * M), VY = new Float32Array(T * M);
  const W = new Float32Array(T * M), WV = new Float32Array(T * M);       // ringing displacement along the normal
  const RX = new Float32Array(T * M), RY = new Float32Array(T * M);      // last drawn positions, for pluck hit tests
  const TX = new Float32Array(M), TY = new Float32Array(M);
  const energy = new Float32Array(T), hl = new Float32Array(T), stiff = new Float32Array(T);
  for (let i = 0; i < T; i++) stiff[i] = .014 + hash(i + 5) * .02;

  let vw = 0, vh = 0, dpr = 1, calm = root.classList.contains('calm'), raf = 0, last = 0;
  let active = null, current = '', box = { x: 0, y: 0, w: 1, h: 1 }, started = false;
  let sockA = 0, horA = 0, pointer = null, lastScroll = scrollY;

  /* ---------- shapes: write the position of point u (0..1) on string i into o ---------- */
  const SOCK_X = [.62, .3, .8, .46, .92, .56];
  const sockY = (g, b) => b.y + b.h * (.5 + (g / 5 - .5) * .74);
  const sockEnd = (g, b) => b.x + b.w * SOCK_X[g];
  const EQ = [[.1, .5], [.3, .26], [.5, -.18], [.7, .34], [.9, .52]];
  const eqCurve = u => EQ.reduce((s, [c, a]) => s + a * Math.exp(-Math.pow((u - c) / .1, 2)), 0);
  const shapes = {
    v(i, u, b, o) {
      const s = Math.min(b.h * .8, b.w * .66), cx = b.x + b.w * (b.w > 700 ? .56 : .5), cy = b.y + b.h / 2, left = i < N / 2;
      const g = (left ? i : i - N / 2) / (N / 2 - 1), t = left ? u : 1 - u, off = (g - .5) * s * .26 * (1 - t * .92);
      o.x = cx + (left ? -.5 + t * .5 : .5 - t * .5) * s * 1.05 + off; o.y = cy + (-.5 + t) * s * .95;
    },
    wave(i, u, b, o) {
      const f = i / (N - 1), a = .3 + .7 * Math.abs(Math.sin(u * 8.3 + 1.1) * Math.cos(u * 3.1));
      o.x = b.x + b.w * (.01 + .98 * u);
      o.y = b.y + b.h * (.5 + (f - .5) * .5) - a * b.h * .36 * Math.sin(u * 52 + f * 2.6) * (1 - Math.abs(f - .5) * 1.2);
    },
    grooves(i, u, b, o) {
      const f = i / (N - 1), r = .24 + .76 * f, th = u * Math.PI * 2;
      o.x = b.x + b.w / 2 + Math.cos(th) * Math.min(b.w * .46, b.h * 1.35) * r;
      o.y = b.y + b.h / 2 + Math.sin(th) * b.h * .46 * r;
    },
    lyrics(i, u, b, o) {
      const gap = i % 6 === 5 ? .12 : 0, len = (.28 + .55 * hash(i * 3.3)) * (1 - gap * 2) * (i === 18 ? 1.12 : 1);
      o.x = b.x + b.w * (.1 + len * u * .8); o.y = b.y + b.h * (.07 + .86 * i / (N - 1));
    },
    eq(i, u, b, o) {
      const f = i / (N - 1);
      o.x = b.x + b.w * (.02 + .96 * u);
      o.y = b.y + b.h * (.5 - eqCurve(u) * .34 + (f - .5) * .3);
    },
    sockets(i, u, b, o) {
      const g = Math.floor(i / 6), k = i % 6 - 2.5, e = smooth((u - .15) / .72);
      o.x = b.x + (sockEnd(g, b) - b.x) * u; o.y = sockY(g, b) + k * b.h * .03 * (1 - e);
    },
    horizon(i, u, b, o) {
      const f = i / (N - 1);
      o.x = b.x + b.w * (u * 1.04 - .02); o.y = b.y + b.h * (.3 + .66 * Math.pow(f, 1.7));
    },
  };
  const hlOf = (name, i) => name === 'lyrics' ? (i === 18 ? 1 : 0) : name === 'v' ? (i % 9 === 4 ? .6 : 0) : name === 'eq' ? (i % 7 === 3 ? .5 : 0) : name === 'horizon' ? (i < 3 ? .8 : 0) : 0;

  /* ---------- layout ---------- */
  function resize() {
    vw = innerWidth; vh = innerHeight; dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
    request();
  }
  function pick() {
    let best = null, score = -1;
    for (const s of slots) {
      const r = s.getBoundingClientRect(), seen = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
      let v = seen / Math.min(r.height || 1, vh) - Math.abs(r.top + r.height / 2 - vh / 2) / vh * .25;
      if (s === active) v += .08;
      if (v > score) { score = v; best = s; }
    }
    return best;
  }
  const o = { x: 0, y: 0 };
  function targetOf(i, b, name) {                   // fills TX/TY for string i
    if (i >= N) {                                   // ambient: long horizontals across the whole window
      const a = (i - N) / (A - 1);
      for (let j = 0; j < M; j++) { TX[j] = vw * (-.02 + 1.04 * j / (M - 1)); TY[j] = vh * (.1 + .8 * a) + Math.sin(a * 9 + j * .05) * 6; }
      return;
    }
    const fn = shapes[name];
    for (let j = 0; j < M; j++) { fn(i, j / (M - 1), b, o); TX[j] = o.x; TY[j] = o.y; }
  }
  const rect = s => { const r = s.getBoundingClientRect(); return { x: r.left, y: r.top, w: Math.max(r.width, 1), h: Math.max(r.height, 1) }; };

  /* ---------- pluck ---------- */
  function segHit(ax, ay, bx, by, cx, cy, dx, dy) {
    const d1x = bx - ax, d1y = by - ay, d2x = dx - cx, d2y = dy - cy, den = d1x * d2y - d1y * d2x;
    if (Math.abs(den) < 1e-6) return -1;
    const t = ((cx - ax) * d2y - (cy - ay) * d2x) / den, s = ((cx - ax) * d1y - (cy - ay) * d1x) / den;
    return t >= 0 && t <= 1 && s >= 0 && s <= 1 ? s : -1;
  }
  function pluck(px, py, qx, qy) {
    const sp = Math.hypot(qx - px, qy - py); if (sp < 1) return;
    const imp = clamp(sp * .22, 3, 22);
    for (let i = 0; i < T; i++) {
      const base = i * M;
      for (let j = 0; j < M - 1; j++) {
        const k = base + j, s = segHit(px, py, qx, qy, RX[k], RY[k], RX[k + 1], RY[k + 1]);
        if (s < 0) continue;
        const nx = -(RY[k + 1] - RY[k]), ny = RX[k + 1] - RX[k], l = Math.hypot(nx, ny) || 1;
        const dir = ((qx - px) * nx + (qy - py) * ny) >= 0 ? 1 : -1, a = imp * dir * (i >= N ? .6 : 1);
        for (let d = -3; d <= 3; d++) { const jj = j + d; if (jj > 0 && jj < M - 1) WV[base + jj] += a * Math.exp(-d * d / 3.5); }
        energy[i] = Math.min(1.4, energy[i] + sp / 80);
        break;
      }
    }
    request();
  }
  addEventListener('pointermove', e => {
    if (calm) return;
    if (pointer) pluck(pointer.x, pointer.y, e.clientX, e.clientY);
    pointer = { x: e.clientX, y: e.clientY };
  }, { passive: true });
  addEventListener('pointerleave', () => { pointer = null; });
  document.addEventListener('pointerleave', () => { pointer = null; });
  addEventListener('pointerup', () => { pointer = null; });

  /* ---------- frame ---------- */
  function frame(ms) {
    raf = 0;
    const dt = calm || !last ? 1 : Math.min(2.5, (ms - last) / 16.67); last = ms;
    const t = calm ? 0 : ms / 1000;
    const slot = pick();
    if (slot) {
      const name = slot.dataset.shape;
      if (slot !== active || name !== current) {
        if (started && !calm) for (let i = 0; i < N; i++) {                   // a ripple runs through every line as it rebuilds
          const j = 10 + (hash(i * 7) * (M - 20) | 0);
          for (let d = -6; d <= 6; d++) WV[i * M + j + d] += (hash(i) - .5) * 15 * Math.exp(-d * d / 12);
          energy[i] = Math.max(energy[i], .5);
        }
        active = slot; current = name;
      }
      box = rect(slot);
    }
    const name = current || 'v';
    sockA += ((name === 'sockets' ? 1 : 0) - sockA) * .06 * dt; horA += ((name === 'horizon' ? 1 : 0) - horA) * .06 * dt;

    for (let i = 0; i < T; i++) {
      targetOf(i, box, name);
      const base = i * M, k = calm ? 1 : stiff[i] * dt, damp = Math.pow(.86, dt);
      hl[i] += ((i < N ? hlOf(name, i) : 0) - hl[i]) * (calm ? 1 : .06);
      let sum = 0;
      for (let j = 0; j < M; j++) {
        const p = base + j;
        if (!started || calm) { // settle at once: first paint and calm mode show the finished shape (first paint starts as a flat veil)
          X[p] = TX[j]; Y[p] = calm ? TY[j] : vh * (.3 + .4 * i / T); VX[p] = VY[p] = 0;
        } else {
          VX[p] = (VX[p] + (TX[j] - X[p]) * k) * damp; VY[p] = (VY[p] + (TY[j] - Y[p]) * k) * damp;
          X[p] += VX[p] * dt; Y[p] += VY[p] * dt;
        }
      }
      if (!calm) {                                   // wave equation: ends are fixed, so ripples bounce and die out
        const c = .3 * Math.min(dt, 1.5), dm = Math.pow(.972, dt);
        for (let j = 1; j < M - 1; j++) { const p = base + j; WV[p] = (WV[p] + (W[p - 1] + W[p + 1] - 2 * W[p]) * c - W[p] * .0015) * dm; }
        for (let j = 1; j < M - 1; j++) { const p = base + j; W[p] += WV[p] * Math.min(dt, 1.5); sum += Math.abs(W[p]); }
        energy[i] = Math.max(energy[i] * Math.pow(.985, dt), Math.min(1.4, sum / M / 14));
      } else { W.fill(0, base, base + M); WV.fill(0, base, base + M); energy[i] = 0; }
    }
    if (!started) {                                  // let the first frame run as a flat veil that gathers into the V
      started = true;
      for (let i = 0; i < T; i++) for (let j = 0; j < M; j++) { const p = i * M + j; if (!calm) { X[p] = vw * (-.02 + 1.04 * j / (M - 1)); Y[p] = vh * (.32 + .36 * i / T); } }
    }
    draw(t);
    if (!calm && !document.hidden) request();
  }

  const UM = Float32Array.from({ length: M }, (_, j) => j / (M - 1)), SU = Float32Array.from(UM, u => Math.sin(Math.PI * u));   // per-point constants

  /* ---------- WebGL2: every line is a ribbon in one triangle strip; the shader smooths the edges and premultiplies ---------- */
  const VMAX = 60000, VB = 24;                        // vertices, bytes per vertex: x y | along across halfwidth | r g b a
  const vbuf = new ArrayBuffer(VMAX * VB), vf = new Float32Array(vbuf), vb = new Uint8Array(vbuf);
  const CPX = new Float32Array(2 * M + 8), CPY = new Float32Array(2 * M + 8), NX = new Float32Array(2 * M + 8), NY = new Float32Array(2 * M + 8), TGX = new Float32Array(2 * M + 8), TGY = new Float32Array(2 * M + 8);
  let nv = 0, sp, dp, su, du, vao, vbo;
  const VS = `#version 300 es
layout(location=0) in vec2 p; layout(location=1) in vec3 q; layout(location=2) in vec4 c;
uniform vec2 view; out vec3 vq; out vec4 vc;
void main(){ vq=q; vc=c; gl_Position=vec4(p.x/view.x*2.-1., 1.-p.y/view.y*2., 0., 1.); }`;
  const FS = `#version 300 es
precision highp float; in vec3 vq; in vec4 vc; uniform float dpr; out vec4 o;
void main(){ float a=vc.a*clamp((vq.z-length(vq.xy))*dpr+.5,0.,1.); o=vec4(vc.rgb*a,a); }`;
  const DVS = `#version 300 es
uniform vec2 view; uniform vec4 d; out vec2 w;
void main(){ float x=float(gl_VertexID&1)*view.x, y=d.y+(float(gl_VertexID>>1)*2.-1.)*198.; w=vec2(x,y); gl_Position=vec4(x/view.x*2.-1.,1.-y/view.y*2.,0.,1.); }`;
  const DFS = `#version 300 es
precision highp float; in vec2 w; uniform vec4 d; out vec4 o;
void main(){ float a=d.w*max(1.-length(vec2(w.x-d.x,(w.y-d.y)/.22))/d.z,0.); o=vec4(vec3(205.,168.,102.)/255.*a,a); }`;
  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, src); gl.compileShader(h); gl.attachShader(p, h); }
    gl.linkProgram(p);
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  }
  function initGL() {
    sp = program(VS, FS); dp = program(DVS, DFS);
    if (!sp || !dp) return false;
    su = { view: gl.getUniformLocation(sp, 'view'), dpr: gl.getUniformLocation(sp, 'dpr') };
    du = { view: gl.getUniformLocation(dp, 'view'), d: gl.getUniformLocation(dp, 'd') };
    vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, VMAX * VB, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, VB, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, VB, 8);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, VB, 20);
    gl.bindVertexArray(null);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return true;
  }
  function use2d() {                                  // WebGL2 could not start: a canvas that has had a GL context cannot give a 2D one, so swap it
    const c = canvas.cloneNode(false); canvas.replaceWith(c); canvas = c; gl = null; ctx = canvas.getContext('2d');
  }
  if (gl && !initGL()) use2d();
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { if (gl && initGL()) request(); });

  function put(x, y, qx, qy, hw, c) {
    if (nv >= VMAX) return;
    const k = nv * 6; vf[k] = x; vf[k + 1] = y; vf[k + 2] = qx; vf[k + 3] = qy; vf[k + 4] = hw;
    const o = nv++ * VB + 20; vb[o] = c[0]; vb[o + 1] = c[1]; vb[o + 2] = c[2]; vb[o + 3] = c[3];
  }
  function curve(base) {                              // the same smooth curve the 2D path draws, sampled twice per segment
    let n = 1, sx = RX[base], sy = RY[base]; CPX[0] = sx; CPY[0] = sy;
    for (let j = 1; j < M - 1; j++) {
      const p = base + j, ex = (RX[p] + RX[p + 1]) / 2, ey = (RY[p] + RY[p + 1]) / 2;
      CPX[n] = (sx + 2 * RX[p] + ex) / 4; CPY[n++] = (sy + 2 * RY[p] + ey) / 4; CPX[n] = ex; CPY[n++] = ey; sx = ex; sy = ey;
    }
    CPX[n] = RX[base + M - 1]; CPY[n++] = RY[base + M - 1];
    return n;
  }
  function normals(n, closed) {                       // mitred normals and tangents along CPX/CPY
    for (let k = 0; k < n; k++) {
      const a = k ? k - 1 : closed ? n - 2 : 0, b = k < n - 1 ? k + 1 : closed ? 1 : n - 1;
      let ax = CPX[k] - CPX[a], ay = CPY[k] - CPY[a], bx = CPX[b] - CPX[k], by = CPY[b] - CPY[k], la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
      if (!la) { ax = bx; ay = by; la = lb; } if (!lb) { bx = ax; by = ay; lb = la; }
      ax /= la || 1; ay /= la || 1; bx /= lb || 1; by /= lb || 1;
      let tx = ax + bx, ty = ay + by; const lt = Math.hypot(tx, ty);
      if (lt < 1e-3) { tx = ax; ty = ay; } else { tx /= lt; ty /= lt; }
      const m = 1 / Math.max(tx * ax + ty * ay, .5);
      TGX[k] = tx; TGY[k] = ty; NX[k] = -ty * m; NY[k] = tx * m;
    }
  }
  function strip(n, hw, c, caps) {                    // one ribbon, joined to the previous one by degenerate triangles
    const h = hw + 1 / dpr, link = nv > 0; let cnt = 0;
    const v = (x, y, qx, qy) => { put(x, y, qx, qy, hw, c); if (!cnt++ && link) put(x, y, qx, qy, hw, c); };
    if (caps) { const x = CPX[0] - TGX[0] * h, y = CPY[0] - TGY[0] * h; v(x + NX[0] * h, y + NY[0] * h, h, h); v(x - NX[0] * h, y - NY[0] * h, h, -h); }
    for (let k = 0; k < n; k++) { v(CPX[k] + NX[k] * h, CPY[k] + NY[k] * h, 0, h); v(CPX[k] - NX[k] * h, CPY[k] - NY[k] * h, 0, -h); }
    if (caps) { const e = n - 1, x = CPX[e] + TGX[e] * h, y = CPY[e] + TGY[e] * h; v(x + NX[e] * h, y + NY[e] * h, h, h); v(x - NX[e] * h, y - NY[e] * h, h, -h); }
    if (nv && nv < VMAX) { vb.copyWithin(nv * VB, (nv - 1) * VB, nv * VB); nv++; }
  }
  function socket(x0, y0, w, h, c) {                  // outline of a rounded rectangle, radius 4, as a closed ribbon starting mid-top
    let n = 0; const add = (x, y) => { CPX[n] = x; CPY[n++] = y; };
    add(x0 + w / 2, y0);
    for (const [cx, cy, a0] of [[x0 + w - 4, y0 + 4, -90], [x0 + w - 4, y0 + h - 4, 0], [x0 + 4, y0 + h - 4, 90], [x0 + 4, y0 + 4, 180]])
      for (let s = 0; s <= 6; s++) { const a = (a0 + s * 15) * Math.PI / 180; add(cx + 4 * Math.cos(a), cy + 4 * Math.sin(a)); }
    add(x0 + w / 2, y0);
    normals(n, true); strip(n, .75, c, false);
  }
  function drawGL(t, paint) {
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    nv = 0;
    if (horA > .01) {                                // dusk behind the horizon: a squashed radial gradient on one quad
      const hy = box.y + box.h * .3;
      gl.useProgram(dp); gl.uniform2f(du.view, vw, vh); gl.uniform4f(du.d, box.x + box.w / 2, hy, Math.max(box.w * .55, 200), .2 * horA);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    paint();
    if (sockA > .02) {
      const c = [205, 168, 102, Math.round(.9 * sockA * 255)];
      for (let g = 0; g < 6; g++) { const x = sockEnd(g, box), y = sockY(g, box), r = Math.max(8, box.h * .05); socket(x - 3, y - r, r * 1.5, r * 2, c); }
    }
    if (!nv) return;
    gl.useProgram(sp); gl.uniform2f(su.view, vw, vh); gl.uniform1f(su.dpr, dpr);
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, vb, 0, nv * VB);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, nv); gl.bindVertexArray(null);
  }

  function draw(t) {
    if (gl) { if (gl.isContextLost()) return; drawGL(t, strings); } else { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, vw, vh); dusk2d(); strings(); sockets2d(); }
    function strings() {
      if (!gl) ctx.lineCap = ctx.lineJoin = 'round';
      for (let i = 0; i < T; i++) {
        const base = i * M, amb = i >= N, e = Math.min(1, energy[i]);
        const sway = calm ? 0 : (amb ? 7 : 4.5) * (.6 + hash(i) * .8), sf = .55 + hash(i + 9) * .5, sp = i * .45;
        for (let j = 0; j < M; j++) {
          const p = base + j, a = Math.max(0, j - 1), b = Math.min(M - 1, j + 1);
          let dx = X[base + b] - X[base + a], dy = Y[base + b] - Y[base + a]; const l = Math.sqrt(dx * dx + dy * dy) || 1; dx /= l; dy /= l;
          const s = sway * Math.sin(t * sf + sp + UM[j] * 7) * SU[j];
          const w = W[p] + s;
          RX[p] = X[p] - dy * w; RY[p] = Y[p] + dx * w;
        }
        const gold = i % 5 === 0 || hl[i] > .05, mixg = gold ? Math.max(hl[i], .55) : 0;
        const c = CREAM.map((v, n) => Math.round(v + (GOLD[n] - v) * Math.max(mixg, e * .6)));
        const al = amb ? .1 + e * .3 : clamp(.34 + hash(i + 2) * .3 + hl[i] * .35 + e * .3, 0, 1);
        const lw = (amb ? 1 : 1.15) + hl[i] * .9 + e * 1.2, glow = e > .2 || hl[i] > .4, ga = .05 + .1 * Math.max(e, hl[i]);
        if (gl) {
          const n = curve(base); normals(n, false);
          if (glow) strip(n, lw * 2.5, [c[0], c[1], c[2], Math.round(ga * 255)], true);
          strip(n, lw / 2, [c[0], c[1], c[2], Math.round(al * 255)], true);
          continue;
        }
        path(base);
        if (glow) { ctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${ga})`; ctx.lineWidth = lw * 5; ctx.stroke(); }
        ctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${al})`; ctx.lineWidth = lw; ctx.stroke();
      }
    }
  }
  function dusk2d() {
    if (horA > .01) {                                // dusk behind the horizon
      const hy = box.y + box.h * .3, g = ctx.createRadialGradient(box.x + box.w / 2, hy, 0, box.x + box.w / 2, hy, Math.max(box.w * .55, 200));
      g.addColorStop(0, `rgba(205,168,102,${.2 * horA})`); g.addColorStop(1, 'rgba(205,168,102,0)');
      ctx.save(); ctx.translate(0, hy); ctx.scale(1, .22); ctx.translate(0, -hy); ctx.fillStyle = g; ctx.fillRect(0, hy - 900, vw, 1800); ctx.restore();
    }
  }
  function sockets2d() {
    if (sockA > .02) {                               // the sockets the lines plug into
      ctx.strokeStyle = `rgba(205,168,102,${.9 * sockA})`; ctx.lineWidth = 1.5;
      for (let g = 0; g < 6; g++) {
        const x = sockEnd(g, box), y = sockY(g, box), r = Math.max(8, box.h * .05);
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 3, y - r, r * 1.5, r * 2, 4) : ctx.rect(x - 3, y - r, r * 1.5, r * 2); ctx.stroke();
      }
    }
  }
  function path(base) {
    ctx.beginPath(); ctx.moveTo(RX[base], RY[base]);
    for (let j = 1; j < M - 1; j++) { const p = base + j; ctx.quadraticCurveTo(RX[p], RY[p], (RX[p] + RX[p + 1]) / 2, (RY[p] + RY[p + 1]) / 2); }
    ctx.lineTo(RX[base + M - 1], RY[base + M - 1]);
  }

  function request() { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); }
  addEventListener('resize', resize);
  addEventListener('scroll', () => { if (!calm) { const d = scrollY - lastScroll; for (let i = 0; i < N; i++) energy[i] = Math.min(1.4, energy[i] + Math.abs(d) / 900); } lastScroll = scrollY; request(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = 0; request(); } });
  addEventListener('motionchange', e => { calm = e.detail ? !!e.detail.calm : root.classList.contains('calm'); last = 0; request(); });
  addEventListener('pageshow', request);
  window.__strings = { shape: () => current, pluck, hl, energy };      // read-only hooks for tests
  resize();
})();
