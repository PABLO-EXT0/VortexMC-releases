// The film set for Sleeve: the app's stack of day cards, and what can be done with what is on them.
// Every picture is drawn in code (sleeveworld.js). Returns { group, update }.
import * as THREE from '../vendor/three-0.180/three.module.min.js';
import { DECK, drawPhoto, cardGeometry } from './sleeveworld.js?v=09811e828a';
import { mat, solid, slabGeo, clamp, lerp, approach, smooth } from './kit.js?v=09811e828a';
import { controls } from './sets.js?v=09811e828a';

// The app's own sets of card colours (Deck.kt), in the order of the buttons on the page. Ink is dark or cream.
const SETS = [
  DECK.map(c => c[0]),
  ['#f26b3a', '#7d3a86', '#ffc27a', '#c4354f', '#ffe3c2'],
  ['#2e6b47', '#ede4c3', '#9db54a', '#8f5533', '#e8a93b'],
  ['#2458b8', '#a5dde3', '#0e7c86', '#f4ebd3', '#ff9e7a'],
  ['#f2689a', '#bfe8f5', '#8259d9', '#ffe27c', '#45bfa5'],
  ['#d9cfc0', '#6e6a63', '#bf8d62', '#efe7da', '#5a6b75']
];
const inkOn = hex => {
  const lum = h => { const n = parseInt(h.slice(1), 16), f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(n >> 16) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255); };
  const l = lum(hex), against = o => (Math.max(l, o) + .05) / (Math.min(l, o) + .05);
  return against(lum('#1a1206')) > against(lum('#fff5e0')) ? '#1a1206' : '#fff5e0';
};
const title = (px) => `${px}px "League Gothic", Impact, sans-serif`;

// A card with a picture drawn on it, w by h units. redraw(v) paints it again.
function card(w, h, px, draw, edgeColor, d = .26, r = .55) {
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w);
  const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const face = new THREE.MeshBasicMaterial({ map: t, toneMapped: false, fog: false, transparent: true });
  const edge = mat(new THREE.Color(edgeColor), .5); edge.transparent = true;
  const m = new THREE.Mesh(cardGeometry(THREE, w, h, r, d, 6), [face, edge]); m.castShadow = true;
  m.redraw = v => { x.clearRect(0, 0, c.width, c.height); draw(x, c.width, c.height, v); t.needsUpdate = true; };
  m.fade = k => { m.visible = k > .01; face.opacity = edge.opacity = k; };
  m.edge = edge; m.redraw();
  return m;
}

const DAYS = [['TODAY', 12], ['YESTERDAY', 8], ['SUNDAY', 31], ['FRIDAY', 5], ['MARCH 14', 19], ['MARCH 9', 4]];

