/* Candle Crypt — © 2026 Zengrove Games. All rights reserved. Not open source: see LICENSE. */
/* Foes — what the ten small enemies look like, and the Candle that melts (build 52). Uses Look (js/look.js).
   It only paints: it decides nothing and takes no chance numbers. js/game.js says where, how big and in what mood.

     Foes.draw(ctx, type, t, o)     at 0,0 in the full size of the enemy (R[type] is its radius). type is the name in the game:
         bat Ash Moth · slime Wax Blob · spider Soot Crawler · skull Smoke Puffer · ghost Shade · charger Snuff Beetle ·
         gloom Gloom · snuffer Snuffer · eye Watcher · wisp Cold Wisp
         o = { a, mad, lit, small, flat }   a: the way it looks (or runs, or holds its pole); mad 0 to 1: about to shoot, or charging;
         lit: the Shade stands in the light; small: a drop of a Wax Blob; flat: only the body, no shadow and no light around it
     Foes.eyes(type, t, a)          where its eyes are, [x, y, radius] each: for the glints in the dark
     Foes.candle(ctx, t, o)         the Candle, feet at y 14: o = { wax 0 to 1, out, ax, ay, o, i, lean } (o, i: colours of its flame)
     Foes.smoulder(ctx, x, y, t)    a wick that has just gone out, its tip at x,y: for every hero during a flicker */
