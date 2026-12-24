// Sleeve's world: a near-black planet in a ring of day cards, the colours of the app's "Deck" design.
// No imports, so the map (universe.js), the Orbit page (planets.js) and the Orbit app can all use a copy.
//
//   sleeveWorld(T, { std, glow, low }) -> { g, r, step(t, dt, e), poke() }
//
// T is three.js, std(color, options) makes a standard material, glow(color, size, opacity) a soft sprite.
// e is 0 at rest and 1 at the height of the trick: the deck deals itself out and springs back.

// The card colours the app comes with, each with the ink that reads on it (Deck.kt).
export const DECK = [
  ['#0f6f6c', '#fff5e0'], // teal
  ['#f7e0b5', '#1a1206'], // cream
  ['#2a44d8', '#fff5e0'], // blue
  ['#ff9fb9', '#1a1206'], // pink
  ['#f5b52c', '#1a1206']  // yellow
];

/* ---------- little photos, drawn in code ---------- */
export const PHOTOS = 10;
export function drawPhoto(c, kind, x, y, w, h, r = w * .07) {
  c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); c.translate(x, y);
  const fill = (color, f) => { c.fillStyle = color; c.beginPath(); f(); c.fill(); };
  const sky = (a, b) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h); };
  const dot = (color, cx, cy, rr) => fill(color, () => c.arc(cx * w, cy * h, rr * Math.min(w, h), 0, 7));
  const poly = (color, ...p) => fill(color, () => p.forEach(([a, b], i) => i ? c.lineTo(a * w, b * h) : c.moveTo(a * w, b * h)));
  const oval = (color, cx, cy, rx, ry, turn = 0) => fill(color, () => c.ellipse(cx * w, cy * h, rx * w, ry * h, turn, 0, 7));
  switch (kind % PHOTOS) {
    case 0: // sunset over the sea
      sky('#5a3f8f', '#ffab6b'); dot('#fff0b8', .62, .6, .2);
      poly('#23415f', [0, .64], [1, .64], [1, 1], [0, 1]);
      for (let i = 0; i < 4; i++) poly('#ffc98a', [.52 - i * .03, .7 + i * .07], [.74 + i * .02, .7 + i * .07], [.74 + i * .02, .72 + i * .07], [.52 - i * .03, .72 + i * .07]);
      break;
    case 1: // mountains
      sky('#7cc7e8', '#e6f6fa'); dot('#ffd75e', .78, .22, .11);
      poly('#5b7391', [-.1, 1], [.32, .28], [.72, 1]); poly('#ffffff', [.32, .28], [.23, .44], [.3, .4], [.35, .47], [.41, .44]);
      poly('#3d5876', [.3, 1], [.7, .42], [1.1, 1]); poly('#5f9a4e', [0, .86], [.4, .78], [1, .88], [1, 1], [0, 1]);
      break;
    case 2: // a cat at the window
      sky('#f6d9a8', '#efb987'); poly('#8b5a44', [0, .8], [1, .8], [1, 1], [0, 1]);
      oval('#33261f', .5, .7, .2, .2); dot('#33261f', .5, .42, .17);
      poly('#33261f', [.34, .38], [.36, .18], [.49, .3]); poly('#33261f', [.66, .38], [.64, .18], [.51, .3]);
      dot('#ffd75e', .44, .41, .033); dot('#ffd75e', .57, .41, .033);
      c.strokeStyle = '#33261f'; c.lineWidth = w * .05; c.lineCap = 'round'; c.beginPath(); c.moveTo(w * .66, h * .78); c.quadraticCurveTo(w * .9, h * .72, w * .82, h * .52); c.stroke();
      break;
    case 3: // a flower
      sky('#3f7d4f', '#1f4d37'); poly('#79b36a', [.47, 1], [.49, .5], [.53, .5], [.55, 1]); oval('#79b36a', .66, .75, .14, .06, -.6);
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; oval('#ffb3c8', .5 + Math.cos(a) * .15, .43 + Math.sin(a) * .15, .13, .085, a); }
      dot('#f5b52c', .5, .43, .1);
      break;
    case 4: // a birthday cake
      sky('#2f3d7a', '#59498f'); for (let i = 0; i < 12; i++) dot(DECK[i % 5][0], (i * .37) % 1, (i * .23) % .5, .02);
      poly('#e8e0d2', [.14, .86], [.86, .86], [.86, .92], [.14, .92]); poly('#c6794f', [.22, .58], [.78, .58], [.78, .86], [.22, .86]);
      poly('#ff9fb9', [.22, .52], [.78, .52], [.78, .64], [.66, .7], [.56, .63], [.46, .71], [.34, .63], [.22, .68]);
      poly('#fff5e0', [.48, .34], [.53, .34], [.53, .52], [.48, .52]); oval('#ffd75e', .505, .27, .035, .07);
      break;
    case 5: // a day at the beach
      sky('#8fd3e6', '#cdeef2'); poly('#2e8fb0', [0, .55], [1, .55], [1, .72], [0, .72]); poly('#efd29a', [0, .7], [1, .66], [1, 1], [0, 1]);
      poly('#4a3a2a', [.55, .42], [.58, .42], [.66, .86], [.63, .86]);
      fill('#e8503f', () => c.arc(w * .55, h * .46, w * .27, Math.PI + .12, Math.PI * 2 + .12)); poly('#fff5e0', [.55, .24], [.46, .45], [.62, .47]);
      dot('#f5b52c', .24, .82, .09);
      break;
    case 6: // the city at night
      sky('#0d1030', '#3a2a63'); dot('#f7e9c0', .76, .2, .09);
      [[.02, .5, .2], [.24, .32, .22], [.48, .56, .18], [.68, .42, .3]].forEach(([a, b, d], i) => {
        poly('#141327', [a, b], [a + d, b], [a + d, 1], [a, 1]);
        for (let u = a + .04; u < a + d - .04; u += .07) for (let v = b + .06; v < .95; v += .1) if (Math.sin((u + i) * 91 + v * 57) > -.1) poly('#ffd47a', [u, v], [u + .03, v], [u + .03, v + .045], [u, v + .045]);
      });
      break;
    case 7: // pine forest
      sky('#f2c6a4', '#f9e6c8');
      [[.1, .5, '#4d8a6a'], [.36, .42, '#4d8a6a'], [.64, .5, '#4d8a6a'], [.9, .44, '#4d8a6a'], [.22, .62, '#245240'], [.52, .56, '#245240'], [.78, .64, '#245240']]
        .forEach(([a, b, col]) => { poly(col, [a - .17, 1], [a, b], [a + .17, 1]); });
      break;
    case 8: // balloons
      sky('#79bfe8', '#d8f0f8'); [[.34, .34, '#e8503f'], [.62, .28, '#f5b52c'], [.54, .52, '#2a44d8']].forEach(([a, b, col]) => {
        c.strokeStyle = '#51606a'; c.lineWidth = Math.max(1, w * .008); c.beginPath(); c.moveTo(a * w, b * h + h * .15); c.quadraticCurveTo(w * .46, h * .75, w * .5, h); c.stroke();
        oval(col, a, b, .13, .16); oval('#ffffff80', a - .045, b - .06, .025, .04);
      });
      break;
    default: // lemonade on a table
      sky('#ffd9c4', '#ffb184'); poly('#b35a3c', [0, .74], [1, .74], [1, 1], [0, 1]);
      poly('#fff5e0b0', [.3, .26], [.7, .26], [.64, .8], [.36, .8]); poly('#ffd23f', [.33, .4], [.67, .4], [.63, .77], [.37, .77]);
      dot('#f5e663', .68, .3, .12); dot('#fff7b0', .68, .3, .07); poly('#e8503f', [.5, .08], [.54, .08], [.48, .6], [.45, .6]);
  }
  c.restore();
}