export function sleeveSet(low) {
  const group = new THREE.Group(), W = 13.4, H = 6.8;
  const part = () => { const g = new THREE.Group(); group.add(g); return g; };
  let colors = 0;

  /* The stack: every day is a card, each lying over the foot of the one before. */
  const stack = part();
  const days = DAYS.map(([name, count], i) => {
    const m = card(W, H, low ? 640 : 1024, (x, w, h) => {
      const bg = SETS[colors][i % 5], ink = inkOn(bg), u = w / 1024;
      x.fillStyle = bg; x.fillRect(0, 0, w, h);
      x.fillStyle = ink; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.font = title(112 * u); x.fillText(name, 40 * u, 120 * u);
      x.textAlign = 'right'; x.font = title(72 * u); x.fillText(count, w - 44 * u, 112 * u);
      const gap = 14 * u, s = (w - 60 * u - gap * 3) / 4;
      for (let k = 0; k < 8; k++) drawPhoto(x, i * 3 + k * (i % 2 ? 7 : 3), 30 * u + (k % 4) * (s + gap), 156 * u + Math.floor(k / 4) * (s + gap), s, s);
    }, SETS[0][i % 5]);
    stack.add(m); return m;
  });
  // a few loose cards turning behind the stack
  const loose = Array.from({ length: low ? 6 : 10 }, (_, i) => {
    const m = card(2.6, 3.2, 160, (x, w, h) => { x.fillStyle = SETS[colors][i % 5]; x.fillRect(0, 0, w, h); drawPhoto(x, i * 3 + 2, 12, 12, w - 24, h - 48); }, SETS[0][i % 5], .12, .25);
    group.add(m); return m;
  });
  const repaint = () => {
    days.forEach((m, i) => { m.redraw(); m.edge.color.set(SETS[colors][i % 5]); });
    loose.forEach((m, i) => { m.redraw(); m.edge.color.set(SETS[colors][i % 5]); });
  };

  /* Edits are copies: the original stays behind, the edited one lies on top. */
  const edit = part();
  const polaroid = edited => card(9.4, 11.2, low ? 512 : 768, (x, w, h) => {
    const u = w / 768;
    x.fillStyle = edited ? '#fff5e0' : '#f7e0b5'; x.fillRect(0, 0, w, h);
    const ph = h - 190 * u;
    drawPhoto(x, 0, 34 * u, 34 * u, w - 68 * u, ph, 12 * u);
    x.fillStyle = '#1a1206'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = title(96 * u);
    if (!edited) { x.fillText('ORIGINAL', w / 2, h - 80 * u); return; }
    x.save(); x.globalCompositeOperation = 'soft-light'; x.fillStyle = '#ff7a2e'; x.fillRect(34 * u, 34 * u, w - 68 * u, ph); x.restore();
    x.strokeStyle = '#ff9fb9'; x.lineWidth = 18 * u; x.lineCap = x.lineJoin = 'round'; x.beginPath(); // a doodled heart
    const hx = 200 * u, hy = 210 * u, s = 90 * u;
    x.moveTo(hx, hy + s * .8); x.bezierCurveTo(hx - s * 1.5, hy - s * .1, hx - s * .6, hy - s * 1.1, hx, hy - s * .3); x.bezierCurveTo(hx + s * .6, hy - s * 1.1, hx + s * 1.5, hy - s * .1, hx, hy + s * .8); x.stroke();
    x.fillStyle = '#1a1206'; x.fillText('LAST SWIM OF THE DAY', w / 2, h - 80 * u, w - 80 * u);
  }, edited ? '#fff5e0' : '#f7e0b5');
  const before = polaroid(false), after = polaroid(true); edit.add(before, after);

  /* Clean up: left to delete, right to keep. */
  const clean = part();
  const flying = Array.from({ length: 6 }, (_, i) => {
    const m = card(6.6, 8.2, 384, (x, w, h) => { x.fillStyle = DECK[i % 5][0]; x.fillRect(0, 0, w, h); drawPhoto(x, [2, 1, 5, 8, 3, 6][i], 16, 16, w - 32, h - 32); }, DECK[i % 5][0], .2, .4);
    clean.add(m); return m;
  });
  const sign = (word, bg) => { const m = card(5, 2.2, 320, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = inkOn(bg); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = title(110); x.fillText(word, w / 2, h / 2 + 6); }, bg, .3, .6); clean.add(m); return m; };
  const del = sign('DELETE', '#ff9fb9'), keep = sign('KEEP', '#0f6f6c');

  /* The locked album: a sleeve the cards slide into. */
  const lock = part();
  const held = [0, 1, 2].map(i => {
    const m = card(7.4, 8.6, 384, (x, w, h) => { x.fillStyle = DECK[[0, 3, 4][i]][0]; x.fillRect(0, 0, w, h); drawPhoto(x, [4, 2, 9][i], 16, 16, w - 32, h * .72); }, DECK[[0, 3, 4][i]][0], .2, .4);
    lock.add(m); return m;
  });
  const pocket = solid(slabGeo(11.4, 8, 1.2, .9, .12), mat(0x2b231f, .55)); pocket.position.set(0, 4.2, 1.2); lock.add(pocket);
  const gold = mat(0xf5b52c, .35, .35), body = solid(slabGeo(3, 2.6, .8, .55, .1), gold); body.position.set(0, 3.7, 2.2); lock.add(body);
  const hole = solid(new THREE.CylinderGeometry(.34, .34, .2, 24), mat(0x1a1206, .6), false); hole.rotation.x = Math.PI / 2; hole.position.set(0, 3.85, 2.62); lock.add(hole);
  const shackle = new THREE.Group(); shackle.position.set(-.95, 5, 2.2); lock.add(shackle);
  const bow = solid(new THREE.TorusGeometry(.95, .24, 14, 40, Math.PI), gold); bow.position.set(.95, .55, 0); shackle.add(bow);
  for (const x of [0, 1.9]) { const leg = solid(new THREE.CylinderGeometry(.24, .24, .8, 16), gold); leg.position.set(x, .2, 0); shackle.add(leg); }
  const dots = [0, 1, 2, 3].map(i => { const d = solid(new THREE.SphereGeometry(.26, 16, 12), new THREE.MeshBasicMaterial({ color: '#ff9fb9', toneMapped: false, fog: false }), false); d.position.set((i - 1.5) * .9, 1.4, 2); lock.add(d); return d; });

  /* Making things: a collage, screenshots joined into one, a video. */
  const make = part();
  const collage = card(8.4, 8.4, 512, (x, w, h) => {
    x.fillStyle = '#fff5e0'; x.fillRect(0, 0, w, h);
    drawPhoto(x, 1, 16, 16, w * .6 - 22, h - 32); drawPhoto(x, 3, w * .6 + 6, 16, w * .4 - 22, h / 2 - 22); drawPhoto(x, 9, w * .6 + 6, h / 2 + 6, w * .4 - 22, h / 2 - 22);
  }, '#fff5e0');
  const long = card(4.6, 13.6, 256, (x, w, h) => {
    x.fillStyle = '#f7e0b5'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 11; i++) { const mine = i % 3 === 1; x.fillStyle = mine ? '#0f6f6c' : '#fff5e0'; x.beginPath(); x.roundRect(mine ? w * .28 : w * .08, 20 + i * 66, w * .64, 46 + (i % 2) * 8, 16); x.fill(); x.fillStyle = mine ? '#f7e0b5' : '#6a5a4a'; x.fillRect((mine ? w * .28 : w * .08) + 18, 36 + i * 66, w * (.3 + (i % 4) * .07), 8); }
    x.strokeStyle = '#d9607f'; x.setLineDash([12, 10]); x.lineWidth = 4; for (const y of [h / 3, h * 2 / 3]) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
  }, '#f7e0b5', .26, .4);
  const film = card(8.6, 4.4, 512, (x, w, h) => {
    x.fillStyle = '#161210'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff5e0';
    for (let i = 0; i < 14; i++) { x.fillRect(12 + i * 36, 10, 18, 16); x.fillRect(12 + i * 36, h - 26, 18, 16); }
    [0, 5, 6].forEach((p, i) => drawPhoto(x, p, 14 + i * 164, 40, 156, h - 80, 8));
    x.fillStyle = '#161210b0'; x.beginPath(); x.arc(w / 2, h / 2, 44, 0, 7); x.fill(); x.fillStyle = '#fff5e0'; x.beginPath(); x.moveTo(w / 2 - 14, h / 2 - 22); x.lineTo(w / 2 + 24, h / 2); x.lineTo(w / 2 - 14, h / 2 + 22); x.fill();
  }, '#ff9fb9', .3, .4);
  make.add(collage, long, film);

  const k = { stack: 1, edit: 0, clean: 0, lock: 0, make: 0 };
  let spread = 0, shown = 1, open = 0, font = false, swipe = 0;
  return {
    group,
    update(dt, time, st) {
      const here = st.section.replace('sleeve-', ''), rate = st.still ? 99 : dt, t = st.still ? 0 : time, tall = innerWidth < innerHeight * 1.05;
      if (!font && document.fonts.check('20px "League Gothic"')) { font = true; repaint(); for (const m of [before, after, del, keep]) m.redraw(); }
      if (controls.cards !== colors) { colors = controls.cards; repaint(); }
      const want = here === 'edit' ? 'edit' : here === 'clean' ? 'clean' : here === 'lock' ? 'lock' : here === 'make' ? 'make' : 'stack';
      for (const id in k) k[id] = approach(k[id], id === want ? 1 : 0, 5, rate);
      const rise = (g, v) => { g.visible = v > .02; g.position.y = lerp(-20, 0, smooth(0, 1, v)); };
      rise(stack, k.stack); rise(edit, k.edit); rise(clean, k.clean); rise(lock, k.lock); rise(make, k.make);
      const grow = tall ? 1.36 : 1.08; group.scale.setScalar(grow); group.position.y = 9.2 * (1 - grow); // drawn bigger on a phone

      // the stack opens a little when you are looking at the days
      spread = approach(spread, here === 'days' ? 1 : 0, 4, rate);
      days.forEach((m, i) => {
        m.position.set(Math.sin(i * 2.6) * .35 * (1 + spread), 15.8 - i * lerp(2.45, 2.75, spread) + spread * .7 + Math.sin(t * 1.1 + i * .8) * .08, i * lerp(.34, .7, spread));
        m.rotation.set(-.02, Math.sin(t * .5 + i) * .03 * (1 + spread * 2), (i % 2 ? .04 : -.034) * (1 + spread * .5));
      });
      loose.forEach((m, i) => {
        const a = i / loose.length * Math.PI * 2 + t * .09;
        m.position.set(Math.cos(a) * 12.5, 9.5 + Math.sin(a * 2 + i) * 4.6, -7 + Math.sin(a) * 4);
        m.rotation.set(Math.sin(t * .6 + i) * .2, -a + Math.PI / 2 + i, Math.sin(i * 3) * .3);
        m.fade(k.stack);
      });

      shown = approach(shown, controls.edited ? 1 : 0, 6, rate);
      before.position.set(lerp(0, -1.7, shown), 9.2 + shown * .7, -.5); before.rotation.set(0, lerp(0, .12, shown), lerp(0, .12, shown));
      after.position.set(lerp(7, 1, shown), lerp(5, 8.8, shown) + Math.sin(t * 1.3) * .1, 1); after.rotation.set(0, -.08, lerp(-.4, -.06, shown)); after.fade(clamp(shown * 1.3) * clamp(k.edit * 1.5));

      // one card after another leaves, left and right in turn
      if (!st.still && here === 'clean') swipe += dt * .55;
      const at = st.still ? .3 : swipe, side = tall ? 6.4 : 8.6;
      flying.forEach((m, i) => {
        const p = ((at - i) % flying.length + flying.length) % flying.length; // 0 to 1 it flies, after that it waits its turn
        const go = p < 1 ? smooth(.15, .95, p) : 0, dir = i % 2 ? 1 : -1, wait = p < 1 ? 0 : flying.length - p;
        m.position.set(dir * go * side, 9.6 - go * go * 3 + wait * .12, p < 1 ? 2 : -wait * .45);
        m.rotation.set(0, 0, -dir * go * .45 + (p < 1 ? 0 : Math.sin(i * 4) * .06));
        m.fade(p < 1 ? 1 - smooth(.7, 1, p) : clamp(6 - wait * 1.1));
      });
      const p = at % 1, left = Math.floor(at) % 2 === 0, lit = smooth(.2, .6, p) * (1 - smooth(.8, 1, p));
      del.position.set(-side * .66, 3.4, 3); keep.position.set(side * .66, 3.4, 3); del.rotation.z = .1; keep.rotation.z = -.1;
      del.scale.setScalar(.85 + (left ? lit * .3 : 0)); keep.scale.setScalar(.85 + (left ? 0 : lit * .3));

      open = approach(open, controls.unlocked ? 1 : 0, 5, rate);
      held.forEach((m, i) => {
        const x = (i - 1) * lerp(.55, 4.6, open);
        m.position.set(x, lerp(5.6 + i * .5, 12.6 - Math.abs(i - 1) * .9, open) + Math.sin(t * 1.2 + i) * .1 * open, -.2 + i * .28);
        m.rotation.z = (1 - i) * lerp(.07, .19, open);
      });
      shackle.position.y = 5 + open * .65; shackle.rotation.y = open * 1.1;
      dots.forEach((d, i) => d.scale.setScalar(open > .5 ? .55 : .75 + Math.max(0, Math.sin(t * 2.6 - i * .9)) * .45));

      const n = tall ? .84 : 1;
      make.scale.setScalar(n);
      collage.position.set(-6.2, 11.2 + Math.sin(t) * .15, 0); collage.rotation.set(0, .16, .05);
      long.position.set(1.7, 8.2 + Math.sin(t + 2) * .15, 1); long.rotation.set(0, -.04, -.04);
      film.position.set(tall ? 6.4 : 8.4, 6 + Math.sin(t + 4) * .15, 2.4); film.rotation.set(0, -.2, -.08);
      if (tall) { collage.position.x = -5.2; film.position.set(5.4, 3.4, 3); }
    }
  };
}
