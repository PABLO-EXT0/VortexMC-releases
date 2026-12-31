// The swarm: tens of thousands of little pieces that gather into planets and into the apps' screens.
// main.js says what to show with show(); everything here is about how the pieces get there and how they react.
//
// Sizes: main.js speaks in CSS pixels. In here the window is 2 units high, with 0,0 in the middle.
import { APPS, HOME_TINT } from './apps.js?v=d5d97b2a92';
import { GL, clamp, damp, linear, mix } from './gl.js?v=d5d97b2a92';
import { EYE, TW, programs } from './shaders.js?v=d5d97b2a92';
import { RADIUS, TURN, blocks, eul, gen, genAll } from './planets.js?v=d5d97b2a92';
import { SHAPES, sample } from './shapes.js?v=d5d97b2a92';

const MOST = 16; // planets the shaders have room for (they keep one spare)
const kinds = APPS.slice(0, MOST).map(a => a.planet || a.id).map(k => (RADIUS[k] ? k : 'plain'));
const tints = Object.fromEntries([['home', HOME_TINT], ...APPS.map(a => [a.id, a.tint])].map(([id, t]) => [id, t.map(linear)]));

export class Swarm {
  // stacked: a tall window (phones), which gets fewer pieces, in a taller grid.
  constructor(canvas, { stacked, calm, onTouch, onSlow, map = false }) {
    Object.assign(this, { canvas, calm, onTouch, onSlow, map });
    [this.cols, this.rows] = stacked ? [140, 300] : [320, 200];
    this.stacked = stacked;
    this.count = this.cols * this.rows;
    this.pointer = { x: 0, y: 0, on: false, down: false, mouse: false, pull: 0 };
    this.focus = -1; // the planet whose name has the keyboard's focus
    this.hover = -1;
    this.held = -1; // the planet a finger is resting on
    this.peeked = { i: -1, until: 0 }; // the planet that was tapped to see what it does
    this.sharp = 1; // goes down on a computer that can't keep up
    this.now = 0;
    this.shapes = new Map(); this.pictures = new Map();
    this.setup();
    this.resize();
  }

  setup() {
    const gl = (this.gl = new GL(this.canvas, this.map)), code = programs(this.cols, this.rows), th = Math.ceil(this.count / TW), cells = TW * th;
    this.th = th;
    const at = new Float32Array(cells * 4);
    for (let i = 0; i < cells; i++) {
      const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), r = 1.6 + Math.random() * 1.6;
      at.set([Math.sin(b) * Math.cos(a) * r * 1.4, Math.cos(b) * r, Math.sin(b) * Math.sin(a) * r * 0.7 - 0.4, 1], i * 4);
    }
    this.places = gl.pair(TW, th, at);
    this.speeds = gl.pair(TW, th, new Float32Array(cells * 4));
    const p = this.programs = {};
    for (const name of ['speed', 'place', 'set', 'still', 'leave', 'back']) p[name] = gl.program(code[name]);
    p.piece = gl.program(code.piece, code.pieceShape);
    p.turning = gl.program(code.piece, code.turningShape);

