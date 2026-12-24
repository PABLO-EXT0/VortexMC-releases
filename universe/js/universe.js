// The hub's worlds, a sky that changes colour, and dust that streaks when you fly.
// Each world is made of the same things as the film set you land on, in the same colours.
export function createUniverse(T) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(50, 1, 0.1, 900);
  scene.fog = new T.Fog(0x0b4450, 14, 70);
  const hemi = new T.HemisphereLight(0xffffff, 0x223344, 1.25);
  const key = new T.DirectionalLight(0xffffff, 3.1);
  const rim = new T.DirectionalLight(0xffffff, 1.3);
  scene.add(hemi, key, key.target, rim, rim.target);

  // ---------- helpers
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const f = t => t * t * (3 - 2 * t), u = f(x - xi), v = f(y - yi), w = f(z - zi), L = (a, b, t) => a + (b - a) * t;
    const h = (a, b, c) => hash(xi + a, yi + b, zi + c);
    return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v), L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w);
  };
  const fbm = (x, y, z) => noise(x, y, z) * .53 + noise(x * 2.1, y * 2.1, z * 2.1) * .28 + noise(x * 4.3, y * 4.3, z * 4.3) * .13 + noise(x * 8.7, y * 8.7, z * 8.7) * .06;
  const fib = (i, n) => { const y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.399963; return new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); };
  const col = h => new T.Color(h);
  const rgb = h => { const n = parseInt(h.slice(1), 16); return new T.Vector3((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
  const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const std = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .55, metalness: .05, ...o });
  const M = new T.Matrix4(), P = new T.Vector3(), S = new T.Vector3(), Q = new T.Quaternion(), C = new T.Color();

  // ---------- sky
  const nw = 512, nh = 256, nd = new Uint8Array(nw * nh * 4);
  for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
    const th = y / (nh - 1) * Math.PI, ph = x / nw * 2 * Math.PI, sx = Math.sin(th) * Math.cos(ph), sy = Math.cos(th), sz = Math.sin(th) * Math.sin(ph);
    const w = fbm(sx * 2 + 9, sy * 2, sz * 2) * 1.6, i = (y * nw + x) * 4;
    nd[i] = fbm(sx * 2.4 + w, sy * 3.4 + w, sz * 2.4 + 5) * 255; nd[i + 1] = fbm(sx * 5 + 40, sy * 7 + w, sz * 5) * 255; nd[i + 3] = 255;
  }
  const ntex = new T.DataTexture(nd, nw, nh); ntex.wrapS = T.RepeatWrapping; ntex.magFilter = ntex.minFilter = T.LinearFilter; ntex.needsUpdate = true;
  const skyU = { a: { value: rgb('#02141d') }, b: { value: rgb('#0b4450') }, n: { value: rgb('#c2506b') }, amt: { value: 1 }, tex: { value: ntex } };
  const sky = new T.Mesh(new T.SphereGeometry(400, 32, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 a,b,n;uniform float amt;uniform sampler2D tex;
      void main(){vec3 v=normalize(d);vec2 uv=vec2(atan(v.z,v.x)/6.2831853,acos(clamp(v.y,-1.,1.))/3.1415927);
      vec4 t=texture2D(tex,uv);float h=smoothstep(-.42,.5,v.y+(t.r-.5)*.35);vec3 c=mix(b,a,h);
      float cl=smoothstep(.42,.78,t.r);float fi=smoothstep(.35,.75,t.g);
      c=mix(c,n,cl*(.25+.55*fi)*amt*(1.-.55*h));
      c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/160.;gl_FragColor=vec4(c,1.);}`
  }));
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

  const sp = [], ss = [];
  for (let i = 0; i < 1500; i++) { const v = fib(Math.floor(rnd() * 90000), 90000).multiplyScalar(300); sp.push(v.x, v.y, v.z); ss.push(Math.pow(rnd(), 5) * 3.2 + 1); }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); sg.setAttribute('s', new T.Float32BufferAttribute(ss, 1));
  const starU = { o: { value: 1 }, px: { value: 1 } };
  const stars = new T.Points(sg, new T.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: starU,
    vertexShader: 'attribute float s;uniform float px;varying float f;void main(){f=min(1.,s/2.6);gl_PointSize=s*px*1.25;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float o;varying float f;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(1.,.96,.9,o*(.35+.6*f)*smoothstep(.5,.15,r));}'
  }));
  stars.renderOrder = -9; stars.frustumCulled = false; scene.add(stars);

  // dust: dots at rest, streaks in flight
  const dn = 460, dp = [], de = [];
  for (let i = 0; i < dn; i++) { const x = rnd() * 36, y = rnd() * 36, z = rnd() * 36; dp.push(x, y, z, x, y, z); de.push(0, 1); }
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.Float32BufferAttribute(dp, 3)); dg.setAttribute('e', new T.Float32BufferAttribute(de, 1));
  const dustU = { cam: { value: new T.Vector3() }, vel: { value: new T.Vector3() }, o: { value: 0 }, c: { value: new T.Vector3(1, 1, 1) } };
  const dust = new T.LineSegments(dg, new T.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: dustU,
    vertexShader: 'attribute float e;uniform vec3 cam,vel;varying float a;void main(){vec3 p=mod(position-cam,36.)-18.;a=(1.-e*.85)*smoothstep(18.,9.,length(p));p+=cam-vel*e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: 'uniform float o;uniform vec3 c;varying float a;void main(){gl_FragColor=vec4(c,o*a);}'
  }));
  dust.frustumCulled = false; scene.add(dust);

  // soft glow behind each world
  const gc = document.createElement('canvas'); gc.width = gc.height = 128; const g2 = gc.getContext('2d'), gr = g2.createRadialGradient(64, 64, 8, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(.45, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 128, 128);
  const gtex = new T.CanvasTexture(gc);
  const glow = (c, s, o) => { const m = new T.Sprite(new T.SpriteMaterial({ map: gtex, color: c, transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending, fog: false })); m.scale.setScalar(s); m.position.z = -1.5; m.renderOrder = -5; return m; };

  // ---------- VortexMC: a block world that rebuilds itself
  function vortex() {
    const g = new T.Group(), body = new T.Group(); g.add(glow('#3fd0be', 9, .34), body);
    const N = 1250, box = new T.BoxGeometry(1, 1, 1), mesh = new T.InstancedMesh(box, std('#ffffff', { roughness: .8 }), N);
    mesh.frustumCulled = false; body.add(mesh);
    const strata = ['#7c2f2b', '#b4492f', '#d9683a', '#ee8f4a', '#c9553a', '#f3b565', '#a63f33', '#e27a3f'];
    const surf = (inside, r, cell, paint, off = [0, 0, 0]) => {
      const out = [];
      for (let x = -r[0]; x <= r[0]; x++) for (let y = -r[1]; y <= r[1]; y++) for (let z = -r[2]; z <= r[2]; z++) {
        if (!inside(x, y, z)) continue;
        if (inside(x + 1, y, z) && inside(x - 1, y, z) && inside(x, y + 1, z) && inside(x, y - 1, z) && inside(x, y, z + 1) && inside(x, y, z - 1)) continue;
        out.push([x * cell + off[0], y * cell + off[1], z * cell + off[2], cell * .97, paint(x, y, z)]);
      }
      return out;
    };
    const R = 9, sea = '#1f8f93', jit = (h, k) => '#' + col(h).offsetHSL(0, 0, (k - .5) * .07).getHexString();
    const F = {
      planet: () => surf((x, y, z) => { const l = Math.hypot(x, y, z); if (l > R + 1.6) return false; const n = fbm(x / 6 + 3, y / 6, z / 6 + 8); return l <= (n > .5 ? R + .9 : R - .3); }, [11, 11, 11], .21,
        (x, y, z) => { const n = fbm(x / 6 + 3, y / 6, z / 6 + 8), k = hash(x, y, z); return n < .44 ? jit(sea, k) : n > .6 ? jit('#ffd27a', k) : jit(strata[(y + 40) % strata.length], k); }),
      crate: () => surf((x, y, z) => Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) <= 6, [6, 6, 6], .24, (x, y, z) => { const e = [x, y, z].filter(v => Math.abs(v) >= 5).length; return jit(e > 1 ? '#5a2c22' : '#e08a45', hash(x, y, z)); }),
      health: () => F.crate().map(b => { const x = b[0] / .24, y = b[1] / .24, z = b[2] / .24, bad = z > 5.5 && Math.abs(x - 2) < 1.5 && Math.abs(y - 1) < 1.5; return bad ? [b[0], b[1], b[2] + .85, b[3], '#ff3b4e'] : [b[0], b[1], b[2], b[3], jit('#2f8f8c', hash(x, y, z))]; }),
      six: () => ['#6fae4a', '#e9dcc0', '#b06fd8', '#4d6a94', '#f58a34', '#e2475f'].flatMap((c, i) => surf((x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < 6 && y < 6 && z < 6, [6, 6, 6], .2, (x, y, z) => jit(y > 3 ? c : '#' + col(c).offsetHSL(0, -.1, -.14).getHexString(), hash(x, y, z + i)), [(i % 3 - 1) * 1.6 - .5, (i < 3 ? .85 : -.85) - .5, -.5])),
      land: () => { const o = []; for (let x = -17; x <= 17; x++) for (let z = -17; z <= 17; z++) { const n = fbm(x / 9 + 2, 4, z / 9 + 1), h = n < .42 ? -1 : Math.round((n - .42) * 22); if (o.length < N) o.push([x * .17, h * .17 - .9, z * .17, .168, n < .42 ? jit(sea, hash(x, 0, z)) : jit(h > 4 ? '#ffd27a' : strata[(h * 2 + 8) % 8], hash(x, 1, z))]); } return o; },
      person: () => {
        const part = (w, h, d, ox, oy, paint) => { const o = []; for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) for (let z = 0; z < d; z++) if (x === 0 || y === 0 || z === 0 || x === w - 1 || y === h - 1 || z === d - 1) o.push([(x - w / 2 + ox + .5) * .115, (y + oy - 15.5) * .115, (z - d / 2 + .5) * .115, .113, paint(x, y, z)]); return o; };
        const j = c => (x, y, z) => jit(c, hash(x, y, z));
        return [...part(8, 8, 8, 0, 24, (x, y, z) => z === 7 && y === 3 && (x === 1 || x === 6) ? '#ffffff' : z === 7 && y === 3 && (x === 2 || x === 5) ? '#ffab2e' : y > 5 || (z < 4 && y > 2) ? jit('#3a2030', hash(x, y, z)) : jit('#d99a6c', hash(x, y, z))),
        ...part(8, 12, 4, 0, 12, j('#ee7a34')), ...part(4, 12, 4, -6, 12, j('#d9632c')), ...part(4, 12, 4, 6, 12, j('#d9632c')), ...part(4, 12, 4, -2, 0, j('#27506b')), ...part(4, 12, 4, 2, 0, j('#2d5b78'))];
      },
      rocket: () => surf((x, y, z) => { const r = Math.hypot(x, z); if (y < -10 || y > 12) return false; if (y > 4) return r <= 4.3 * Math.sqrt((12.5 - y) / 8.5); if (y < -4 && (Math.abs(x) < 1 || Math.abs(z) < 1) && r <= 4 + (-4 - y) * .75) return true; return y > -8 && r <= 4.3; }, [10, 12, 10], .18,
        (x, y, z) => jit(y > 6 ? '#ff5a3c' : y < -4 && Math.hypot(x, z) > 4.4 ? '#ff5a3c' : y === 2 && z > 3 && Math.abs(x) < 2 ? '#2fb5b8' : y === -4 ? '#ffab2e' : '#f6e6cf', hash(x, y, z))),
      swirl: () => { const o = [], pal = ['#ffab2e', '#ff6a3d', '#e2475f', '#8c5bd6', '#2fb5b8', '#6fae4a']; for (let i = 0; i < N; i++) { const arm = i % 3, k = Math.floor(i / 3) / (N / 3), a = k * 7.2 + arm * 2.094, r = .35 + k * 2.4, w = (.08 + k * .34), q = hash(i, 1, 2) - .5, q2 = hash(i, 5, 2) - .5; o.push([Math.cos(a) * r + q * w * 2, Math.sin(a) * r + q2 * w * 2, (hash(i, 9, 1) - .5) * .5 * (1 - k * .5), .1 + .09 * hash(i, 3, 3), pal[Math.floor(k * 5.99)]]); } return o; }
    };
    const cache = {}, shape = n => cache[n] ||= (() => {
      const b = F[n](), p = new Float32Array(N * 3), s = new Float32Array(N), c = new Float32Array(N * 3), ix = b.map((_, i) => i);
      for (let i = ix.length - 1; i > 0; i--) { const j = Math.floor(hash(i, 2, n.length) * (i + 1));[ix[i], ix[j]] = [ix[j], ix[i]]; }
      for (let i = 0; i < N; i++) { const q = b[ix[i]] || [0, 0, 0, 0, '#d9683a']; p.set(q.slice(0, 3), i * 3); s[i] = q[3]; C.set(q[4]); c.set([C.r, C.g, C.b], i * 3); }
      return { p, s, c };
    })();
    const cp = new Float32Array(N * 3), cs = new Float32Array(N), cc = new Float32Array(N * 3);
    let from, to, k = 1, name;
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3);
    const write = () => {
      const m = mesh.instanceMatrix.array;
      for (let i = 0; i < N; i++) {
        const d = i / N * .45, e = ease(Math.min(1, Math.max(0, (k - d) / .55))), a = Math.sin(e * Math.PI) * 1.5, ca = Math.cos(a), sa = Math.sin(a), out = 1 + Math.sin(e * Math.PI) * .55, j = i * 3;
        const x = (from.p[j] + (to.p[j] - from.p[j]) * e) * out, y = from.p[j + 1] + (to.p[j + 1] - from.p[j + 1]) * e, z = (from.p[j + 2] + (to.p[j + 2] - from.p[j + 2]) * e) * out, s = from.s[i] + (to.s[i] - from.s[i]) * e, o = i * 16;
        cp[j] = x * ca - z * sa; cp[j + 1] = y; cp[j + 2] = x * sa + z * ca; cs[i] = s;
        m[o] = m[o + 5] = m[o + 10] = s; m[o + 12] = cp[j]; m[o + 13] = y; m[o + 14] = cp[j + 2]; m[o + 15] = 1;
        for (let q = 0; q < 3; q++) cc[j + q] = mesh.instanceColor.array[j + q] = from.c[j + q] + (to.c[j + q] - from.c[j + q]) * e;
      }
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    };
    const set = (n, now) => { if (n === name) return; from = name ? { p: cp.slice(), s: cs.slice(), c: cc.slice() } : shape(n); to = shape(n); name = n; k = now ? 1 : 0; write(); };
    // the vortex: blocks falling round the world
    const V = 420, ring = new T.InstancedMesh(box, std('#ffffff', { roughness: .7 }), V), rs = new T.Group(); rs.rotation.set(.42, 0, -.28); rs.add(ring); g.add(rs); ring.frustumCulled = false;
    for (let i = 0; i < V; i++) { const q = i / V, a = q * 19 + (i % 2) * Math.PI, r = 2.5 + q * 1.5 + (rnd() - .5) * .3; Q.setFromEuler(new T.Euler(rnd() * 3, rnd() * 3, 0)); M.compose(P.set(Math.cos(a) * r, (rnd() - .5) * .22, Math.sin(a) * r), Q, S.setScalar((.05 + rnd() * .1) * (1.1 - q * .4))); ring.setMatrixAt(i, M); ring.setColorAt(i, C.set(['#7cc55a', '#ecdcb4', '#c06be0', '#7f93b8', '#f2703a', '#ffc93a'][i % 6])); }
    set('planet', true); let rv = 1;
    return { g, set, spin(t, dt, still) {
      if (k < 1) { k = still ? 1 : Math.min(1, k + dt / 1.5); write(); }
      const free = name === 'planet', want = name === 'planet' || name === 'swirl' ? 1 : 0; rv += (want - rv) * (still ? 1 : Math.min(1, dt * 3)); rs.scale.setScalar(.001 + rv);
      ring.rotation.y = -t * .22; mesh.rotation.y = free ? t * .12 : name === 'swirl' ? 0 : Math.sin(t * .35) * .22; mesh.rotation.z = name === 'swirl' ? -t * .15 : 0;
    } };
  }

  // ---------- VidSize: loose frames that pack down around a play button
  function vidsize() {
    const g = new T.Group(), body = new T.Group(); g.add(glow('#ffc24a', 9, .32), body);
    const N = 1050, geo = new T.BoxGeometry(.2, .1125, .03), mesh = new T.InstancedMesh(geo, std('#ffffff', { roughness: .32, metalness: .25 }), N);
    mesh.frustumCulled = false; const t0 = [], up = new T.Vector3(0, 0, 1);
    const tones = { image(d, i) { const n = fbm(d.x * 2 + 4, d.y * 3, d.z * 2), y = d.y + (n - .5) * .9; return y > .62 ? '#1d4a80' : y > .36 ? '#54508a' : y > .16 ? '#c05a55' : y > -.04 ? '#e8663c' : y > -.24 ? '#ffc766' : y > -.46 ? '#b8433a' : y > -.7 ? '#6d2440' : '#2b1230'; } };
    for (let i = 0, k = 0; k < N; i++) { const d = fib(i, 1140); if (d.z > .84) { if (i > 1139) break; continue; } if (i >= 1140) break; Q.setFromUnitVectors(up, d); const q = Q.clone().multiply(new T.Quaternion().setFromAxisAngle(up, Math.atan2(d.x, d.z) * 0)); t0.push({ d, q, r: 1.55 + Math.pow(rnd(), .7) * 1.35, h: rnd(), c: col(tones.image(d, i)) }); k++; }
    mesh.count = t0.length; t0.forEach((o, i) => mesh.setColorAt(i, o.c)); body.add(mesh);
    const tri = new T.Shape(); tri.moveTo(-.42, .62); tri.quadraticCurveTo(-.5, .66, -.5, .54); tri.lineTo(-.5, -.54); tri.quadraticCurveTo(-.5, -.66, -.42, -.62); tri.lineTo(.62, -.07); tri.quadraticCurveTo(.72, 0, .62, .07); tri.closePath();
    const play = new T.Mesh(new T.ExtrudeGeometry(tri, { depth: .22, bevelEnabled: true, bevelSize: .04, bevelThickness: .05, bevelSegments: 3 }), std('#f2c752', { emissive: '#8a5d0c', emissiveIntensity: .55, roughness: .28, metalness: .35 })); play.position.z = .93; play.scale.setScalar(.8); body.add(play);
    const core = new T.Mesh(new T.SphereGeometry(.98, 40, 28), std('#0a0c11', { roughness: .25, metalness: .4 })); body.add(core);
    const wire = (c, o) => new T.Mesh(new T.TorusGeometry(1, .006, 6, 140), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, fog: false }));
    const was = wire('#f3d98b', .55), now = wire('#fff0c2', .95); was.scale.setScalar(3); g.add(was, now);
    let c = .2, goal = null, tint = null, mood = 0, moodGoal = 0; const mc = new T.Color();
    const put = t => { for (let i = 0; i < t0.length; i++) { const o = t0[i], k = Math.min(1, Math.max(0, c * 1.25 - o.h * .25)), e = 1 - (1 - k) * (1 - k), r = o.r + (1.06 + o.h * .05 - o.r) * e; M.compose(P.copy(o.d).multiplyScalar(r), o.q, S.setScalar(.78 - .14 * e + .2 * o.h * (1 - e))); mesh.setMatrixAt(i, M); } mesh.instanceMatrix.needsUpdate = true; };
    const paint = () => { t0.forEach((o, i) => mesh.setColorAt(i, C.copy(o.c).lerp(mc, mood * (.35 + .5 * o.h)))); mesh.instanceColor.needsUpdate = true; };
    put(0);
    return { g, press(v) { goal = v; }, mood(h) { if (h) mc.set(h); moodGoal = h ? 1 : 0; paint(); }, spin(t, dt, still) {
      const want = goal ?? .5 + Math.sin(t * .7) * .48, f = still ? 1 : Math.min(1, dt * 4.5); if (Math.abs(want - c) > .0005) { c += (want - c) * f; put(t); }
      if (Math.abs(moodGoal - mood) > .003) { mood += (moodGoal - mood) * f; paint(); }
      now.scale.setScalar(3 - 1.72 * c); body.rotation.y = Math.sin(t * .4) * .3; body.rotation.x = Math.sin(t * .31) * .12; was.rotation.z = t * .1;
    } };
  }

  // ---------- Ledger: a daylight clock that shows your real local time
  function ledger() {
    const g = new T.Group(); g.add(glow('#fff3da', 8, .4));
    const ball = new T.Mesh(new T.SphereGeometry(1.12, 56, 40), std('#fbf5e9', { roughness: .35 })); g.add(ball);
    const mk = new T.Shape([[-.46, .02], [-.33, .15], [-.12, -.06], [.36, .42], [.49, .29], [-.12, -.32]].map(p => new T.Vector2(...p)));
    const check = new T.Mesh(new T.ExtrudeGeometry(mk, { depth: .16, bevelEnabled: true, bevelSize: .025, bevelThickness: .03, bevelSegments: 2 }), std('#c08a2e', { roughness: .3, metalness: .3 })); check.position.set(0, -.04, 1.02); g.add(check);
    const ticks = new T.InstancedMesh(new T.BoxGeometry(.055, 1, .08), std('#ffffff', { roughness: .4 }), 60);
    for (let i = 0; i < 60; i++) { const a = -i / 60 * 2 * Math.PI, L = i % 5 ? .2 : .36; Q.setFromAxisAngle(P.set(0, 0, 1), a); ticks.setMatrixAt(i, M.compose(P.set(-Math.sin(a) * 1.72, Math.cos(a) * 1.72, 0), Q.clone(), S.set(1, L, 1))); } g.add(ticks);
    const arcs = [[2.12, '#2f5fa8', .72], [2.32, '#c4552f', .46], [2.52, '#4f7d4a', .85]].map(([r, c, f], i) => { const m = new T.Mesh(new T.TorusGeometry(r, .045, 10, 120, f * 2 * Math.PI), std(c, { roughness: .4 })); g.add(m); return m; });
    const moon = new T.Mesh(new T.SphereGeometry(.2, 24, 18), std('#c08a2e', { metalness: .3, roughness: .35 })); g.add(moon); let last = -1;
    return { g, spin(t) {
      const n = new Date(), m = n.getMinutes(); if (m !== last) { last = m; for (let i = 0; i < 60; i++) ticks.setColorAt(i, C.set(i <= m ? '#e0a02a' : '#3b3428')); ticks.instanceColor.needsUpdate = true; }
      const h = -((n.getHours() % 12) + m / 60) / 12 * 2 * Math.PI; moon.position.set(-Math.sin(h) * 2.9, Math.cos(h) * 2.9, 0);
      arcs.forEach((a, i) => a.rotation.z = t * (.1 + i * .05) * (i % 2 ? -1 : 1)); g.children[1].rotation.y = t * .1;
      g.userData.sway = Math.sin(t * .35) * .4;
    } };
  }

  // ---------- Cueform: a world made of equaliser bars (it moves, it makes no sound)
  function cueform() {
    const g = new T.Group(), body = new T.Group(); g.add(glow('#4a66f5', 9.5, .6), body);
    body.add(new T.Mesh(new T.SphereGeometry(1.02, 40, 28), std('#1c2fa6', { roughness: .4 })));
    const N = 640, geo = new T.BoxGeometry(.085, 1, .085); geo.translate(0, .5, 0);
    const mesh = new T.InstancedMesh(geo, std('#ffffff', { roughness: .45, emissive: '#5a1a0c', emissiveIntensity: .28 }), N), b = []; mesh.frustumCulled = false;
    for (let i = 0; i < N; i++) { const d = fib(i, N); b.push([d, new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d)]); mesh.setColorAt(i, C.set(['#e85a4f', '#f08a4b', '#e9b04a', '#f8d583', '#fff1cf'][Math.min(4, Math.floor((d.y + 1) * 2.5))])); } body.add(mesh);
    const pts = []; for (let i = 0; i < 160; i++) { const a = i / 160 * 2 * Math.PI; pts.push(new T.Vector3(Math.cos(a) * 2.55, Math.sin(a * 8) * .17, Math.sin(a) * 2.55)); }
    const wave = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 320, .038, 8, true), std('#ffd59a', { roughness: .3, metalness: .2 })), tilt = new T.Group(); tilt.rotation.set(.38, 0, .3); tilt.add(wave); g.add(tilt);
    const gem = new T.Mesh(new T.OctahedronGeometry(.17), std('#fff0d2', { roughness: .2 })); tilt.add(gem);
    return { g, spin(t) {
      for (let i = 0; i < N; i++) { const d = b[i][0], w = Math.sin(d.y * 7 - t * 2.1) * .5 + Math.sin(d.x * 5 + t * 1.6) * .3 + Math.sin(d.z * 9 + t * 2.7) * .2, h = .16 + Math.pow(Math.max(0, w * .5 + .5), 2.2) * .95; mesh.setMatrixAt(i, M.compose(P.copy(d), b[i][1], S.set(1, h, 1))); } mesh.instanceMatrix.needsUpdate = true;
      body.rotation.y = t * .16; wave.rotation.y = t * .3; const a = t * .5; gem.position.set(Math.cos(a) * 2.55, 0, Math.sin(a) * 2.55); gem.rotation.y = t;
    } };
  }

  // ---------- Grabbit: eight connections pulling pieces down to one spot
  function grabbit() {
    const g = new T.Group(); g.add(glow('#ff9dba', 9, .4)); const body = new T.Group(); body.position.y = -.55; g.add(body);
    const geo = new T.IcosahedronGeometry(1.45, 9), p = geo.attributes.position, cs = [];
    for (let i = 0; i < p.count; i += 3) { let hh = 0; for (let j = 0; j < 3; j++) { P.fromBufferAttribute(p, i + j).normalize(); const pole = Math.max(0, P.y - .8) * 5, n = Math.max(.46, fbm(P.x * 2 + 5, P.y * 2, P.z * 2 + 2)); hh += n / 3; P.multiplyScalar(1.45 + (n - .46) * 1.5 * (1 - Math.min(1, pole))); p.setXYZ(i + j, P.x, P.y, P.z); } C.set(hh < .47 ? '#7d2348' : hh < .55 ? '#d2557f' : hh < .63 ? '#ff9fb9' : '#fff0ea'); for (let j = 0; j < 3; j++) cs.push(C.r, C.g, C.b); }
    geo.setAttribute('color', new T.Float32BufferAttribute(cs, 3)); geo.computeVertexNormals(); const ball = new T.Mesh(geo, std('#ffffff', { vertexColors: true, flatShading: true, roughness: .7 })); body.add(ball);
    const tray = new T.Mesh(new T.TorusGeometry(.62, .09, 12, 60), std('#1d1016', { roughness: .4 })); tray.rotation.x = Math.PI / 2; tray.position.y = 1.42; body.add(tray);
    const s = new T.Shape([[-.17, .75], [.17, .75], [.17, .12], [.46, .12], [0, -.42], [-.46, .12], [-.17, .12]].map(q => new T.Vector2(...q)));
    const ag = new T.ExtrudeGeometry(s, { depth: .22, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }); ag.translate(0, 0, -.11); const arrow = new T.Mesh(ag, std('#efb63f', { emissive: '#7a4d08', emissiveIntensity: .4, roughness: .35 })); body.add(arrow);
    const curves = [], line = std('#5a2038', { emissive: '#ff9fb9', emissiveIntensity: .35 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * Math.PI + .2, c = new T.CubicBezierCurve3(new T.Vector3(Math.cos(a) * 3.3, 1.9 + (i % 3) * .5, Math.sin(a) * 3.3), new T.Vector3(Math.cos(a) * 1.9, 3.1, Math.sin(a) * 1.9), new T.Vector3(Math.cos(a) * .55, 3, Math.sin(a) * .55), new T.Vector3(Math.cos(a) * .42, 1.42, Math.sin(a) * .42)); curves.push(c); body.add(new T.Mesh(new T.TubeGeometry(c, 40, .012, 5), line)); }
    const pk = new T.InstancedMesh(new T.BoxGeometry(.13, .13, .13), std('#efb63f', { emissive: '#8a5a10', emissiveIntensity: .5 }), 64); pk.frustumCulled = false; body.add(pk);
    return { g, spin(t) {
      for (let i = 0; i < 64; i++) { const c = curves[i % 8], k = (t * (.1 + (i % 8) * .008) + i / 64 * 1.0 + (i % 5) * .13) % 1; c.getPoint(k, P); Q.setFromEuler(new T.Euler(t + i, t * .7 + i, 0)); pk.setMatrixAt(i, M.compose(P.clone(), Q, S.setScalar(.5 + .7 * Math.sin(k * Math.PI)))); } pk.instanceMatrix.needsUpdate = true;
      arrow.position.y = 2.15 + Math.sin(t * 1.7) * .13; arrow.rotation.y = Math.sin(t * .5) * .6; ball.rotation.y = t * .1; g.userData.pitch = .16;
    } };
  }

  // ---------- Lastgig: a house on its own small world, red dots leaving and teal ones staying
  function lastgig() {
    const g = new T.Group(); g.add(glow('#ff9d7e', 9, .34)); const body = new T.Group(); body.position.y = -.35; g.add(body);
    const ball = new T.Mesh(new T.SphereGeometry(1.25, 48, 32), std('#7a5266', { roughness: .85 })); ball.position.y = -.55; body.add(ball);
    const wall = new T.Mesh(new T.BoxGeometry(1.5, 1.05, 1.1), std('#fff0d2', { emissive: '#8a6a3a', emissiveIntensity: .25 })); wall.position.y = 1.05; body.add(wall);
    const tri = new T.Shape([new T.Vector2(-1.05, 0), new T.Vector2(1.05, 0), new T.Vector2(0, .8)]);
    const roof = new T.Mesh(new T.ExtrudeGeometry(tri, { depth: 1.3, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), std('#b5403f', { roughness: .5 })); roof.position.set(0, 1.575, -.65); body.add(roof);
    const part = (w, h, x, y, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, .06), m); o.position.set(x, y, .57); body.add(o); };
    part(.34, .64, 0, .86, std('#d8321f')); const win = std('#ffd166', { emissive: '#ffab2e', emissiveIntensity: .8 }); part(.3, .3, -.48, 1.16, win); part(.3, .3, .48, 1.16, win);
    const chim = new T.Mesh(new T.BoxGeometry(.2, .55, .2), std('#7a3b2c')); chim.position.set(-.55, 2.05, 0); body.add(chim);
    const orbit = (c, r, n, tilt, speed) => { const t = new T.Group(), m = new T.InstancedMesh(new T.SphereGeometry(.085, 12, 8), std(c, { emissive: c, emissiveIntensity: .55 }), n); m.frustumCulled = false; t.rotation.set(tilt[0], 0, tilt[1]); t.position.y = .3; t.add(m); g.add(t); return { m, r, n, speed }; };
    const rings = [orbit('#ff5a44', 2.35, 26, [.34, -.3], .34), orbit('#35d3bd', 1.75, 12, [-.22, .28], -.5)];
    return { g, spin(t) {
      for (const o of rings) { for (let i = 0; i < o.n; i++) { const a = i / o.n * 2 * Math.PI + t * o.speed; o.m.setMatrixAt(i, M.compose(P.set(Math.cos(a) * o.r, 0, Math.sin(a) * o.r), Q.identity(), S.setScalar(.7 + .5 * ((i % 4) / 3)))); } o.m.instanceMatrix.needsUpdate = true; }
      body.rotation.y = Math.sin(t * .35) * .5; g.userData.pitch = .1;
    } };
  }

  // ---------- Boxcar: a green world with a toy train going round it
  function boxcar() {
    const g = new T.Group(); g.add(glow('#7fe0f2', 9, .36)); const tilt = new T.Group(); tilt.rotation.set(.46, 0, .22); g.add(tilt);
    const ball = new T.Mesh(new T.SphereGeometry(1.35, 48, 32), std('#7cc34a', { roughness: .8 })); tilt.add(ball);
    const tree = new T.ConeGeometry(.12, .34, 10), green = std('#2f7d4a', { roughness: .8 }), up = new T.Vector3(0, 1, 0);
    for (let i = 0; i < 26; i++) { const d = fib(i, 26), o = new T.Mesh(tree, green); if (Math.abs(d.y) < .2) continue; o.position.copy(d).multiplyScalar(1.45); o.quaternion.setFromUnitVectors(up, d); ball.add(o); }
    const R = 2.2;
    for (const r of [R - .13, R + .13]) { const m = new T.Mesh(new T.TorusGeometry(r, .03, 8, 120), std('#e8f6f8', { roughness: .4 })); m.rotation.x = Math.PI / 2; tilt.add(m); }
    const wheel = new T.CylinderGeometry(.11, .11, .48, 14); wheel.rotateX(Math.PI / 2);
    const cars = ['#e4523b', '#f6b52c', '#f6b52c', '#f6b52c', '#f6b52c'].map((c, i) => {
      const car = new T.Group(), add = (geo, col, x, y) => { const o = new T.Mesh(geo, std(col, { roughness: .45 })); o.position.set(x, y, 0); car.add(o); };
      add(new T.BoxGeometry(.6, .28, .4), c, 0, .3);
      if (i) add(new T.BoxGeometry(.34, .34, .3), ['#2a7391', '#6a48c9', '#ff7fb0', '#fff6e0'][i - 1], 0, .58);
      else { add(new T.BoxGeometry(.24, .34, .42), '#2a7391', -.18, .6); add(new T.CylinderGeometry(.11, .07, .3, 12), '#18303a', .18, .58); }
      add(wheel, '#18303a', -.18, .12); add(wheel, '#18303a', .18, .12); tilt.add(car); return car;
    });
    return { g, spin(t) {
      cars.forEach((c, i) => { const a = t * .45 - i * .33; c.position.set(Math.sin(a) * R, 0, Math.cos(a) * R); c.rotation.y = a; });
      ball.rotation.y = t * .1;
    } };
  }

  // ---------- Orbit: the sun the others circle, ringed like its app icon
  function orbit() {
    const g = new T.Group(), body = new T.Group(); g.add(glow('#ffb52e', 12.5, .5), glow('#fff0c2', 8.6, .45), body);
    const geo = new T.IcosahedronGeometry(3, 24), p = geo.attributes.position, cs = [], a = col('#ffc247'), b = col('#fff3cf');
    for (let i = 0; i < p.count; i++) { P.fromBufferAttribute(p, i).normalize(); C.copy(a).lerp(b, Math.min(1, Math.max(0, (fbm(P.x * 2.6 + 7, P.y * 2.6, P.z * 2.6) - .36) * 3.2))); cs.push(C.r, C.g, C.b); }
    geo.setAttribute('color', new T.Float32BufferAttribute(cs, 3));
    const ball = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })); body.add(ball);
    const tilt = new T.Group(); tilt.rotation.set(.34, 0, -.26); g.add(tilt);
    tilt.add(new T.Mesh(new T.TorusGeometry(4.1, .07, 10, 160), new T.MeshBasicMaterial({ color: '#eef6ee', fog: false })));
    tilt.children[0].rotation.x = Math.PI / 2;
    const moon = new T.Mesh(new T.SphereGeometry(.38, 24, 18), std('#ffb52e', { emissive: '#ffb52e', emissiveIntensity: .7 })); tilt.add(moon);
    return { g, spin(t) { ball.rotation.y = t * .07; moon.position.set(Math.cos(t * .5 + 5.6) * 4.1, 0, Math.sin(t * .5 + 5.6) * 4.1); } };
  }

  const worlds = { orbit: orbit(), vortexmc: vortex(), ledger: ledger(), cueform: cueform(), grabbit: grabbit(), vidsize: vidsize(), lastgig: lastgig(), boxcar: boxcar() };
  for (const w of Object.values(worlds)) { w.at = new T.Group(); w.at.add(w.g); scene.add(w.at); w.hover = 0; w.scale = 1; }

  return { scene, camera, worlds, ntex, sky, stars, dust, skyU, starU, dustU, key, rim, hemi, rgb, ease };
}
