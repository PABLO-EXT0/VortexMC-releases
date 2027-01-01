/* The twelve islands. Each one is built around the thing its app is about. */
import { T, add, box, lam, halo } from './lib.js?v=c8243f46f4';
import { Vox, fall } from './vox.js?v=c8243f46f4';
const GR = ['#3f7a5f', '#468467', '#386f5a', '#4d8c68'], WD = ['#a5683f', '#96593a', '#b3744a', '#8a5136'], LOG = '#4a332c', WIN = '#ffb347', ST = ['#565a78', '#4b4f6c', '#62668a'];
function house(v, x, y, z, w, h, d, { wall = WD, roof = ['#3a5c94', '#335287', '#4468a3'], trim = '#c98a4e' } = {}) {
  v.box(x - 1, y - 1, z - 1, w + 2, 1, d + 2, ST); v.box(x, y, z, w, h, d, wall); for (const [a, b] of [[x, z], [x + w - 1, z], [x, z + d - 1], [x + w - 1, z + d - 1]]) v.box(a, y, b, 1, h, 1, LOG);
  const half = Math.ceil(w / 2); for (let i = 0; i <= half; i++) { const a = x - 1 + i, b = x + w - i, yy = y + h - 1 + i; if (a > b) break; v.box(a + 1, yy, z, Math.max(0, b - a - 1), 1, d, wall); v.box(a, yy, z - 1, 1, 1, d + 2, roof); v.box(b, yy, z - 1, 1, 1, d + 2, roof); v.set(a, yy, z + d, trim); v.set(b, yy, z + d, trim); v.set(a, yy + 1, z + d, roof[0]); v.set(b, yy + 1, z + d, roof[0]); }
  return v;
}
function windowAt(v, x, y, z, w = 2, h = 2, c = WIN) { v.box(x - 1, y - 1, z, w + 2, h + 2, 1, LOG); v.box(x, y, z, w, h, 1, c, 2.3); v.lamp(x + w / 2, y + h / 2, z + 2, '#ff9a3c', 1.1); }
const meadow = (v, y = 0) => (x, z, d) => { const h = y + (d > .8 && v.r() < .4 ? 1 : 0); return [h, GR]; };
function garden(v, rx, rz, free, n = 60) { for (let i = 0; i < n; i++) { const a = v.r() * 6.28, q = Math.sqrt(v.r()) * .9, x = Math.round(Math.cos(a) * rx * q), z = Math.round(Math.sin(a) * rz * q); if (free(x, z) && !v.has(x, 1, z) && v.has(x, 0, z)) { const k = v.r(); k < .5 ? v.set(x, 1, z, v.pick(['#57986c', '#4c8c62', '#69a773'])) : v.set(x, 1, z, v.pick(['#ff9fb0', '#ffc45e', '#e9e2ff', '#c69bff']), .25); } } }
const make = {
  vortexmc(g) {
    const v = new Vox(11), rv = (z) => Math.round(-5 + Math.sin((z - 3) * .32) * 2.2), isR = (x, z) => Math.abs(x - rv(z)) <= 2 && z > -6, path = (x, z) => z > 3 && Math.abs(x - 5 - Math.sin(z * .5) * 1.2) < 1.6;
    v.land(18, 14, (x, z, d) => isR(x, z) ? [-1, ['#2e86bd', '#3a97cf', '#2b79ad'], .3] : path(x, z) ? [0, ['#c39a6c', '#b48a5f', '#a87e58']] : [z < -7 ? Math.round((-z - 6) * .5) : d > .85 && v.r() < .3 ? 1 : 0, GR], { deep: 15 });
    house(v, 1, 1, -5, 10, 5, 8); v.box(5, 1, 3, 2, 3, 1, '#2b1d22'); v.box(4, 0, 4, 4, 1, 1, ST); windowAt(v, 2, 2, 3, 1, 2); windowAt(v, 9, 2, 3, 1, 2); windowAt(v, 5, 7, 3, 2, 2);
    for (const [y, z] of [[2, -3], [2, 0]]) { v.box(11, y, z, 1, 2, 2, WIN, 2.3); v.lamp(13, y + 1, z + 1, '#ff9a3c', 1.2); }
    v.box(9, 6, -4, 2, 8, 2, ST); for (const [x, z] of [[3, 5], [9, 5], [-1, 7], [-9, 9], [12, 6], [1, 11]]) v.lantern(x, 1, z, 2);
    for (let x = -9; x <= -1; x++) { const y = 1 + (x > -8 && x < -2 ? 1 : 0); v.box(x, y, 5, 1, 1, 3, WD); if (x % 2) for (const z of [4, 8]) v.set(x, y + 1, z, LOG); for (const z of [4, 8]) v.set(x, y + 2, z, '#7c4b34'); }
    v.box(-12, 0, -5, 2, 11, 2, [LOG, '#3c2925']); const pk = ['#f29ac2', '#e07aaa', '#ffb6d3', '#cf6a9e', '#ffc9de'];
    for (const [x, y, z, r] of [[-11, 13, -4, 5.6], [-15, 10, -3, 3.8], [-7, 11, -5, 4.2], [-11, 10, 0, 4], [-10, 16, -6, 3.6]]) { v.ball(x, y, z, r, pk, .16, .72, .3); v.leaves(x, y, z, r, 190, pk, .62, .74); }
    for (let i = 0; i < 40; i++) { const x = -16 + v.r() * 12 | 0, z = -8 + v.r() * 12 | 0; for (let y = 6; y < 12; y++) if (v.has(x, y, z)) { for (let k = 1; k < 2 + v.r() * 9; k++) v.bit(x, y - k * .45, z, .3 + v.r() * .2, pk, .6); break; } }
    v.pine(14, 2, -7, 11); v.pine(9, 3, -10, 13); v.pine(1, 3, -10, 9); v.pine(-4, 2, -9, 10); v.pine(15, 1, 1, 7); v.pine(-15, 1, 5, 6);
    garden(v, 18, 14, (x, z) => !isR(x, z) && !path(x, z) && !(x > -1 && x < 13 && z < 5 && z > -7), 40); v.grow(18, 14, 620, (x, z) => !isR(x, z) && !path(x, z)); for (let i = 0; i < 24; i++) v.bit(.4 + i * .48, 5.6 + Math.sin(i * .9) * .25, 3.9, .22, ['#ffcf74', '#ff9d6a', '#ffe7b0'], 3); v.lamp(12, 4, 11, '#ff9a2e', 1.5);
    for (let y = 0; y < 8; y++) { v.set(10, y + 1, 10, '#26203c'); v.set(15, y + 1, 10, '#26203c'); } for (let x = 10; x < 16; x++) { v.set(x, 8, 10, '#2d2648'); v.set(x, 1, 10, '#2d2648'); } v.box(9, 0, 9, 8, 1, 3, ST);
    g.add(v.mesh());
    const w = fall(4.6, 26, ['#2f7fd6', '#a9e6ff'], 1.1); w.position.set(rv(13), -.4, 14.2); g.add(w); const w2 = fall(4, 22, ['#2a6cc0', '#7fcbff'], .9); w2.position.set(rv(13) - .3, -1, 13.4); g.add(w2);
    const pm = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float t;void main(){vec2 p=floor(u*vec2(16.,24.))/vec2(16.,24.);float r=length(p*vec2(1.,1.35)),a=atan(p.y*1.35,p.x);float s=sin(a*3.+r*26.-t*3.);float q=smoothstep(-.2,.9,s)*(1.-r)+smoothstep(.22,0.,r)*1.3;gl_FragColor=vec4(mix(vec3(.35,.06,.02),vec3(3.2,1.35,.3),q),1.);}' });
    const pt = new T.Mesh(new T.PlaneGeometry(4, 6), pm); pt.position.set(12.5, 5, 10); g.add(pt); const ph = halo('#ff9a2e', 16, .35); ph.position.set(12.5, 5, 11); g.add(ph);
    const smoke = Array.from({ length: 9 }, (_, i) => { const h = halo('#a9a6d8', 3, .1); h.i = i; g.add(h); return h; });
    const petals = new T.InstancedMesh(box(.34, .1, .34), lam('#ffb6d3', { emissive: '#7a2f55' }), 46), m = new T.Object3D(); g.add(petals);
    return (t) => { w.tick(t); w2.tick(t + 9); pm.uniforms.t.value = t; for (const h of smoke) { const k = (t * .11 + h.i / 9) % 1; h.position.set(10 + k * 6 + Math.sin(k * 7 + t) * .6, 14 + k * 11, -3); h.scale.setScalar(2 + k * 7); h.material.opacity = .13 * Math.sin(k * 3.14); }
      for (let i = 0; i < 46; i++) { const k = (t * .05 + i * .618) % 1; m.position.set(-17 + (i * 7.31 % 14) + k * 9 + Math.sin(t + i) * .8, 11 - k * 22, -7 + (i * 3.77 % 12) + Math.cos(t * .8 + i) * .8); m.rotation.set(t + i, t * .7 + i, 0); m.scale.setScalar(Math.min(1, (1 - k) * 5)); m.updateMatrix(); petals.setMatrixAt(i, m.matrix); } petals.instanceMatrix.needsUpdate = true; };
  },
};
export function isle(id) { const g = new T.Group(), tick = make[id](g); g.traverse((o) => { if (o.isSprite) o.raycast = () => {}; }); return { g, tick }; }