// One day card: the day's name and count in League Gothic, then its photos.
export function drawDay(c, w, h, color, title, count, first = 0) {
  const [bg, ink] = color, u = w / 256;
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.fillStyle = ink; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.font = `${54 * u}px "League Gothic", Impact, sans-serif`;
  c.fillText(title, 16 * u, 58 * u, w - 80 * u);
  c.textAlign = 'right'; c.font = `${36 * u}px "League Gothic", Impact, sans-serif`; c.fillText(count, w - 16 * u, 56 * u);
  const top = 74 * u, gap = 8 * u, side = 14 * u, in_ = w - side * 2, big = (h - top - side) * .58;
  drawPhoto(c, first, side, top, in_, big);
  for (let i = 0; i < 2; i++) drawPhoto(c, first + i * 3 + 1, side + i * (in_ + gap) / 2, top + big + gap, (in_ - gap) / 2, h - top - side - big - gap);
}

// A card with rounded corners. Group 0 is both faces (the picture reads the right way round on each), group 1 the edge.
export function cardGeometry(T, w, h, r, d, seg = 5) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const geo = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: seg });
  geo.translate(0, 0, -d / 2);
  const at = geo.attributes.position, uv = geo.attributes.uv, n = geo.attributes.normal, faces = geo.groups[0];
  for (let i = faces.start; i < faces.start + faces.count; i++) {
    const k = at.getX(i) / w + .5; uv.setXY(i, n.getZ(i) < 0 ? 1 - k : k, at.getY(i) / h + .5);
  }
  return geo;
}