const Foes = (() => {
  const K = '#17101b', S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2, LR = [-1, 1];
  const R = { bat: 11, slime: 15, spider: 10, skull: 14, ghost: 13, charger: 13, gloom: 15, snuffer: 13, eye: 13, wisp: 11 };
  let c, flat = false;
  // the same way of painting as js/bosses.js: a dark line around every shape, light from the top left
  const path = (p, close = true) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (close) c.closePath(); };
  const poly = (p, f) => { path(p); c.fillStyle = f; c.fill(); };
  const shape = (fn, f, w = 4) => { c.lineJoin = c.lineCap = 'round'; c.beginPath(); fn(); if (w) { c.strokeStyle = K; c.lineWidth = w; c.stroke(); } if (f) { c.fillStyle = f; c.fill(); } };
  const oval = (x, y, a, b, f, w = 0) => shape(() => c.ellipse(x, y, Math.max(.01, a), Math.max(.01, b), 0, 0, TAU), f, w);
  const line = (p, col, w) => { path(p, false); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
  const bar = (p, col, w, edge) => { line(p, K, edge); line(p, col, w); };
  const curve = (a, b, d, col, w) => { c.beginPath(); c.moveTo(...a); c.quadraticCurveTo(...b, ...d); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); };
  const ramp = (g, s) => { s.forEach((v, i) => g.addColorStop(i / (s.length - 1), v)); return g; };
  const lin = (x0, y0, x1, y1, ...s) => ramp(c.createLinearGradient(x0, y0, x1, y1), s);
  const rad = (x, y, r0, r1, ...s) => ramp(c.createRadialGradient(x, y, r0, x, y, r1), s);
  const tear = (x, y, w, h, l) => { c.moveTo(x + l * w, y - h); c.bezierCurveTo(x + w * .5 + l * w * .5, y - h * .5, x + w, y - h * .2, x + w * .86, y + h * .16); c.bezierCurveTo(x + w * .6, y + h * .42, x - w * .6, y + h * .42, x - w * .86, y + h * .16); c.bezierCurveTo(x - w, y - h * .2, x - w * .5 + l * w * .5, y - h * .5, x + l * w, y - h); };
  const at = (x, y, fn, r = 0) => { c.save(); c.translate(x, y); if (r) c.rotate(r); fn(); c.restore(); };
  const smoke = (x, y, h, t, a, w) => { for (const [q, o] of [[1, .3], [.55, .6]]) { c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 10 * S(t * 1.6), y - h * .3, x - 12 * S(t * 1.3 + 1), y - h * .62, x + 8 * S(t * 1.1 + 2), y - h); c.strokeStyle = `rgba(196,184,214,${a * o})`; c.lineWidth = w * q; c.lineCap = 'round'; c.stroke(); } };
  const glow = (x, y, r, rgb, a) => Look.glow(c, x, y, r, rgb, a);
  const around = (x, y, r, rgb, a) => { if (!flat) glow(x, y, r, rgb, a); }; // light that reaches past the body: not in the white blink
  const shadow = (y, rx, a = .38) => { if (!flat) oval(0, y, rx, rx * .34, `rgba(0,0,0,${a})`); };
  // an eye that glows, and blinks now and then
  const eye = (x, y, rx, ry, col, rgb, t, g) => { const b = (t * .37 + x * .01) % 1 > .965 ? .15 : 1; glow(x, y, Math.max(rx, ry) * 3.2, rgb, g * b); oval(x, y, rx, ry * b, col); };
  const turn = v => v - Math.floor(v); // 0 to 1, over and over

  // how each one bobs: its eyes move with it
  const BOB = { bat: t => S(t * 7) * 1.6, slime: t => -5 * Math.max(0, S(t * 3.2)), skull: t => S(t * 2.4) * 1.6, ghost: t => S(t * 3) * 2.6, snuffer: t => S(t * 7) * 1.3, eye: t => S(t * 2) * 2.4, wisp: t => S(t * 3) * 2 };
  const bob = (k, t) => BOB[k] ? BOB[k](t) : 0;

  const D = {
    /* ---------- Ash Moth ---------- */
    bat(t) {
      shadow(18, 9); const f = Math.abs(S(t * 15));
      at(0, bob('bat', t), () => {
        for (const s of LR) at(s * 2, 0, () => {
          c.scale(s * (.42 + .62 * f), 1);
          shape(() => { c.moveTo(0, 1); c.bezierCurveTo(5, 4, 13, 4, 13, 10); c.bezierCurveTo(11, 15, 3, 11, 0, 5); c.closePath(); }, lin(0, 2, 13, 12, '#8d7c60', '#5b4d40'), 3);
          shape(() => { c.moveTo(0, -2); c.bezierCurveTo(4, -12, 14, -15, 18, -11); c.bezierCurveTo(19, -3, 10, 5, 0, 3); c.closePath(); }, lin(0, -12, 16, 4, '#dccba2', '#9c8764'), 3);
          oval(11.6, -7, 3.6, 3.2, '#5d4a3a'); oval(11.6, -7, 1.7, 1.5, '#ffb35a'); curve([1, -1], [8, -6], [15, -9], 'rgba(80,60,44,.45)', .9);
        });
        oval(0, 2, 4, 8.6, lin(-4, 0, 4, 0, '#a08a68', '#5d4c3a'), 3); for (const q of [1, 4.4, 7.4]) line([[-2.8, q], [2.8, q]], 'rgba(40,26,20,.5)', 1);
        oval(0, -6.4, 4.6, 4, '#c3b08a', 2.6);
        for (const s of LR) { for (const [col, w] of [[K, 2.6], ['#dccba2', 1.1]]) curve([s * 1.4, -9.4], [s * 4, -15], [s * 8, -15.4], col, w); eye(s * 2.1, -6.6, 1.5, 1.7, '#ff5a4a', '255,90,60', t, .5); }
      });
      if (!flat) for (let i = 0; i < 3; i++) { const q = turn(t * .6 + i / 3); oval(S(i * 9 + t) * 9, 8 + q * 14, 1.1 * (1 - q), 1.1 * (1 - q), `rgba(200,186,160,${.5 * (1 - q)})`); } // ash
    },
    /* ---------- Wax Blob: it hops, and its wax runs ---------- */
    slime(t, { small }) {
      const y = bob('slime', t), sq = 1 + .1 * S(t * 6.4) - (y < -1 ? .05 : 0); shadow(13, 14 + y * .6);
      at(0, y, () => {
        c.scale(sq, 2 - sq);
        shape(() => { c.moveTo(-15, 10); c.bezierCurveTo(-16, 2, -11, 1, -10, -5); c.bezierCurveTo(-9, -12, -5, -14, 0, -14); c.bezierCurveTo(5, -14, 9, -12, 10, -5); c.bezierCurveTo(11, 1, 16, 2, 15, 10); c.quadraticCurveTo(14.6, 14.4, 9, 14.4); c.lineTo(-9, 14.4); c.quadraticCurveTo(-14.6, 14.4, -15, 10); }, rad(-5, -7, 1, 26, '#fff3cf', '#e8c27a', '#a06f36'), 3.4);
        for (const [x, y0, h] of [[-8.6, -5, 9 + S(t * 1.4) * 1.4], [-3, -12, 6], [4.4, -10, 11 + S(t * 1.1 + 2) * 1.6], [9.4, -1, 6]]) shape(() => { c.moveTo(x - 2, y0); c.lineTo(x + 2, y0); c.lineTo(x + 2, y0 + h); c.quadraticCurveTo(x, y0 + h + 4, x - 2, y0 + h); c.closePath(); }, '#fbe7b8', 0);
        for (const [x, y0] of [[-11.6, 9], [-5, 12.4], [6, 12.6], [12, 9.6]]) oval(x, y0, 3.2, 2, 'rgba(255,240,200,.45)');
        if (!small) bar([[1, -13], [2, -18], [4, -20]], '#4b362c', 1.6, 3.8);
        for (const s of LR) { oval(s * 4.8, 1, 3.3, 3.6, '#2b1408'); eye(s * 4.8, 1.4, 1.7, 1.9, '#ff6a3a', '255,100,40', t, .6); line([[s * 8.6, -4.6], [s * 2.2, -2.2]], '#7a4e22', 2.6); }
        shape(() => { c.moveTo(-4.4, 8.6); c.quadraticCurveTo(0, 6.4, 4.4, 8.6); c.quadraticCurveTo(0, 11, -4.4, 8.6); }, '#2b1408', 0);
      });
      if (!small && !flat) smoke(4, y - 20, 13, t, .5, 3);
    },
    /* ---------- Soot Crawler ---------- */
    spider(t, { a }) {
      shadow(12, 11);
      for (const s of LR) for (let i = 0; i < 3; i++) { const q = S(t * 20 + i * 2.1 + s) * 2.4; bar([[s * 4, 1], [s * (11 + i), -3 + i * 3 + q], [s * (13 + i * .6), 7 + i * 2.4 - Math.max(0, q)]], '#6b5a78', 1.7, 4); }
      const fur = []; for (let i = 0; i < 22; i++) { const v = i / 22 * TAU, q = (i % 2 ? 8 : 12.4) + S(t * 9 + i * 2) * .9; fur.push([C(v) * q, S(v) * q * .96]); }
      shape(() => { fur.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); }, rad(-3, -4, 1, 14, '#584868', '#2c2136', '#1d1424'), 2.6);
      for (const s of LR) { oval(s * 3.9, -1, 3.5, 3.9, '#f6f0ff'); oval(s * 3.9 + C(a) * 1.1, -.8 + S(a) * 1.1, 1.6, 1.9, '#e2203a'); }
      for (const x of [-2.2, 0, 2.2]) poly([[x - 1.1, 4.6], [x + 1.1, 4.6], [x, 7]], '#fff');
    },
    /* ---------- Smoke Puffer: it swells and its mouth fills with light before a shot ---------- */
    skull(t, { mad }) {
      shadow(17, 12); const b = 1 + .05 * S(t * 4) + mad * .14, PUFF = [[-9, -3, 8], [8, -6, 8.6], [0, -9, 8], [-8, 5, 7], [9, 4, 7.4], [0, 4, 10]];
      at(0, bob('skull', t), () => {
        c.scale(b, b);
        for (const [x, y, r] of PUFF) oval(x, y, r, r, K, 4.4); for (const [x, y, r] of PUFF) oval(x, y + .4, r, r, '#4a4157'); for (const [x, y, r] of PUFF) oval(x - 1, y - 1, r * .86, r * .84, '#716681');
        oval(-4, -8, 6, 4.6, '#978ba8'); oval(-8, -3.6, 3.4, 2.6, '#a79cb6');
        for (const s of LR) { oval(s * 4.6, -2, 2.9, 3.2, '#140b1c'); eye(s * 4.6, -1.8, 1.1, 1.3, '#d9b3ff', '190,120,255', t, .6); }
        oval(0, 6, 2.6 + mad * 2.6, 2.4 + mad * 2.8, '#140b1c'); if (mad > .05) { glow(0, 6, 15 * mad, '196,125,255', .9); oval(0, 6, 2.9 * mad, 2.9 * mad, '#e9ccff'); }
      });
      if (!flat) for (let i = 0; i < 3; i++) { const q = turn(t * .5 + i / 3); oval(S(i * 7 + t) * 8, -12 - q * 14, 3.4 * (1 - q), 3 * (1 - q), `rgba(150,138,168,${.34 * (1 - q)})`); }
    },
    /* ---------- Shade: hardly there in the dark, where nothing hurts it ---------- */
    ghost(t, { lit }) {
      c.globalAlpha *= lit ? 1 : .34;
      at(0, bob('ghost', t), () => {
        if (lit) around(0, -2, 30, '160,120,240', .28);
        shape(() => { c.moveTo(0, -20); c.bezierCurveTo(13, -19, 16, -8, 14, 6); for (let i = 0; i < 5; i++) { const x0 = 14 - i * 5.6, x1 = x0 - 5.6; c.quadraticCurveTo(x0 - 1, 15 + (i % 2 ? 1 : 6) + S(t * 5 + i) * 2, (x0 + x1) / 2, 12 + S(t * 4 + i) * 1.6); c.quadraticCurveTo(x1 + 1, 8, x1, 8 + S(t * 5 + i)); } c.bezierCurveTo(-16, -8, -13, -19, 0, -20); },
          lit ? lin(-13, -18, 12, 14, '#7a64a8', '#4b3a72', '#2a1e46') : lin(-13, -18, 12, 14, '#2a2038', '#1c1428', '#120b1c'), 3.4);
        if (lit) { curve([-9, -9], [-6, -16], [0, -17.4], 'rgba(220,204,255,.7)', 1.6); curve([-7, 2], [-9, 8], [-7, 13], 'rgba(200,180,250,.35)', 1.4); }
        oval(0, -6, 8, 8.4, '#0f0818');
        for (const s of LR) eye(s * 3.1, -6.4, 1.7, 2.3, '#f0e8ff', '200,170,255', t, .8);
        for (const s of LR) { const w = S(t * 3 + s) * 2; for (const [col, q] of [[K, 5.6], [lit ? '#5a4688' : '#221830', 2.8]]) curve([s * 12, 0], [s * 19, -2 + w], [s * 18, 6 + w], col, q); }
      });
    },
    /* ---------- Snuff Beetle: a brass snuffer for a horn; it faces the way it runs ---------- */
    charger(t, { a, mad }) {
      shadow(14, 14);
      at(0, 0, () => {
        for (const s of LR) for (let i = -1; i <= 1; i++) { const q = S(t * (mad ? 34 : 16) + i * 2 + s) * 2; bar([[i * 5, s * 7], [i * 6.4 - 1, s * 13], [i * 6.4 + q + 2, s * 16.4]], '#8a6a4c', 1.8, 4.2); }
        oval(-2, 0, 14.4, 11.6, lin(-8, -12, 4, 12, '#a87a54', '#6e4a34', '#3e281f'), 3.4); line([[-15, 0], [9, 0]], K, 1.6); curve([-12, -6], [-4, -11], [6, -7.6], 'rgba(255,226,180,.6)', 1.8);
        for (const [x, y] of [[-8, -5], [-3, 5.6], [-9, 4.4], [1, -5.4]]) oval(x, y, 1.8, 1.5, 'rgba(40,22,16,.5)');
        oval(11, 0, 6.6, 7.6, '#53392b', 3); for (const s of LR) eye(12, s * 4.7, 1.8, 1.6, '#ff5a4a', '255,80,50', t, .6);
        shape(() => { c.moveTo(15, -6.6); c.lineTo(29, -3.2); c.lineTo(29, 3.2); c.lineTo(15, 6.6); c.closePath(); }, lin(0, -7, 0, 7, '#ffe08a', '#d6a23c', '#8a5f1e'), 3); bar([[29, -4.4], [29, 4.4]], '#e9bd58', 2.4, 5);
        if (mad && !flat) for (let i = 0; i < 3; i++) line([[-20 - i * 4, -8 + i * 8], [-30 - i * 4, -8 + i * 8]], 'rgba(255,220,160,.4)', 2);
      }, a);
    },
    /* ---------- Gloom ---------- */
    gloom(t, { a }) {
      for (let i = 0; i < 9; i++) { const v = t * .9 + i / 9 * TAU, q = 11 + S(t * 3 + i * 2) * 3; oval(C(v) * q, S(v) * q * .86, 8.4, 7.6, 'rgba(12,6,20,.6)'); }
      for (let i = 0; i < 6; i++) { const v = i / 6 * TAU + S(t + i) * .3, q = 19 + S(t * 2.4 + i * 1.7) * 4; curve([C(v) * 8, S(v) * 7], [C(v + .5) * q * .8, S(v + .5) * q * .7], [C(v + .2) * q, S(v + .2) * q * .84], 'rgba(12,6,20,.8)', 4.4); }
      oval(0, 0, 14.4, 13.4, rad(-4, -5, 1, 17, '#34264a', '#170d24', '#08040e')); c.strokeStyle = 'rgba(150,120,210,.32)'; c.lineWidth = 1.4; c.beginPath(); c.arc(0, 0, 13.4, PI * 1.05, PI * 1.6); c.stroke();
      for (const s of LR) { eye(s * 4.9, -2.6, 2.7, 3.4, '#fff', '210,190,255', t, .5); oval(s * 4.9 + C(a) * .9, -2.2 + S(a) * .9, 1.1, 1.5, '#1a0e28'); }
      shape(() => { c.moveTo(-6, 4.6); c.quadraticCurveTo(0, 10 + S(t * 3) * 1.4, 6, 4.6); c.quadraticCurveTo(0, 6.6, -6, 4.6); }, '#8a2c50', 0); for (const x of [-3.4, -1.1, 1.2, 3.4]) poly([[x - .9, 5.6], [x + .9, 5.6], [x, 7.6]], '#fff');
    },
    /* ---------- Snuffer: its pole points at the torch it is after ---------- */
    snuffer(t, { a }) {
      shadow(16, 12); const px = C(a) * 7, py = -3, ex = px + C(a) * 22, ey = py + S(a) * 20 - 9;
      const robe = () => {
        shape(() => { c.moveTo(-13, 15); c.bezierCurveTo(-15, 0, -9, -17, 0, -19); c.bezierCurveTo(9, -17, 15, 0, 13, 15); c.quadraticCurveTo(9, 12.6, 6.4, 15.6); c.quadraticCurveTo(3, 12.8, 0, 15.8); c.quadraticCurveTo(-3, 12.8, -6.4, 15.6); c.quadraticCurveTo(-9, 12.6, -13, 15); }, lin(-13, -10, 13, 12, '#7a6578', '#4a3b50', '#281e30'), 3.4);
        curve([-9, 3], [-8, -9], [-2, -15], 'rgba(230,210,226,.4)', 1.7); line([[-11.4, 8], [11.4, 8]], 'rgba(20,12,24,.6)', 2.2); oval(0, 8, 2.2, 2.2, '#d6a23c', 2);
        oval(0, -6, 7, 6.8, '#0d0712'); for (const s of LR) eye(s * 2.7, -6, 1.6, 1.9, '#ffd34a', '255,200,60', t, .7);
      };
      const pole = () => {
        bar([[px, py + 9], [ex, ey]], '#a87444', 2.6, 5.4);
        at(ex, ey, () => { shape(() => { c.moveTo(-3, -2.4); c.lineTo(10, -7.4); c.lineTo(10, 7.4); c.lineTo(-3, 2.4); c.closePath(); }, lin(0, -7, 0, 7, '#ffe08a', '#d6a23c', '#8a5f1e'), 3); bar([[10, -7.6], [10, 7.6]], '#e9bd58', 2, 4.6); }, a);
        oval(px, py + 6, 3.2, 3, '#d8c0a8', 2.6);
      };
      at(0, bob('snuffer', t), () => { if (S(a) < 0) { pole(); robe(); } else { robe(); pole(); } });
    },
    /* ---------- Watcher: an eye in a dead lantern; red before it shoots ---------- */
    eye(t, { a, mad }) {
      shadow(19, 11);
      at(0, bob('eye', t), () => {
        for (const [col, w] of [[K, 5.6], ['#a99cb4', 2.4]]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.arc(0, -17, 5.4, PI, 0); c.stroke(); }
        shape(() => { c.moveTo(-13, -13); c.lineTo(-7, -18); c.lineTo(7, -18); c.lineTo(13, -13); c.closePath(); }, lin(-12, 0, 12, 0, '#a89bb4', '#5b4f68'), 3);
        shape(() => Look.box(c, -13, -12, 26, 25, 3), '#241b2c', 3.4); around(0, 0, 20, mad > .1 ? '255,70,50' : '255,190,90', .5 + mad * .4);
        oval(0, 0, 9.6, 9.8, '#f4e8d0', 2); const x = C(a) * 3.2, y = S(a) * 3;
        oval(x, y, 5.4, 5.6, mad > .1 ? '#ff4a34' : '#e0962a'); oval(x, y, 2.2, 3.8, '#170a0a'); oval(x - 1.8, y - 2.2, 1.3, 1.3, '#fff');
        for (const q of [-.9, 2.4, 3.8]) curve([C(q) * 9, S(q) * 9], [C(q + .2) * 7.4, S(q + .2) * 7.4], [C(q + .05) * 5.4, S(q + .05) * 5.4], 'rgba(210,60,50,.55)', .9);
        for (const s of LR) { bar([[s * 11.4, -12], [s * 11.4, 12]], '#8a7d98', 2.4, 5); line([[0, s * 11 - 1], [0, s * 11 + 1]], '#8a7d98', 2); }
        shape(() => Look.box(c, -15, 11, 30, 5, 2), lin(-15, 0, 15, 0, '#a89bb4', '#5b4f68'), 3); shape(() => Look.box(c, -15, -15, 30, 4, 2), lin(-15, 0, 15, 0, '#b9adc4', '#675a76'), 3);
      });
    },
    /* ---------- Cold Wisp ---------- */
    wisp(t) {
      const l = S(t * 5) * .2; around(0, -2, 34, '110,215,255', .5); shadow(17, 8, .22);
      at(0, bob('wisp', t), () => {
        shape(() => tear(0, 1, 12.6, 21 + S(t * 10) * 1.6, l), lin(0, -18, 0, 11, '#7fe3ff', '#2c93cf', '#1a5a96'), 3.2); shape(() => tear(0, 3.4, 8.6, 14 + S(t * 12) * 1.2, l), '#a6efff', 0); shape(() => tear(0, 5, 5.2, 8, l), '#f2fdff', 0);
        for (const s of LR) { oval(s * 3.4, 1.4, 1.8, 2.7, '#0c3558'); oval(s * 3.4 - .5, .4, .6, .8, '#fff'); } oval(0, 5.6, 1.5, 1 + Math.max(0, S(t * 2)), '#0c3558');
      });
      if (!flat) for (let i = 0; i < 4; i++) { const v = t * 1.4 + i * 1.57, x = C(v) * 18, y = S(v) * 7 + 3; poly([[x, y - 3], [x + 1.8, y], [x, y + 3], [x - 1.8, y]], `rgba(210,245,255,${.55 + .3 * S(v)})`); }
    }
  };
  // x, y, radius of one eye; the other is its mirror image
  const EYE = { bat: [2.1, -6.6, 1.5], slime: [4.8, 1.4, 1.8], spider: [3.9, -1, 2], skull: [4.6, -1.8, 1.6], ghost: [3.1, -6.4, 1.9], gloom: [4.9, -2.6, 2.4], snuffer: [2.7, -6, 1.7], wisp: [3.4, 1.4, 1.8] };
  function eyes(k, t, a) {
    if (k === 'eye') return [[C(a) * 3.2, bob(k, t) + S(a) * 3, 3]]; // the Watcher has only one
    if (k === 'charger') return LR.map(s => [12 * C(a) - s * 4.7 * S(a), 12 * S(a) + s * 4.7 * C(a), 1.7]);
    const [x, y, r] = EYE[k]; return LR.map(s => [s * x, y + bob(k, t), r]);
  }
  const paint = (ctx, fn) => { const on = c; c = ctx; c.save(); try { fn(); } finally { c.restore(); c = on; } };
  function draw(ctx, k, t, { a = 0, mad = 0, lit = true, small = false, flat: f = false } = {}) { const was = flat; flat = f; try { paint(ctx, () => D[k](t, { a, mad, lit, small })); } finally { flat = was; } }

  const smoulder = (ctx, x, y, t) => paint(ctx, () => { smoke(x, y - .6, 24, t, .8, 5); oval(x, y, 1.6, 1.6, '#ff6a3a'); glow(x, y, 9, '255,110,50', .9); });
  /* ---------- the Candle: less wax, a lower candle in a wider puddle. Only its picture melts ---------- */
  const candle = (ctx, t, { wax = 1, out = false, ax = 0, ay = 0, o, i, lean = 0 }) => paint(ctx, () => {
    const h = 8 + 14 * wax, y = 14 - h, q = 1 - wax, r = 10 + q * 7, ey = y + h * .52 + 1;
    if (q > .05) shape(() => { c.moveTo(-r, 14); c.quadraticCurveTo(-r, 10 - q * 2, -9, 10); c.lineTo(9, 10); c.quadraticCurveTo(r, 10 - q * 2, r, 14); c.quadraticCurveTo(r * .5, 16.4, 0, 15.4); c.quadraticCurveTo(-r * .5, 17, -r, 14); }, '#e8d6b2', 3.2);
    shape(() => Look.box(c, -10, y, 20, h, Math.min(5, h * .4)), lin(-10, 0, 10, 0, '#fffaf0', '#f3e6cc', '#cdb78e'), 3.2);
    if (q > .05) shape(() => { c.moveTo(-r + 1, 13.8); c.quadraticCurveTo(-r + 1, 11 - q * 2, -8, 11); c.lineTo(8, 11); c.quadraticCurveTo(r - 1, 11 - q * 2, r - 1, 13.8); c.quadraticCurveTo(0, 16, -r + 1, 13.8); }, '#f0e0bf', 0);
    for (const [x, l] of [[-6.4, .34], [-1.6, .2], [5.6, .44]]) if (q > .1 || x > 0) { const e = y + h * l * (.6 + q); shape(() => { c.moveTo(x - 1.7, y + 1); c.lineTo(x + 1.7, y + 1); c.lineTo(x + 1.7, e); c.quadraticCurveTo(x, e + 2.6, x - 1.7, e); c.closePath(); }, '#fffaf0', 0); }
    const er = Math.min(2.5, h * .2); for (const s of LR) oval(s * 4 + ax * 2.5, ey + ay * 2 * Math.min(1, wax + .3), er, er, '#2a1520');
    if (wax < .3) curve([-3 + ax * 2, y + h * .8], [ax * 2, y + h * .68], [3 + ax * 2, y + h * .8], '#2a1520', 1.3);
    bar([[0, y], [0, y - 5]], '#4b362c', 1.5, 3.4);
    if (out) smoulder(c, 0, y - 5.4, t); else { const k = .75 + .25 * wax; Look.flame(c, 0, y - 11 + 2.7 * k, .86 * k, t, o, i, lean); }
  });
  return { R, draw, eyes, candle, smoulder };
})();