    this.from = this.to = this.wanted = null;
    this.trip = 0; // how far along the change of shape is; everything has arrived at about 1
    this.burst = this.swirl = this.loose = this.stir = this.press = this.quick = this.left = 0;
    this.last = [0, 0]; this.pull = [0, 0, 0];
    this.tint = tints.home.map(c => [...c]); this.flat = 0; this.home = 1; this.box = [0, 0, 1, 1];
    // Every planet has its own clock, energy and lean, so touching one does not disturb the others.
    this.life = kinds.map((_, i) => ({ clock: i * 7.3, energy: 0, x: 0, y: 0 }));
    // What each planet turns into: how far it has, and which of its models it showed last.
    this.morphs = kinds.map(() => ({ k: 0, shown: -1, since: 0 }));
    this.um = new Float32Array((MOST + 1) * 4); this.mz = new Float32Array((MOST + 1) * 4); this.made = null; this.models = new Map();
    const g = gl.g, model = (Type, inside, type) => ({ data: new Type(cells * 4), tex: gl.texture(TW, th, inside, type, null), type });
    this.model = { Q: model(Float32Array, g.RGBA32F, g.FLOAT), N: model(Float32Array, g.RGBA32F, g.FLOAT), C: model(Uint8Array, g.RGBA8, g.UNSIGNED_BYTE) };
    this.states = new Float32Array((MOST + 1) * 4); this.spins = new Float32Array((MOST + 1) * 9); this.leans = new Float32Array((MOST + 1) * 9);
  }

  /* ---- shapes ---- */
  // Worked out by a worker. A browser that cannot start it does the work here instead.
  work(job) {
    this.jobs ||= new Map();
    const here = () => { const g = job.counts ? genAll(job.kinds, job.counts, job.cols, job.rows) : gen(job.kinds[0], job.cols, job.rows, job.slot); return g; };
    if (this.worker === undefined) {
      try {
        this.worker = new Worker(new URL('./planets.worker.js?v=d5d97b2a92', import.meta.url), { type: 'module' });
        this.worker.onmessage = ({ data }) => { this.jobs.get(data.id)?.done(data); this.jobs.delete(data.id); };
        this.worker.onerror = () => { this.worker = null; for (const j of this.jobs.values()) j.done(j.here()); this.jobs.clear(); };
      } catch { this.worker = null; }
    }
    return new Promise(done => {
      if (!this.worker) return done(here());
      const id = (this.jobId = (this.jobId || 0) + 1);
      this.jobs.set(id, { done, here });
      this.worker.postMessage({ ...job, id });
    });
  }
  // Three textures for a shape: places, directions and colors. null until they are ready.
  shape(key, job) {
    if (!this.shapes.has(key)) {
      this.shapes.set(key, null);
      this.work({ ...job, cols: this.cols, rows: this.rows }).then(({ P, M, K }) => {
        if (this.gone) return;
        const { gl } = this, g = gl.g, n = TW * this.th * 4;
        const full = data => { const a = new data.constructor(n); a.set(data); return a; };
        this.shapes.set(key, { p: gl.texture(TW, this.th, g.RGBA32F, g.FLOAT, full(P)), n: gl.texture(TW, this.th, g.RGBA32F, g.FLOAT, full(M)), c: gl.texture(TW, this.th, g.RGBA8, g.UNSIGNED_BYTE, full(K)) });
        this.wake();
      });
    }
    return this.shapes.get(key);
  }
  shapeOf(form) {
    if (form.type === 'home') return this.shape('home' + form.counts, { kinds, counts: form.counts });
    return this.planet(form.app);
  }
  planet(app) { return this.shape('planet' + app, { kinds: [kinds[app]], slot: app }); }
  picture(src) {
    if (!this.pictures.has(src)) {
      this.pictures.set(src, null);
      const image = new Image();
      image.src = src;
      image.decode().then(() => { if (!this.gone) { this.pictures.set(src, this.gl.picture(image)); this.wake(); } }, () => { });
    }
    return this.pictures.get(src);
  }
  // Pictures and planets that are probably next.
  prepare({ pictures = [], planets = [] }) { this.soon = { pictures: [...pictures], planets: [...planets] }; }

  /* ---- what to show ---- */
  // { key, type: 'home', counts, planets: [{ x, y, r }] }, { key, type: 'planet', app, x, y, r } or { key, type: 'picture', app, src, x, y, w, h }
  show(form) {
    const { W, H } = this, X = x => (x * 2 - W) / H, Y = y => 1 - (y / H) * 2, spots = new Float32Array((MOST + 1) * 4);
    let box = [0, 0, 1, 1];
    if (form.type === 'home') form.planets.slice(0, MOST).forEach((p, i) => spots.set([X(p.x), Y(p.y), 0, (p.r / H) * 2], i * 4));
    else if (form.type === 'planet') {
      const r = (form.r / H) * 2;
      box = [X(form.x), Y(form.y), r, r];
      for (let i = 0; i <= MOST; i++) spots.set([box[0], box[1], 0, r], i * 4);
    } else box = [X(form.x + form.w / 2), Y(form.y + form.h / 2), (form.w / H) * 2, (form.h / H) * 2];
    this.wanted = { ...form, box, spots, picture: +(form.type === 'picture'), home: +(form.type === 'home') };
    if (this.to?.key === form.key) { this.to.box = box; this.to.spots = spots; } // same shape, new window size
    this.wake();
  }
  change() {
    const w = this.wanted;
    if (!w || w.key === this.to?.key || !(w.picture ? this.picture(w.src) : this.shapeOf(w))) return;
    const { gl, programs: p } = this;
    if (!this.to) { // the map is there at once; the other pages gather
      this.from = this.to = w; this.trip = 9; this.canvas.classList.add('on');
      if (this.map) this.firstFrame = this.jump = true; else this.swirl = 0.8;
    }
    else {
      this.from = this.to; this.to = w; this.trip = 0;
      gl.into(this.speeds, p.leave, { t: this.speeds.now.t });
      this.burst = this.map ? 0.18 : w.home ? 0.35 : 1;
      this.swirl = this.map ? 0.55 : w.home ? 1 : this.from.home ? 0.55 : 0;
    }
    if (this.calm) this.jump = true;
  }

  /* ---- the pointer ---- */
  // Which planet is under a point, or -1. The name under a planet counts as the planet.
  pick(x, y) {
    const f = this.wanted;
    if (!f || f.picture) return -1;
    if (!f.home) return Math.hypot(x - f.x, y - f.y) < f.r * 1.05 ? f.app : -1;
    let best = -1, near = 1.1;
    f.planets.forEach((p, i) => { const d = Math.hypot((x - p.x) / p.r, (y - p.y - p.r * 0.18) / (p.r * 1.25)); if (d < near) { near = d; best = i; } });
    return best;
  }
  live(dt, x, y) {
    const f = this.to, p = this.pointer, shown = !f.picture; let on = -1;
    if (shown && p.on && !this.map) on = this.pick(p.x, p.y); // on the map the page says which planet, through focus
    if (shown && on < 0) on = this.focus;
    let mine = on;
    if (f.home && on < 0 && !this.calm && !p.on) { // nobody is touching anything: the planets take turns
      const q = (this.now - 3.4) / 2.6;
      if (q > 0 && q % 1 < 0.62) mine = (Math.floor(q) * 3) % kinds.length;
    }
    if (on !== this.hover) { this.hover = on; this.onTouch?.(on); }
    this.awake = mine;
    kinds.forEach((kind, i) => {
      // the pointer no longer sets off a planet's trick: it turns into what its app does instead
      const a = this.life[i], me = i === mine && i !== on, near = p.on && shown && (f.home ? i === on : i === f.app), [cx, cy, , r] = shown ? f.spots.subarray(i * 4, i * 4 + 4) : [0, 0, 0, 1];
      a.energy = damp(a.energy, +me, me ? 5 : 2.6, dt);
      a.clock += dt * (this.calm ? 0 : 1.15 + a.energy * 1.5);
      a.x = damp(a.x, near ? clamp((x - cx) / r, -1.3, 1.3) * 0.62 : 0, 4, dt);
      a.y = damp(a.y, near ? -clamp((y - cy) / r, -1.3, 1.3) * 0.45 : 0, 4, dt);
      const sway = this.calm ? 0 : 1;
      this.spins.set(eul(...TURN[kind](a.clock)), i * 9);
      this.leans.set(eul(a.y + Math.sin(this.now * 0.5 + i) * 0.09 * sway, a.x + Math.sin(this.now * 0.37 + i * 2) * 0.16 * sway, 0), i * 9);
      this.states.set([a.clock % 4000, a.energy, (1 + a.energy * (f.home ? 0.17 : 0.05)) / RADIUS[kind], 0], i * 4);
    });
    // the map's models keep time when frames come slowly
    this.morph(this.map && !this.calm ? Math.max(dt, Math.min(0.13, this.late || dt)) : dt, on);
  }

  /* ---- what a planet turns into ---- */
  // A planet plays under the mouse or the keyboard's focus, under a resting finger, and for a while after a tap.
  plays(i, on) {
    const mouse = this.pointer.mouse && this.pointer.on;
    return (i === on && (mouse || i === this.focus)) || i === this.held || (i === this.peeked.i && this.now < this.peeked.until);
  }
  peek(i, seconds) { this.peeked = { i, until: this.now + seconds }; this.wake(); }
  morph(dt, on) {
    const f = this.to, layout = f.picture ? null : f.home ? f.key : 'planet ' + f.app;
    // The models are laid out for one arrangement of pieces. Another one waits until they have all gone back.
    if (layout && layout !== this.made && this.morphs.every(m => !m.k)) {
      this.made = layout;
      for (const t of Object.values(this.model)) t.data.fill(0);
    }
    const here = layout !== null && layout === this.made;
    if (here) {
      this.mz.set(f.spots);
      // a planet alone on screen nearly fills it: its model, which is taller than the planet, is drawn a little smaller
      if (!f.home) for (let i = 3; i < this.mz.length; i += 4) this.mz[i] *= 0.84;
    }
    this.morphs.forEach((m, i) => {
      const want = here && this.trip > (this.map ? 0.66 : 0.9) && (f.home || i === f.app) && this.plays(i, on) && !!SHAPES[APPS[i].id];
      if (want && !m.k) { m.shown++; m.since = this.now; this.load(i, m.shown, f); }
      // with motion off it is simply there
      m.k = this.calm ? +want : clamp(m.k + (want ? dt / (this.map ? 0.61 : 0.75) : -dt / (here ? 0.6 : 0.25)));
      this.um.set([m.k, this.calm ? 0.3 : this.now - m.since, 0, 0], i * 4);
    });
  }
  // Writes planet i's next model into the pieces that make up that planet.
  load(i, turn, f) {
    const list = SHAPES[APPS[i].id], which = turn % list.length;
    const block = f.home ? blocks(f.counts, kinds.length, this.cols, this.rows)[i] : { x: 0, y: 0, w: this.cols, h: this.rows };
    const n = block.w * block.h, key = [APPS[i].id, which, n, block.w].join();
    if (!this.models.has(key)) this.models.set(key, sample(list[which], n, 1.2, block.w));
    const made = this.models.get(key), { g } = this.gl;
    for (const [name, t] of Object.entries(this.model)) {
      for (let v = 0; v < block.h; v++) t.data.set(made[name].subarray(v * block.w * 4, (v + 1) * block.w * 4), ((block.y + v) * this.cols + block.x) * 4);
      // which planet a piece belongs to; 0 is left for the pieces that have no model
      if (name === 'N') for (let v = 0; v < block.h; v++) for (let u = 0; u < block.w; u++) t.data[((block.y + v) * this.cols + block.x + u) * 4 + 3] = i + 1;
      g.bindTexture(g.TEXTURE_2D, t.tex);
      g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, TW, this.th, g.RGBA, t.type, t.data);
    }
  }

  /* ---- drawing ---- */
  resize() {
    this.W = this.canvas.clientWidth || innerWidth; this.H = this.canvas.clientHeight || innerHeight;
    const z = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (this.W * this.H))) * this.sharp, w = Math.round(this.W * z), h = Math.round(this.H * z);
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    this.wake();
  }
  wake() {
    this.woke = performance.now();
    if (!this.raf && !this.gone && !this.paused) { this.then = 0; this.raf = requestAnimationFrame(t => this.loop(t)); }
  }
  pause(on) { if (on === !!this.paused) return; this.paused = on; if (!on) this.wake(); }
  loop(t) {
    this.raf = 0;
    if (this.gone || this.paused) return;
    const raw = this.then ? (t - this.then) / 1000 : 1 / 60, dt = clamp(raw, 0.004, 0.05);
    this.then = t; this.late = raw; this.now += dt;
    this.pace(t, raw);
    this.frame(dt);
    // With motion off there is nothing to draw once everything is in place. Otherwise it rests after two quiet minutes.
    if (t - this.woke < (this.calm ? 1600 : 120e3)) this.raf = requestAnimationFrame(q => this.loop(q));
  }
  // Fewer pixels on a computer that can't keep up, and plain pictures on one that can't do this at all.
  pace(t, raw) {
    if (!this.to || document.hidden) return;
    this.began ||= t;
    if (raw < 0.5) this.average = mix(this.average || 0.016, raw, 0.04);
    const least = this.map ? 0.79 : 0.55;
    if (this.average > 0.027 && this.sharp > least && t - (this.eased || this.began) > 1500) { this.sharp = Math.max(least, this.sharp * (this.map ? 0.87 : 0.82)); this.eased = t; this.resize(); }
    const since = t - this.began;
    if (this.onSlow && since > 1500) {
      this.frames = (this.frames || 0) + 1;
      if (since > 5500) { if (this.frames < 32) this.onSlow(); this.onSlow = null; }
    }
  }

  frame(dt, draw = true) {
    this.change();
    if (!this.to) return;
    const { gl, programs: pr, from: A, to: B, pointer: p, calm } = this, { g } = gl, { W, H } = this;
    const x = (p.x * 2 - W) / H, y = 1 - (p.y / H) * 2;

    // While nothing moves, get the next shapes ready, one at a time.
    if (this.soon && this.trip > 1.6 && this.now > (this.nextUp || 0)) {
      this.nextUp = this.now + 0.25;
      const pic = this.soon.pictures.shift();
      if (pic) this.picture(pic); else { const n = this.soon.planets.shift(); if (n !== undefined) this.planet(n); else this.soon = null; }
    }

    this.live(dt, x, y);
    const speed = [(x - this.last[0]) / Math.max(dt, 0.004), (y - this.last[1]) / Math.max(dt, 0.004)];
    this.last = [x, y];
    this.pull = p.on ? [mix(this.pull[0], clamp(speed[0], -9, 9), 0.4), mix(this.pull[1], clamp(speed[1], -9, 9), 0.4), 0] : [0, 0, 0];
    this.press = damp(this.press, +p.on, p.on ? 14 : 5, dt);
    this.quick = damp(this.quick, Math.min(1, Math.hypot(...this.pull) / 5), 6, dt);
    this.loose = damp(this.loose, clamp(this.stir, 0, 0.85), 8, dt); this.stir *= Math.exp(-9 * dt);
    this.burst = Math.max(0, this.burst - dt * 4.5); this.swirl = Math.max(0, this.swirl - dt * 1.15);
    if (calm) this.burst = this.loose = this.swirl = 0;

    const none = { p: null, n: null, c: null }, sa = A.picture ? none : this.shapeOf(A) || none, sb = B.picture ? none : this.shapeOf(B) || none;
    const both = { oP: sa.p, oC: sb.p, nP: sa.n, nC: sb.n, rP: A.box, rC: B.box, fP: [A.picture, A.home, 0], fC: [B.picture, B.home, 0], zP: A.spots, zC: B.spots, st: this.states, B: this.spins, G: this.leans, time: this.now % 600 };
    const reach = this.stacked ? 0.15 : 0.2, held = p.down && p.mouse;
    if (calm || this.firstFrame) { // no flying: the pieces are simply there, and follow the pointer's lean
      gl.into(this.places, pr.set, both);
      this.firstFrame = false;
      if (this.jump) { gl.into(this.speeds, pr.still, {}); this.jump = false; this.trip = 9; }
    } else {
      this.left = Math.min(this.left + dt, 0.05);
      while (this.left >= 1 / 61) {
        this.left -= 1 / 60; this.trip += (this.map ? 1.84 : 1.25) / 60;
        // Only screenshots are pushed about by the pointer: a planet that twitched and came back looked broken.
        const touch = B.picture ? 1 : 0;
        gl.into(this.speeds, pr.speed, {
          tp: this.places.now.t, tv: this.speeds.now.t, ...both, dt: 1 / 60, tr: this.trip,
          pt: [x, y, held ? reach * 2.1 : reach * 0.8 * (1 + this.quick * 0.35), this.press * touch], pv: touch ? this.pull : [0, 0, 0],
          loose: Math.max(this.loose, this.swirl * 0.8), push: (held ? 95 : 7) + this.quick * 14,
          burst: this.burst * 7, swirl: this.swirl * this.swirl * (B.home ? 26 : 15),
        });
        gl.into(this.places, pr.place, { tp: this.places.now.t, tv: this.speeds.now.t, dt: 1 / 60 });
      }
    }

    if (!draw) return;

    if (this.map) { // no background of its own: the page's sky shows through
      g.viewport(0, 0, this.canvas.width, this.canvas.height);
      g.disable(g.BLEND); g.depthMask(true); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST);
    } else {
      // The background leans towards the color of the planet you touch.
      let tint = tints[B.home ? 'home' : APPS[B.app].id];
      if (B.home && this.awake >= 0) { const t = tints[APPS[this.awake].id]; tint = tint.map((c, j) => c.map((v, e) => mix(v, t[j][e], 0.62))); }
      const ease = calm ? 60 : 1;
      this.tint = this.tint.map((c, j) => c.map((v, e) => damp(v, tint[j][e], 3.5 * ease, dt)));
      this.flat = damp(this.flat, B.picture, 4 * ease, dt); this.home = damp(this.home, B.home, 4 * ease, dt);
      this.box = this.box.map((v, k) => damp(v, B.box[k], 5 * ease, dt));

      g.viewport(0, 0, this.canvas.width, this.canvas.height);
      g.disable(g.BLEND); g.disable(g.DEPTH_TEST); g.depthMask(false);
      gl.use(pr.back, { A: this.tint[0], B: this.tint[1], rc: this.box, R: [W, H], m: this.flat, hm: this.home, zS: B.home ? B.spots : A.spots, nz: A.home || B.home ? kinds.length : 0, lit: 1, time: calm ? 0 : this.now % 50, sp: calm ? 0 : Math.max(this.loose, this.trip < 1 ? Math.sin(this.trip * 3.14) : 0) });
      gl.fill();
      g.depthMask(true); g.clear(g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST);
    }
    const near = 0.3, far = 20, view = [(EYE * H) / W, 0, 0, 0, 0, EYE, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (-EYE * (far + near) + 2 * far * near) / (near - far), EYE];
    const turning = this.um.some((v, i) => i % 4 === 0 && v > 0);
    gl.use(turning ? pr.turning : pr.piece, { tp: this.places.now.t, tv: this.speeds.now.t, cP: sa.c, cC: sb.c, ...both, aQ: this.model.Q.tex, aN: this.model.N.tex, aC: this.model.C.tex, um: this.um, mz: this.mz, sP: A.picture && this.picture(A.src), sC: B.picture && this.picture(B.src), VP: view, L: [-0.5, 0.8, 0.75], lit: 1 });
    g.bindVertexArray(gl.none);
    g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, this.count);
  }

  // Moves the clock on without drawing every frame in between (for tests and still pictures).
  skip(seconds) { for (let k = Math.round(seconds * 60); k > 0; k--) { this.now += 1 / 60; this.frame(1 / 60, k === 1); } }

  // Has the shape on screen (almost) formed?
  get settled() { return !!this.to && this.to.key === this.wanted?.key && this.trip > 1.05; }
  destroy() {
    this.gone = true;
    cancelAnimationFrame(this.raf);
    this.worker?.terminate();
    this.canvas.classList.remove('on');
  }
}
