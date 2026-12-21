// Small building blocks shared by the film sets.
import * as THREE from '../vendor/three-0.180/three.module.min.js';

export const GOLD = 0xe0b04a, BLACK = 0x14120f, BONE = 0xfff4dc;

const loader = new THREE.TextureLoader();
export const pending = [];
export function tex(url, onLoad) {
  pending.push(new Promise(done => {
    loader.load(url, t => { onLoad(t); done(); }, undefined, () => done());
  }));
}

export const mat = (color, rough = .5, metal = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

function roundedShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

// A solid with rounded corners and a small bevel, centred on its own origin.
export function slabGeo(w, h, d, r = .3, bevel = .08, seg = 6) {
  const g = new THREE.ExtrudeGeometry(roundedShape(w - bevel * 2, h - bevel * 2, Math.max(.01, r - bevel)), {
    depth: d - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: seg
  });
  g.translate(0, 0, -(d - bevel * 2) / 2);
  return g;
}

export function solid(geo, material, shadow = true) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}

const clear = m => { m.fog = false; return m; };
export const screens = []; // these skip the fog, so they stay readable, and fade in as a whole instead

// A real screenshot set into a thick black slab.
export function screen(url, w, h, r = .35, rim = .22, depth = .5) {
  const g = new THREE.Group();
  g.add(solid(slabGeo(w + rim * 2, h + rim * 2, depth, r + rim, .07), clear(mat(BLACK, .35))));
  const face = new THREE.ShapeGeometry(roundedShape(w, h, r), 8);
  const uv = face.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + .5, uv.getY(i) / h + .5);
  const m = clear(new THREE.MeshBasicMaterial({ color: 0x1a1a1a, toneMapped: false }));
  tex(url, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.map = t; m.color.set(0xffffff); m.needsUpdate = true; });
  const p = new THREE.Mesh(face, m);
  p.position.z = depth / 2 + .015;
  g.add(p);
  screens.push(g);
  return g;
}
// 0 hides a screen, 1 shows it.
export function fadeScreen(g, k) {
  for (const o of g.children) { o.visible = k > .01; o.material.transparent = k < 1; o.material.opacity = k; }
}

export function iconSlab(url, size, body) {
  const g = new THREE.Group();
  g.add(solid(slabGeo(size, size, size * .24, size * .22, size * .02, 12), mat(body, .32)));
  const m = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, opacity: 0 });
  tex(url, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.map = t; m.opacity = 1; m.needsUpdate = true; });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(size * .96, size * .96), m);
  p.position.z = size * .12 + .02;
  g.add(p);
  return g;
}

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const approach = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));

// Repeatable random numbers, so every visit builds the same set.
export function rng(seed) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}