/* ---------- the world ---------- */
const DAYS = [['TODAY', 12], ['YESTERDAY', 8], ['SUNDAY', 31], ['FRIDAY', 5], ['MARCH 14', 19], ['MARCH 9', 4], ['FEB 27', 16], ['FEB 2', 7], ['JAN 18', 23], ['JAN 1', 44]];

export function sleeveWorld(T, { std, glow, low = false }) {
  const g = new T.Group(), body = new T.Group(), R = 1.42;
  g.add(glow('#ff9fb9', 9.2, .42), body);
  const canvas = (w, h, paint) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    const again = () => { x.clearRect(0, 0, w, h); paint(x, w, h); t.needsUpdate = true; };
    again(); document.fonts?.load('40px "League Gothic"').then(again, () => { });
    return t;
  };

  // The planet: the app's near-black, with the outlines of cards pressed into it.
  const ground = canvas(low ? 512 : 1024, low ? 256 : 512, (c, w, h) => {
    c.fillStyle = '#161210'; c.fillRect(0, 0, w, h);
    const u = w / 1024;
    for (let i = 0; i < 46; i++) {
      c.save(); c.translate(((i * .618) % 1) * w, (.08 + ((i * .2763) % .84)) * h); c.rotate(Math.sin(i * 7.1) * .5);
      c.beginPath(); c.roundRect(-44 * u, -30 * u, 88 * u, 60 * u, 10 * u);
      c.fillStyle = i % 9 === 0 ? DECK[i % 5][0] : '#251d19'; c.fill(); c.strokeStyle = '#3a2d27'; c.lineWidth = 3 * u; c.stroke(); c.restore();
    }
  });
  const ball = new T.Mesh(new T.SphereGeometry(R, low ? 32 : 56, low ? 22 : 40), std('#ffffff', { map: ground, emissive: '#ffffff', emissiveMap: ground, emissiveIntensity: .25, roughness: .36, metalness: .18 }));
  body.add(ball);
  // a thin pink edge of air, so the dark ball stands out on a dark sky
  body.add(new T.Mesh(new T.SphereGeometry(R * 1.045, low ? 28 : 48, low ? 18 : 32), std('#000000', { emissive: '#ff9fb9', emissiveIntensity: .75, transparent: true, opacity: .34, side: T.BackSide, depthWrite: false })));

  // The deck.
  const face = (color, title, count, first) => {
    const map = canvas(low ? 192 : 256, low ? 240 : 320, (c, w, h) => drawDay(c, w, h, color, title, count, first));
    return std('#9a9a9a', { map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .42, roughness: .6 });
  };
  const edge = DECK.map(([c]) => std(c, { emissive: c, emissiveIntensity: .3, roughness: .5 }));
  const faces = DAYS.map(([title, count], i) => face(DECK[i % 5], title, count, i));
  const N = low ? 15 : 20, RING = 2.3, W = low ? .9 : .8;
  const geo = cardGeometry(T, W, 1.02, .09, .045, low ? 3 : 5);
  const tilt = new T.Group(); tilt.rotation.set(.4, 0, -.22); g.add(tilt);
  const cards = Array.from({ length: N }, (_, i) => {
    const m = new T.Mesh(geo, [faces[i % faces.length], edge[i % 5]]); m.rotation.order = 'YXZ'; tilt.add(m);
    return { m, k: 0, v: 0 };
  });

  // In front, the three cards of the app's icon, the yellow one with its hills and sun.
  const icon = new T.Group(); body.add(icon); icon.position.set(.05, .42, R + .2);
  const big = cardGeometry(T, 1.1, .92, .12, .06);
  const picture = canvas(256, 214, (c, w, h) => {
    c.fillStyle = '#ffc93a'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1206';
    c.beginPath(); [[.04, .88], [.31, .48], [.5, .72], [.66, .56], [.96, .88]].forEach(([a, b], i) => i ? c.lineTo(a * w, b * h) : c.moveTo(a * w, b * h)); c.fill();
    c.beginPath(); c.arc(w * .74, h * .32, h * .11, 0, 7); c.fill();
  });
  const yellow = std('#8a8a8a', { map: picture, emissive: '#ffffff', emissiveMap: picture, emissiveIntensity: .66, roughness: .55 });
  const pile = [[edge[0], edge[0], .17, -.14, .24], [edge[3], edge[3], -.11, -.07, .12], [yellow, std('#ffc93a', { emissive: '#ffc93a', emissiveIntensity: .3 }), 0, 0, 0]]
    .map(([f, s, roll, back, up]) => { const m = new T.Mesh(big, [f, s]); m.position.set(0, up, back); m.rotation.z = roll; icon.add(m); return { m, roll, up }; });

  let spin = 0, deal = 0, clock = 0;
  return {
    g, r: 2.8,
    poke() { deal = 1.5; },
    step(t, dt, e = 0) {
      const d = Math.min(dt, .05), jump = dt > .5; // dt over half a second means "stand still"
      deal = Math.max(0, deal - d);
      const out = e > .12 || deal > 0;
      clock = out ? clock + d : 0;
      spin += d * (out ? .75 : 0);
      const turn = t * .2 + spin;
      cards.forEach((c, i) => {
        // each card leaves a moment after the one before it, on a soft spring
        const want = out && clock > i * .028 ? 1 : 0;
        if (jump) { c.k = 0; c.v = 0; } else { c.v += ((want - c.k) * 95 - c.v * 9) * d; c.k += c.v * d; }
        const a = i / N * Math.PI * 2 + turn, k = c.k;
        const near = Math.pow(Math.max(0, Math.cos(a)), 14); // the card passing in front lifts, as if leafed through
        const rad = RING + k * (.34 + (i % 2) * .2), y = (i % 2 ? .05 : -.05) + Math.sin(t * 1.4 + i * 1.9) * .035 + near * .2 + k * Math.sin(i * 2.4) * .48;
        c.m.position.set(Math.sin(a) * rad, y, Math.cos(a) * rad);
        c.m.rotation.set(-near * .12 - k * .35, a + .5 * (1 - near * .8) + k * Math.PI * 2, (i % 2 ? .1 : -.1) + k * Math.sin(i * 5) * .5);
      });
      const open = Math.max(0, cards[0].k);
      pile.forEach((p, i) => { p.m.rotation.z = p.roll * (1 + open * 2.6) + Math.sin(t * .9 + i) * .012; p.m.position.y = p.up * (1 + open * 1.6); });
      icon.position.y = .42 + Math.sin(t * 1.1) * .05 + open * .25;
      ball.rotation.y = t * .09;
    }
  };
}
