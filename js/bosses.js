/* Candle Crypt — © 2026 Zengrove Games. All rights reserved. Not open source: see LICENSE. */
/* Bosses — what six bosses look like (build 51). The Warden is painted in js/game.js. Uses Look (js/look.js).
   It only paints: it decides nothing and takes no chance numbers. js/game.js says where, how big and in what mood.

     Bosses.draw(ctx, kind, t, o)   at 0,0 in the full size of the boss (R[kind] is its radius); o = { mad, open, ph, flat }
         mad: about to strike, or striking; open 0 to 1: how far the wax over the Eclipse's eye has drawn back;
         ph 1 to 3: the lives of the Hollow Wick; flat: only the body, no light around it (white blink, defeat screen)
     Bosses.parts(ctx, kind)        everything of it that is kept as a ready picture: painted ahead of time, see roomThings()
     Bosses.eyes(kind, t, open)     where its eyes are, [x, y, radius] each: for the glints in the dark and the defeat screen
     Bosses.reach(kind)             how far from the middle it can paint: the size of a canvas that must not cut it

   What does not move is painted once and kept (pic). Legs, smoke, wax, cloth and fire are painted every frame. */
const Bosses = (() => {
  const K = '#17101b', S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2, LR = [-1, 1];
  const R = { brood: 34, wraith: 32, molten: 34, eclipse: 44, moth: 40, devourer: 44 };
  let c;
  // a picture that is kept: the box x0,y0 to x1,y1 around the middle of the boss
  const pic = (key, x0, y0, x1, y1, paint) => {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, on = c;
    const s = Look.sprite('boss' + key, x1 - x0, y1 - y0, g => { c = g; g.translate(-mx, -my); try { paint(); } finally { c = on; } });
    Look.put(c, s, mx, my);
  };
  const path = (p, close = true) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (close) c.closePath(); };
  const poly = (p, f) => { path(p); c.fillStyle = f; c.fill(); };
  const stone = (p, f, w = 5) => { path(p); c.strokeStyle = K; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); c.fillStyle = f; c.fill(); };
  // any shape made of curves: a dark line around it, then the colour
  const shape = (fn, f, w = 5) => { c.lineJoin = c.lineCap = 'round'; c.beginPath(); fn(); if (w) { c.strokeStyle = K; c.lineWidth = w; c.stroke(); } if (f) { c.fillStyle = f; c.fill(); } };
  const oval = (x, y, a, b, f, w = 0) => shape(() => c.ellipse(x, y, a, b, 0, 0, TAU), f, w);
  const box = (x, y, w, h, r) => Look.box(c, x, y, w, h, r);
  const line = (p, col, w) => { path(p, false); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
  const curve = (a, b, d, col, w) => { c.beginPath(); c.moveTo(...a); c.quadraticCurveTo(...b, ...d); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); };
  const glow = (x, y, r, rgb, a = .6) => Look.glow(c, x, y, r, rgb, a);
  const ramp = (g, s) => { s.forEach((v, i) => g.addColorStop(i / (s.length - 1), v)); return g; };
  const lin = (x0, y0, x1, y1, ...s) => ramp(c.createLinearGradient(x0, y0, x1, y1), s);
  const rad = (x, y, r0, r1, ...s) => ramp(c.createRadialGradient(x, y, r0, x, y, r1), s);
  const tear = (x, y, w, h, l = 0) => { c.moveTo(x + l * w, y - h); c.bezierCurveTo(x + w * .5 + l * w * .5, y - h * .5, x + w, y - h * .2, x + w * .86, y + h * .16); c.bezierCurveTo(x + w * .6, y + h * .42, x - w * .6, y + h * .42, x - w * .86, y + h * .16); c.bezierCurveTo(x - w, y - h * .2, x - w * .5 + l * w * .5, y - h * .5, x + l * w, y - h); };
  const fire = (x, y, s, t, a = '#ff8a1e', b = '#ffb12e', d = '#fff3c0') => { const l = S(t * 6 + x) * .22; for (const [f, q] of [[a, 1], [b, .68], [d, .38]]) shape(() => tear(x, y + (1 - q) * 4 * s, 7 * s * q, (16 + S(t * 11 + x) * 1.4) * s * q, l), f, 0); };
  const smoke = (x, y, h, t, a, w) => { for (const [q, o] of [[1, .3], [.55, .6]]) { c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 10 * S(t * 1.6), y - h * .3, x - 12 * S(t * 1.3 + 1), y - h * .62, x + 8 * S(t * 1.1 + 2), y - h); c.strokeStyle = `rgba(196,184,214,${a * o})`; c.lineWidth = w * q; c.lineCap = 'round'; c.stroke(); } };
  // the same moment of a movement that comes round every `n` seconds of its own: 0 to 1
  const turn = v => v - Math.floor(v);

  /* ---------- Brood Mother: a chandelier that walks. Its candles are lit when it is about to charge ---------- */
  const ARMS = [[33, -16, 44, 16], [46, -2, 58, 30], [34, 14, 42, 44]];
  function brood(t, { mad }) {
    pic('chain', -7, -78, 7, -26, () => { for (let k = 0; k < 5; k++) { shape(() => c.ellipse(0, -34 - k * 8, 3.4, 5, k % 2 ? PI / 2 : 0, 0, TAU), null, 4.4); c.strokeStyle = '#8a7a6a'; c.lineWidth = 2; c.stroke(); } });
    for (const s of LR) ARMS.forEach(([kx, ky, fx, fy], i) => {
      const q = S(t * (mad ? 20 : 4) + i * 2 + (s > 0)) * 2.6;
      c.beginPath(); c.moveTo(s * 10, 2); c.bezierCurveTo(s * 20, ky - 20 + q, s * kx, ky - 14 + q, s * kx, ky + 4 + q); c.quadraticCurveTo(s * (kx + 1), fy - 10, s * fx, fy); c.lineCap = 'round';
      for (const [col, w] of [[K, 9.5], ['#6e5646', 5.4], ['#a88a68', 1.8]]) { c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
      const h = 10 + i * 2; c.save(); c.translate(s * kx, ky + q);
      pic('cup' + i, -12, -28, 12, 0, () => { oval(0, -7, 8.4, 3, '#8d7054', 3); shape(() => box(-3.5, -8 - h, 7, h + 2, 2.1), '#e9dabb', 3); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(.98, -7 - h, 2.52, h); line([[0, -8 - h], [.7, -12 - h]], K, 1.6); });
      if (mad) fire(.7, -14 - h, .62, t + i); c.restore();
    });
    pic('bowl' + (mad ? 1 : 0), -34, -36, 34, 44, () => {
      shape(() => { c.moveTo(-9, -30); c.lineTo(9, -30); c.lineTo(13, -18); c.quadraticCurveTo(27, -8, 24, 8); c.quadraticCurveTo(18, 26, 0, 31); c.quadraticCurveTo(-18, 26, -24, 8); c.quadraticCurveTo(-27, -8, -13, -18); c.closePath(); }, lin(-26, 0, 26, 0, '#a5855f', '#71563f', '#463428'), 5.4);
      oval(0, -17, 15, 4.4, '#c0a070', 2.6); line([[-20, -3], [20, -3]], 'rgba(23,16,27,.6)', 2); oval(0, 8, 17.4, 13, K); glow(0, 8, 28, mad ? '255,70,40' : '255,160,60', mad ? .7 : .42);
      for (const [x, y, r] of EYES.brood) oval(x, y, r, r * 1.05, mad ? '#ff5a3a' : '#ffc65a');
      for (const x of [-12, -6, 0, 6, 12]) { const h = 5 + 3 * Math.abs(S(x)); shape(() => { c.moveTo(x - 2.4, 24); c.lineTo(x + 2.4, 24); c.lineTo(x, 30 + h); }, '#efe2c6', 2); } // drops of wax for teeth
    });
  }

  /* ---------- The Wraith: the smoke of a candle that was blown out, behind a mask of its old wax ---------- */
  const float = t => S(t * 1.8) * 4;
  function wraith(t, { mad, flat }) {
    const m = mad ? '255,110,210' : '186,160,240', b = float(t); c.save(); c.translate(0, b); if (!flat) glow(0, 0, 64, m, .24);
    const tail = d => { c.beginPath(); for (let i = 0; i <= 14; i++) { const q = i / 14, x = S(t * 2.1 + q * 5) * q * 15 + d * (1 - q) ** .75 * 20 * S(q * 7 - t * 2); i ? c.lineTo(x, -14 + q * 66) : c.moveTo(x, -14); } };
    const L = [], Q = []; for (let i = 0; i <= 14; i++) { const q = i / 14, x = S(t * 2.1 + q * 5) * q * 15, w = (1 - q) ** .75 * 20 + 1; L.push([x - w, -14 + q * 66]); Q.unshift([x + w, -14 + q * 66]); }
    const p = [...L, ...Q]; shape(() => { c.moveTo(...p[0]); for (let i = 1; i < p.length; i++) { const n = p[(i + 1) % p.length]; c.quadraticCurveTo(...p[i], (p[i][0] + n[0]) / 2, (p[i][1] + n[1]) / 2); } c.closePath(); }, lin(0, -14, 0, 52, '#5d4a8c', '#8670b8', '#c3b0ea'));
    for (const [d, a] of [[-.5, .4], [.25, .3]]) { tail(d); c.strokeStyle = `rgba(236,226,255,${a})`; c.lineWidth = 2.6; c.stroke(); }
    if (!flat) for (let i = 0; i < 7; i++) { const q = turn(t * .5 + i / 7), a = t + i * 2.4; oval(S(a) * (22 + q * 16), 34 - q * 70, 6 * (1 - q) + 1.5, 5 * (1 - q) + 1.2, `rgba(${m},${.3 * (1 - q)})`); }
    for (const s of LR) {
      const w = S(t * 2.2 + s) * 6, hx = s * (mad ? 48 : 38), hy = 12 + w - (mad ? 14 : 0);
      c.beginPath(); c.moveTo(s * 10, -8); c.bezierCurveTo(s * 30, -24 + w, s * 42, -2 - w, hx, hy); c.lineCap = 'round';
      for (const [col, lw] of [[K, 13], ['#6b5794', 8.6], ['rgba(214,196,250,.45)', 2.4]]) { c.strokeStyle = col; c.lineWidth = lw; c.stroke(); }
      for (const a of [-.6, 0, .6]) line([[hx, hy], [hx + s * C(a) * 9, hy + S(a) * 9 + 3]], '#bda8e6', 2.6);
    }
    pic('mask' + (mad ? 1 : 0), -25, -62, 25, 12, () => {
      shape(() => { c.moveTo(-19, -24); c.quadraticCurveTo(-21, -46, 0, -47); c.quadraticCurveTo(21, -46, 19, -24); c.quadraticCurveTo(18, -14, 15, -8); c.quadraticCurveTo(14, 2, 11, -5); c.quadraticCurveTo(8, -7, 6, -2); c.quadraticCurveTo(4, 10, 1, -1); c.quadraticCurveTo(-3, -6, -6, 0); c.quadraticCurveTo(-9, 3, -11, -6); c.quadraticCurveTo(-18, -14, -19, -24); }, lin(-19, 0, 19, 0, '#fff4dc', '#e2d1b0', '#a48f80'));
      for (const s of LR) { shape(() => { c.moveTo(s * 3.4, -22); c.quadraticCurveTo(s * 9, -32, s * 14.6, -27); c.quadraticCurveTo(s * 13, -17, s * 7, -17); c.closePath(); }, '#160c24', 0); glow(s * 8.6, -23, 9, m, .75); oval(s * 8.6, -23, 2.1, 2.8, mad ? '#ff8ade' : '#e6d8ff'); }
      oval(0, -10.6, 3.4, mad ? 5 : 2, '#160c24'); line([[0, -47], [1.4, -53], [4, -55]], K, 3); oval(4.4, -55.4, 2, 2, '#ff6a3a');
    });
    smoke(4.4, -57, 24, t, .6, 5); c.restore();
  }

  /* ---------- Molten Heart: a stone that has split; it opens wide when it is about to shoot at you ---------- */
  const TOP = [[-38, 2], [-36, -14], [-26, -30], [-8, -38], [12, -37], [29, -26], [38, -10], [37, 3], [29, -3], [21, 3], [13, -4], [5, 2], [-4, -4], [-12, 3], [-20, -3], [-29, 4]],
    LOW = [[-37, 1], [-29, -4], [-20, 3], [-12, -3], [-4, 4], [5, -2], [13, 4], [21, -3], [29, 3], [37, -1], [35, 14], [24, 30], [6, 38], [-14, 36], [-30, 25]];
  const vein = (p, hot) => { line(p, '#c4360a', 4.6); line(p, hot ? '#ffd86a' : '#ff9a2a', 2.1); };
  function molten(t, { mad, flat }) {
    const p = .5 + .5 * S(t * (mad ? 10 : 3.4)), g = mad ? 13 : 6 + p * 1.6, hot = p > .5 ? 1 : 0; if (!flat) glow(0, 0, 78, '255,120,40', .46 + .2 * p);
    pic('core', -33, -33, 33, 33, () => oval(0, 0, 29, 29, rad(0, 0, 2, 30, '#fff2b8', '#ffb12e', '#f0580f', '#a8240c'), 5));
    for (const s of LR) { c.save(); c.translate(0, s * g); // the crystals inside, along the edge of each half
      pic('crystal' + s, -40, -16, 40, 16, () => { for (let i = 0; i < 13; i++) { if ((i % 2 ? 1 : -1) !== s) continue; const a = (i - 6) * .24, x = S(a) * 30, l = 11 + i * 7 % 5, tip = [x + S(a) * 3, s * (9 - l)]; poly([[x - 4.4, s * 9], [x + 4.4, s * 9], tip], i % 3 ? '#ff9a2e' : '#ffe08a'); poly([[x, s * 9], [x + 4.4, s * 9], tip], '#e0500f'); } }); c.restore(); }
    pic('stare', -30, -18, 30, 18, () => { for (const s of LR) { glow(s * 11, 0, 15, '255,240,180', .9); shape(() => { c.moveTo(s * 5, 2.6); c.lineTo(s * 18, -4.6); c.lineTo(s * 17, 3.4); c.lineTo(s * 8, 5); }, '#3a0f10', 2); poly([[s * 8, 2.6], [s * 16.6, -2.4], [s * 15.8, 2.6], [s * 9, 4]], '#fffbe0'); } });
    c.save(); c.translate(0, -g); if (mad) c.rotate(-.05);
    pic('lid' + hot, -43, -43, 43, 9, () => { stone(TOP, '#6a4a4c', 6); poly([[-38, 2], [-36, -14], [-26, -30], [-8, -38], [-14, -18], [-26, -6]], '#94706a'); poly([[12, -37], [29, -26], [38, -10], [37, 3], [29, -3], [22, -20]], '#48303a'); poly([[-8, -38], [12, -37], [6, -28], [-6, -27]], '#a98478'); vein([[2, -30], [-2, -20], [6, -12]], hot); vein([[-24, -18], [-18, -10]], hot); });
    c.restore(); c.save(); c.translate(0, g); if (mad) c.rotate(.05);
    pic('shell' + hot, -42, -9, 42, 43, () => { stone(LOW, '#543a40', 6); poly([[-37, 1], [-29, -4], [-22, 14], [-14, 36], [-30, 25]], '#785a5a'); poly([[29, 3], [37, -1], [35, 14], [24, 30], [6, 38], [20, 18]], '#38252f'); vein([[-6, 12], [2, 20], [-2, 30]], hot); vein([[22, 8], [18, 18]], hot); });
    c.restore();
    if (!flat) for (let i = 0; i < 6; i++) { const q = turn(t * (mad ? 1.4 : .7) + i / 6), a = i * 1.05 + .4; oval(C(a) * (30 + q * 26), S(a) * (12 + q * 30) - q * 10, 2.4 * (1 - q) + .6, 2.4 * (1 - q) + .6, '#ffb12e'); }
  }

  /* ---------- The Eclipse: black wax has run over its eye. It draws back like a curtain when the eye opens, the only time a hit counts ---------- */
  const WAX = [[-46, 46], [-34, 50], [-22, 42], [-10, 52], [2, 44], [14, 54], [26, 43], [37, 50], [47, 44]];
  function wax(q, t) {
    c.save(); c.beginPath(); c.arc(0, 0, 47, 0, TAU); c.clip(); const low = i => -46 + (WAX[i][1] + 48) * (1 - q * (.84 - .1 * (i % 3))) + S(t * 2 + i * 1.9) * 1.6 * (1 - (2 * q - 1) ** 2);
    shape(() => { c.moveTo(-52, -60); c.lineTo(52, -60); c.lineTo(52, low(8)); for (let i = 8; i > 0; i--) { const x0 = WAX[i][0], x1 = WAX[i - 1][0], m = (x0 + x1) / 2, up = Math.min(low(i), low(i - 1)) - 9 * (.3 + q); c.quadraticCurveTo(x0 - 1, low(i) + 5, m, up); c.quadraticCurveTo(x1 + 1, low(i - 1) + 5, x1, low(i - 1)); } c.lineTo(-52, low(0)); c.closePath(); }, lin(-46, -20, 46, 20, '#54486a', '#2f2540', '#171020'), 4.6);
    for (const [x, w, h] of [[-30, 6, 34], [-12, 5, 22], [8, 6, 40], [27, 5, 26]]) shape(() => box(x - w / 2, -40, w, h * (1 - q * .72), w / 2), 'rgba(176,158,208,.42)', 0); c.restore();
    c.strokeStyle = K; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 46, 0, TAU); c.stroke();
  }
  function eclipse(t, { open: q = 0, flat }) {
    if (!flat) glow(0, 0, 100, '140,90,255', .5);
    for (const [col, step, k] of [['#9a6cff', 0, 0], ['#6a3fd0', 1, 0], ['#e2d0ff', 0, 1], ['#e2d0ff', 1, 1]]) { // the crown, one path for each colour
      c.beginPath(); for (let i = step; i < 16; i += 2) { const a = i * TAU / 16 + k * .2 + t * .12 - PI / 2, w = k ? 5 : 8 + step * 2, h = k ? 9 + S(t * 6 + i) * 2 : 15 + i % 3 * 4 + S(t * 5 + i * 2) * 3, l = a + (k ? 0 : S(t * 3 + i) * .08), d = w / 44; c.moveTo(C(a - d) * 40, S(a - d) * 40); c.quadraticCurveTo(C(a - d) * (44 + h * .4), S(a - d) * (44 + h * .4), C(l) * (42 + h), S(l) * (42 + h)); c.quadraticCurveTo(C(a + d) * (44 + h * .4), S(a + d) * (44 + h * .4), C(a + d) * 40, S(a + d) * 40); } c.fillStyle = col; c.fill();
    }
    pic('eye', -49, -49, 49, 49, () => { oval(0, 0, 44, 44, rad(0, 0, 4, 46, '#ffc6dd', '#ff5a96', '#8a1f6a', '#2a0a3a'), 6); oval(0, 0, 12.5, 18, '#1c0418'); oval(0, 0, 4, 11, '#ffe3ee'); for (let i = 0; i < 18; i++) { const a = i * TAU / 18; line([[C(a) * 20, S(a) * 22], [C(a) * 33, S(a) * 33]], 'rgba(255,214,232,.45)', 1.8); } });
    if (q < .02) pic('wax0', -50, -50, 50, 50, () => wax(0, 0)); else if (q > .98) pic('wax1', -50, -50, 50, 50, () => wax(1, 0)); else wax(q, t); // it only runs while the eye opens or shuts
    [[-24, 15], [6, 20], [27, 12]].forEach(([x, h], i) => { const y = 38 - Math.abs(x) * .22, b = y + h * (.8 + .2 * S(t * 1.6 + i)); shape(() => { c.moveTo(x - 5, y); c.lineTo(x + 5, y); c.lineTo(x + 4, b); c.arc(x, b, 4, 0, PI); c.closePath(); }, '#2f2540', 3.6); });
    if (q < .3) for (const s of LR) glow(s * 13, 2, 9, '255,90,150', .4); // two dim lights under the wax
  }

  /* ---------- The Moth Queen: her wings are burnt paper, still glowing at the edges ---------- */
  const WING = [[4, -10], [22, -40], [50, -60], [88, -58], [80, -46], [95, -38], [80, -30], [88, -16], [66, -16], [62, 0], [44, -4], [8, 6]], HIND = [[5, 4], [34, 6], [58, 16], [50, 26], [62, 38], [44, 40], [42, 56], [26, 44], [10, 18]];
  function moth(t, { mad, flat }) {
    const f = mad ? 1.08 + .08 * S(t * 36) : .84 + .18 * S(t * 5);
    for (const s of LR) { c.save(); c.scale(s * f, 1); pic('wing' + (mad ? 1 : 0), 0, -74, 111, 62, () => {
      const edge = (p, w) => { line(p, '#ff7a2a', w); line(p, '#ffd86a', w * .39); };
      stone(HIND, '#382c3a'); edge(HIND.slice(2, 8), 3); curve([10, 10], [34, 18], [48, 34], '#1c1420', 2);
      stone(WING, '#4b3c4a'); poly([[4, -10], [22, -40], [50, -60], [60, -38], [30, -16]], '#6a5663'); edge(WING.slice(3, 11), 3.4); for (const [x, y] of [[88, -58], [95, -38], [88, -16], [62, 0]]) glow(x, y, 14, '255,120,40', .7);
      curve([10, -10], [44, -30], [76, -44], '#241a28', 2); curve([10, -6], [44, -18], [76, -26], '#241a28', 2); oval(50, -32, 10.5, 10, '#1a101c'); glow(50, -32, 16, '255,100,40', .6); oval(50, -32, 5, 6, mad ? '#ffd86a' : '#ff8a3a');
    }); c.restore(); }
    pic('queen' + (mad ? 1 : 0), -42, -70, 42, 50, () => {
      shape(() => { c.moveTo(-9, 2); c.quadraticCurveTo(-12, 24, 0, 46); c.quadraticCurveTo(12, 24, 9, 2); }, lin(0, 0, 0, 46, '#5a4656', '#221826'), 4.6); for (const y of [18, 26, 34]) { const d = 8 - (y - 18) * .2; curve([-d, y], [0, y + 4], [d, y], '#ff7a2a', 1.5); }
      for (let i = 0; i < 9; i++) { const a = PI * (.04 + i * .115); oval(C(a) * 14, -6 + S(a) * 9, 6, 7, i % 2 ? '#5e4c5c' : '#4a3a49', 2.6); }
      // a pale mark like a skull on her back
      shape(() => { c.moveTo(-9, -6); c.quadraticCurveTo(-10, -17, 0, -17); c.quadraticCurveTo(10, -17, 9, -6); c.quadraticCurveTo(8, 0, 4, 1); c.lineTo(3.4, 5); c.lineTo(-3.4, 5); c.lineTo(-4, 1); c.quadraticCurveTo(-8, 0, -9, -6); }, '#e9dabb', 2.6); for (const s of LR) oval(s * 4, -7, 2.4, 3, '#241420');
      oval(0, -26, 10, 9, '#3a2c39', 4.4); for (const s of LR) { glow(s * 4.8, -27, 9, '255,120,40', .8); oval(s * 4.8, -27, 2.8, 3.6, mad ? '#fff0b0' : '#ff9a3a'); }
      for (const s of LR) { const p = [[s * 4, -30], [s * 14, -52], [s * 30, -60]]; curve(...p, K, 5.6); curve(...p, '#6a5663', 2.6); for (let i = 2; i < 8; i++) { const q = i / 8, x = s * ((1 - q) ** 2 * 4 + 2 * q * (1 - q) * 14 + q * q * 30), y = -((1 - q) ** 2 * 30 + 2 * q * (1 - q) * 52 + q * q * 60); line([[x, y], [x + s * 2, y - 6]], '#6a5663', 1.6); line([[x, y], [x + s * 5, y + 3]], '#6a5663', 1.6); } }
    });
    if (!flat) for (let i = 0; i < 6; i++) { const q = turn(t * .6 + i / 6); oval(S(i * 2.2 + t) * 60, 40 - q * 70, 1.8 * (1 - q) + .6, 1.8 * (1 - q) + .6, '#ffa040'); }
  }

  /* ---------- The Hollow Wick: a great candle gone out, with a heavy cloak. In its last life its wick burns red ---------- */
  function devourer(t, { ph = 1, flat }) {
    const red = ph === 3 ? 1 : 0, ec = red ? '255,60,70' : '170,130,255'; if (!flat) glow(0, -18, 84, ec, .24);
    const hem = f => { for (let i = 0; i < 9; i++) f(-62 + i * 15.5, i); };
    const robe = () => { shape(() => { c.moveTo(-28, -60); c.bezierCurveTo(-46, -52, -50, -8, -68, 42); c.quadraticCurveTo(0, 58, 68, 42); c.bezierCurveTo(50, -8, 46, -52, 28, -60); c.closePath(); }, lin(-64, 0, 64, 0, '#41344f', '#1c1426', '#2a2036'), 6); hem((x, i) => { const r = 11 + i % 3 * 2; oval(x, 42 + C(i * 2.1) * 3, r, r * .86, i % 2 ? '#2b2139' : '#33283f'); }); };
    pic('husk' + red, -76, -80, 76, 58, () => {
      robe();
      shape(() => { c.moveTo(-30, -66); c.bezierCurveTo(-34, -30, -32, 10, -40, 40); c.quadraticCurveTo(0, 54, 42, 40); c.bezierCurveTo(33, 10, 35, -34, 29, -68); c.quadraticCurveTo(18, -76, 10, -66); c.quadraticCurveTo(0, -58, -8, -70); c.quadraticCurveTo(-20, -80, -30, -66); }, lin(-34, 0, 36, 0, '#54475f', '#2d2338', '#140d1a'), 6);
      for (const [x, y, w, h] of [[-26, -64, 8, 40], [-15, -68, 7, 20], [21, -66, 8, 48], [31, -20, 6, 30]]) shape(() => box(x - w / 2, y, w, h, w / 2), '#66576f', 0);
      shape(() => { c.moveTo(0, -26); c.bezierCurveTo(22, -22, 24, 18, 12, 32); c.quadraticCurveTo(0, 38, -12, 32); c.bezierCurveTo(-24, 18, -22, -22, 0, -26); }, '#050208', 4); glow(0, 6, 32, ec, .7); // the hole where the fire was
    });
    hem((x, i) => { const q = turn(t * .35 + i * .37); if (i !== 3 && i !== 4 && i !== 5) oval(x + S(t + i) * 6, 34 - q * 22, 6 * (1 - q) + 1, 5 * (1 - q) + 1, `rgba(120,104,150,${.4 * (1 - q)})`); });
    fire(0, 16, 1.5 + S(t * 4) * .12, t, red ? '#c2182c' : '#5a34b0', red ? '#ff5a4a' : '#a07aff', '#fff');
    pic('ribs' + red, -30, -60, 30, 30, () => {
      for (const [y, w] of [[-12, 15], [2, 18], [16, 17]]) for (const s of LR) for (const [col, lw] of [[K, 5], ['#6e5e7a', 2.4]]) curve([s * 21, y - 3], [s * w * .7, y - 1], [s * 5, y + 5], col, lw);
      for (const s of LR) { shape(() => { c.moveTo(s * 4, -44); c.lineTo(s * 20, -51); c.lineTo(s * 18, -39); c.lineTo(s * 8, -38); }, '#050208', 2); glow(s * 12, -43, 14, ec, .8); oval(s * 12, -43, 2.6, 2.4, '#fff'); }
    });
    for (const s of LR) { c.save(); c.translate(s * 24, 0); c.scale(1 + S(t * 1.5 + s) * .045, 1); c.translate(-s * 24, 0); // the two halves of the cloak
      pic('cloak' + s, s < 0 ? -72 : 18, -70, s < 0 ? -18 : 72, 54, () => { shape(() => { c.moveTo(s * 23, -61); c.quadraticCurveTo(s * 34, -68, s * 41, -52); c.bezierCurveTo(s * 52, -22, s * 56, 10, s * 66, 42); c.quadraticCurveTo(s * 48, 50, s * 30, 44); c.bezierCurveTo(s * 34, 10, s * 28, -24, s * 23, -61); }, s < 0 ? lin(-64, 0, -20, 0, '#5a4a6c', '#3a2d4a') : lin(20, 0, 64, 0, '#352944', '#1b1326')); curve([s * 38, -44], [s * 46, -4], [s * 54, 40], 'rgba(0,0,0,.35)', 2.6); curve([s * 31, -38], [s * 37, 0], [s * 41, 42], 'rgba(0,0,0,.35)', 2.6); }); c.restore(); }
    for (let i = 0; i < 8; i++) { const x = i < 4 ? -66 + i * 12 : 30 + (i - 4) * 12, r = 8 + i % 3 * 2; oval(x + S(t * 1.2 + i * 2) * 3, 45, r, r * .86, '#2b2139'); }
    pic('clasp' + red, -36, -88, 36, -48, () => { for (const s of LR) { oval(s * 28, -55, 5, 5, '#7a5a34', 3); oval(s * 27, -56, 1.8, 1.8, '#e8c078'); } const W = [[0, -62], [2, -76], [-2, -82]]; line(W, K, 7); line(W, '#4a3a34', 3); oval(-2, -83, 3.2, 3.2, red ? '#ff4d4d' : '#ff6a3a'); });
    if (red) fire(-2, -87, 1.4, t, '#c2182c', '#ff4d4d', '#ffd0c0'); else smoke(-2, -85, 36, t, .7, 10);
  }

  const DRAW = { brood, wraith, molten, eclipse, moth, devourer }, both = (x, y, r) => [[-x, y, r], [x, y, r]];
  const EYES = { brood: [...both(6, 6, 4.2), ...both(12.4, 3, 2.6), ...both(4, 14, 2)], wraith: both(8.6, -23, 2.5), molten: both(12.4, 1, 2.8), eclipse: both(13, 2, 2.6), moth: both(4.8, -27, 3), devourer: both(12, -43, 2.6) };
  const REACH = { moth: 130, devourer: 136, molten: 84, eclipse: 74, wraith: 98, brood: 86 };
  function draw(ctx, kind, t, o) { const old = c; c = ctx; c.save(); try { DRAW[kind](t, o); } finally { c.restore(); c = old; } }
  function parts(ctx, kind) { for (const mad of [false, true]) for (const t of [.2, 1.2]) draw(ctx, kind, t, { mad, open: mad ? 1 : 0, ph: mad ? 3 : 1 }); }
  const eyes = (kind, t, open) => kind === 'eclipse' && open > .3 ? [[0, 0, 4]] : EYES[kind].map(([x, y, r]) => [x, y + (kind === 'wraith' ? float(t) : 0), r]);
  return { R, draw, parts, eyes, reach: kind => REACH[kind] || 0 };
})();
