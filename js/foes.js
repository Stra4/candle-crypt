/* Candle Crypt — © 2026 Zengrove Games. All rights reserved. Not open source: see LICENSE. */
/* Foes — what the small enemies look like: the first ten and the Candle that melts (build 52), nine more (build 53). Uses Look (js/look.js).
   It only paints: it decides nothing and takes no chance numbers. js/game.js says where, how big and in what mood.

     Foes.draw(ctx, type, t, o)     at 0,0 in the full size of the enemy (R[type] is its radius). type is the name in the game:
         bat Ash Moth · slime Wax Blob · spider Soot Crawler · skull Smoke Puffer · ghost Shade · charger Snuff Beetle ·
         gloom Gloom · snuffer Snuffer · eye Watcher · wisp Cold Wisp ·
         rat Tallow Rat · mimic Wax Mimic · draft Draft · glass Glassback · mirror Reflection · squib Squib · toad Cinder Toad ·
         taper Black Taper · gulper Ember Gulper
         o = { a, mad, lit, small, got, shut, flat }   a: the way it looks (or runs, or holds its pole); mad 0 to 1: about to shoot, or charging;
         of the new ones: the Mimic open, the Draft blowing, the Squib lit, how high the Toad is, how full the Gulper is;
         lit: the Shade stands in the light; small: a drop of a Wax Blob; got: the Rat carries what it stole; shut: the Glassback is closed;
         flat: only the body, no shadow and no light around it
     Foes.eyes(type, t, a)          where its eyes are, [x, y, radius] each: for the glints in the dark
     Foes.stars(ctx, x, y, t, k)    little stars that go round over a dazed head
     Foes.hole(ctx, x, y, a) · Foes.blaze(ctx, x, y, r, k, t) · Foes.thread(ctx, x0, y0, x1, y1, r)
                                    a rat hole in the wall, a fire on the floor, the thread of the Black Taper to the one it guards (r: its radius)
     Foes.wind(ctx, a, on, t)       the wind of the Draft: where it will blow, and then the blowing
     Foes.candle(ctx, t, o)         the Candle, feet at y 14: o = { wax 0 to 1, out, ax, ay, o, i, lean } (o, i: colours of its flame)
     Foes.smoulder(ctx, x, y, t)    a wick that has just gone out, its tip at x,y: for every hero during a flicker */
const Foes = (() => {
  const K = '#17101b', S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2, LR = [-1, 1];
  const R = { bat: 11, slime: 15, spider: 10, skull: 14, ghost: 13, charger: 13, gloom: 15, snuffer: 13, eye: 13, wisp: 11, rat: 10, mimic: 14, draft: 13, glass: 14, mirror: 12, squib: 12, toad: 15, taper: 12, gulper: 15 };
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
  const pt = p => () => { p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
  // a small flame, three colours one inside the other
  const fire = (x, y, s, t) => { const l = S(t * 6 + x) * .22; for (const [f, q] of [['#ff8a1e', 1], ['#ffb12e', .68], ['#fff3c0', .38]]) shape(() => tear(x, y + (1 - q) * 4 * s, 7 * s * q, (16 + S(t * 11 + x) * 1.4) * s * q, l), f, 0); };
  const side = a => C(a) < 0 ? -1 : 1; // those seen from the side look left or right
  const turn = v => v - Math.floor(v); // 0 to 1, over and over

  // how each one bobs: its eyes move with it
  const BOB = { bat: t => S(t * 7) * 1.6, slime: t => -5 * Math.max(0, S(t * 3.2)), skull: t => S(t * 2.4) * 1.6, ghost: t => S(t * 3) * 2.6, snuffer: t => S(t * 7) * 1.3, eye: t => S(t * 2) * 2.4, wisp: t => S(t * 3) * 2, draft: t => S(t * 2.6) * 3 };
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
    },
    /* ---------- Tallow Rat: with a bite of candle in its mouth once it has stolen ---------- */
    rat(t, { a, got }) {
      shadow(9, 14); const r = S(t * 18);
      at(0, -Math.abs(S(t * 9)) * 1.6, () => {
        c.scale(side(a), 1);
        for (const [col, w] of [[K, 4.6], ['#d98d8a', 2.2]]) { c.beginPath(); c.moveTo(-11, 3); c.bezierCurveTo(-20, 4 + r * 2, -19, -9, -27, -6 + r * 3); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); }
        for (const x of [-7, 5]) for (const s of [0, 1]) bar([[x + s * 2, 5], [x + s * 2 + S(t * 18 + x + s * 2.6) * 3.4, 9.6]], '#d98d8a', 2, 4.4);
        shape(() => { c.moveTo(-13, 5); c.bezierCurveTo(-15, -6, -4, -10, 4, -7); c.bezierCurveTo(9, -9, 16, -2, 19, 3); c.quadraticCurveTo(17, 7, 10, 7); c.lineTo(-9, 7); c.quadraticCurveTo(-13, 7, -13, 5); }, lin(0, -9, 2, 8, '#a89a94', '#776a68', '#4b4046'), 3.4);
        curve([-9, -3], [-3, -7.6], [4, -5], 'rgba(255,245,235,.4)', 1.6); oval(6, -8, 4, 4.4, '#d9a09a', 2.8); oval(6, -7.6, 2, 2.4, '#a9615f');
        eye(12, -1.4, 1.7, 1.9, '#ff5a4a', '255,80,60', t, .6); oval(18.6, 2.6, 1.7, 1.5, '#f0a7a0', 2); poly([[14.4, 5.4], [17, 5.4], [15.9, 9.4]], '#fff8e8'); for (const q of [-2, 1.4]) line([[15.6, 3.4], [22, 3 + q * 2]], 'rgba(255,255,255,.5)', .7);
        if (got) at(18, -1, () => { shape(() => Look.box(c, -2.4, -6, 7, 8, 2), '#f3e6cc', 2.6); around(1, -9, 9, '255,170,70', .8); fire(1, -8, .45, t); });
      });
    },
    /* ---------- Wax Mimic: a brown chest with eyes behind the lock, then teeth of wax and a tongue of flame ---------- */
    mimic(t, { mad }) {
      shadow(14, 16);
      const lid = () => { shape(() => { c.moveTo(-15, 0); c.lineTo(-15, -6); c.quadraticCurveTo(0, mad ? -19 : -15, 15, -6); c.lineTo(15, 0); c.closePath(); }, lin(-15, -12, 15, 0, '#c78a4a', '#8a5429', '#512f1a'), 3.4); if (mad) line([[-15, -1], [15, -1]], '#c9a046', 2.4); for (const x of [-10, 10]) bar([[x, -1.4], [x * .96, -8.6]], '#e0b85a', 2.4, 4.6); };
      const box = () => { shape(() => Look.box(c, -15, -2, 30, 16, 3), lin(-15, 0, 15, 0, '#a9713c', '#7c4c26', '#4d2d18'), 3.4); for (const x of [-10, 10]) bar([[x, -1], [x, 13]], '#c9a046', 2.6, 5); };
      const tooth = (x, y, h) => shape(() => { c.moveTo(x - 2, y); c.lineTo(x + 2, y); c.lineTo(x, y + h); c.closePath(); }, '#fbeccb', 1.8);
      if (!mad) {
        lid(); box(); for (const s of LR) eye(s * 4, -1.6, 1.5, 1.1, '#ff8a3a', '255,130,40', t, .5);
        shape(() => { c.moveTo(-3, 1); c.lineTo(3, 1); c.lineTo(2.4, 7); c.quadraticCurveTo(0, 9.4, -2.4, 7); c.closePath(); }, '#e0b85a', 2.4);
        shape(() => { c.moveTo(9, 1); c.quadraticCurveTo(12.4, 6 + S(t * 2), 10, 9 + S(t * 2) * 1.4); c.quadraticCurveTo(7.4, 7, 9, 1); }, '#f6e4bd', 1.6); return; }
      at(0, -2, () => {
        shape(() => Look.box(c, -14, -9, 28, 15, 3), '#2a0e0c', 3.4); around(0, 2, 22, '255,120,40', .8);
        at(0, -8, () => { lid(); for (let i = 0; i < 6; i++) tooth(-12.6 + i * 5, 0, 6 + i % 2 * 2); }, -.1 + S(t * 14) * .08);
        shape(() => { c.moveTo(-5, 4); c.bezierCurveTo(-8, 12, 4, 13, 2, 21 + S(t * 9) * 2); c.bezierCurveTo(9, 15, 6, 10, 6, 4); }, lin(0, 3, 0, 20, '#ff9a3a', '#e0420f'), 2.6);
        at(0, 4, () => { box(); for (let i = 0; i < 5; i++) tooth(-10 + i * 5, -1, -5 - i % 2 * 2); });
        for (const s of LR) { oval(s * 5.6, -13.4, 3, 3.2, '#fff6e2', 2.4); oval(s * 5.6 + S(t * 3) * .6, -13, 1.4, 1.7, '#c2201a'); }
      });
    },
    /* ---------- Draft: a small whirl of cold air with leaves in it ---------- */
    draft(t, { mad }) {
      shadow(18, 9, .2);
      at(0, bob('draft', t), () => {
        around(0, 0, 30, '170,230,205', .22);
        for (let i = 0; i < 7; i++) { const w = 3 + i * 2.35 + (mad ? 2 : 0), v = t * 9 + i; for (const [col, q] of [[K, 5.6], [i % 2 ? '#9ed8c6' : '#d9f7ea', 3]]) { c.beginPath(); c.ellipse(S(t * 4 + i * .8) * 2.6, 13 - i * 4.6, w, w * .34, 0, v, v + 4.6); c.strokeStyle = col; c.lineWidth = q; c.lineCap = 'round'; c.stroke(); } }
        for (const s of LR) { shape(() => { c.moveTo(s * 2.4, -9); c.quadraticCurveTo(s * 6, -14, s * 9.6, -11.6); c.quadraticCurveTo(s * 7, -6.6, s * 2.4, -9); }, '#10312e', 0); eye(s * 5.6, -10, 1.5, 1.7, '#eafff6', '160,255,220', t, .7); }
        if (mad) oval(0, -2.6, 3.4, 3, '#10312e'); else oval(0, -3, 1.8, 1.4, '#10312e');
        for (let i = 0; i < 4; i++) { const v = t * 3 + i * 1.6; at(C(v) * (15 - i), S(v) * 5 - 2 - i * 3, () => shape(() => { c.moveTo(-3.4, 0); c.quadraticCurveTo(0, -3, 3.4, 0); c.quadraticCurveTo(0, 3, -3.4, 0); }, i % 2 ? '#a9743a' : '#7c9a3e', 1.6), v * 2); }
      });
    },
    /* ---------- Glassback: shut, only its shell is left, with a bright edge ---------- */
    glass(t, { a, shut }) {
      shadow(12, 16); c.scale(side(a), 1);
      for (const x of [-9, -2, 6]) bar([[x, 7], [x + (shut ? 0 : S(t * 8 + x) * 1.8), shut ? 9 : 12]], '#58718a', 2.4, 5);
      if (!shut) { shape(() => { c.moveTo(11, 1); c.quadraticCurveTo(20, -1, 20, 5); c.quadraticCurveTo(18, 9.6, 10, 8); c.closePath(); }, '#6f8ba6', 3); eye(16.4, 3, 1.6, 1.8, '#ffd86a', '255,210,90', t, .6); }
      shape(pt([[-16, 8], [-14, -3], [-7, -13], [2, -17], [9, -11], [14, -1], [13, 8]]), lin(-14, -14, 14, 8, '#d9fbff', '#6cc7e4', '#2f7fae'), 3.8);
      poly([[-16, 8], [-14, -3], [-7, -13], [-5, 0], [-8, 8]], 'rgba(255,255,255,.38)'); poly([[-7, -13], [2, -17], [3, -3], [-5, 0]], 'rgba(255,255,255,.18)'); poly([[2, -17], [9, -11], [14, -1], [3, -3]], 'rgba(20,80,130,.22)'); poly([[3, -3], [14, -1], [13, 8], [1, 8]], 'rgba(16,60,110,.4)');
      for (const l of [[[-7, -13], [-5, 0], [-8, 8]], [[2, -17], [3, -3], [1, 8]], [[-5, 0], [3, -3], [14, -1]], [[-14, -3], [-5, 0]]]) line(l, 'rgba(235,253,255,.75)', 1);
      const q = t * (shut ? 1.6 : .6) % 1.6; if (q < 1) line([[-13 + q * 22, -2 - S(q * PI) * 11], [-10 + q * 22, 3 - S(q * PI) * 9]], 'rgba(255,255,255,.9)', 2);
      if (shut && !flat) { c.strokeStyle = `rgba(235,253,255,${.6 + .3 * S(t * 12)})`; c.lineWidth = 2.4; c.beginPath(); c.ellipse(0, -3, 20, 17, 0, 0, TAU); c.stroke(); }
    },
    /* ---------- Reflection: the Candle in a cracked mirror, with a cold flame ---------- */
    mirror(t) {
      shadow(15, 11, .3); around(0, -6, 30, '90,150,255', .34);
      at(0, 0, () => {
        c.scale(-1, 1);
        shape(() => Look.box(c, -11, -8, 22, 23, 5), lin(-11, -8, 11, 14, '#8fc3f2', '#2d5488', '#101f45'), 3.4); poly([[-8, -5], [-4, -5], [-9, 11], [-10, 11], [-10, -1]], 'rgba(255,255,255,.5)'); poly([[1, -6], [4, -6], [-3, 13], [-6, 13]], 'rgba(255,255,255,.16)');
        for (const s of LR) { oval(s * 4, 3, 2.6, 3, '#e8f6ff'); oval(s * 4, 3.2, 1.2, 1.6, '#0b1738'); } bar([[0, -8], [0, -13]], '#33466e', 1.6, 3.6);
        const l = S(t * 6) * .2; shape(() => tear(0, -19, 7.4, 16 + S(t * 11) * 1.4, l), '#0d1430', 2.4); shape(() => tear(0, -17.6, 5.2, 11, l), '#3a62d8', 0); shape(() => tear(0, -16.6, 2.9, 6.6, l), '#bcd8ff', 0);
        line([[11, 2], [5, 5], [7, 9], [2, 14]], 'rgba(230,246,255,.9)', 1.2); line([[5, 5], [1, 3]], 'rgba(230,246,255,.8)', 1);
      });
      if (!flat) for (let i = 0; i < 4; i++) { const v = t * .8 + i * 1.57, x = C(v) * 19, y = S(v * 1.3) * 13; poly([[x - 2, y], [x, y - 4], [x + 2.4, y + 1]], `rgba(190,225,255,${.5 + .3 * S(t * 3 + i)})`); }
    },
    /* ---------- Squib: asleep on its feet until its fuse is lit ---------- */
    squib(t, { mad }) {
      shadow(16, 11); const b = 1 + (mad ? .05 * S(t * 26) : .015 * S(t * 4));
      for (const s of LR) bar([[s * 4, 10], [s * 5.6, 16 - Math.max(0, mad ? S(t * 26 + s * 1.6) * 4 : 0)]], '#c9a26a', 2, 4.6);
      if (mad) around(0, -2, 32, '255,90,30', .6);
      at(0, 0, () => {
        c.scale(b, b);
        shape(() => Look.box(c, -8.4, -13, 16.8, 25, 2.4), mad ? lin(-9, 0, 9, 0, '#ff8a5a', '#d8321c', '#7c140f') : lin(-9, 0, 9, 0, '#a86a5c', '#7c3f3c', '#472227'), 3.4);
        c.fillStyle = lin(-8, 0, 8, 0, '#ffe08a', '#d6a23c', '#8a5f1e'); for (const y of [-11.6, 8.4]) c.fillRect(-8.4, y, 16.8, 3);
        poly([[-6.4, -5.6], [6.4, -5.6], [6.4, 4.4], [4, 6.4], [-6.4, 6.4]], mad ? '#ffe9c0' : '#d8c4a4'); poly([[4, 6.4], [6.4, 4.4], [4, 4.4]], 'rgba(90,50,30,.5)'); // a paper label, torn at one corner
        for (const s of LR) { oval(s * 3, -1.6, 1.5, mad ? 2.4 : 1.9, '#2a1210'); if (mad) line([[s * 5.2, -5.2], [s * 1.4, -3.4]], '#2a1210', 1.5); }
        if (mad) poly([[-3, 2.6], [3, 2.6], [1.8, 5], [-1.8, 5]], '#2a1210'); else line([[-2, 3.8], [0, 3], [2, 3.8]], '#2a1210', 1.3);
        shape(() => c.ellipse(0, -13, 8.4, 2.6, 0, 0, TAU), mad ? '#b52a18' : '#69383a', 2.4);
        const q = mad ? .45 : 1, x = 8 * q, y = -15 - 13 * q; for (const [col, w] of [[K, 4], ['#e8d8b0', 1.8]]) curve([0, -13], [-3, -22 * q - 6], [x, y], col, w);
        if (mad) { around(x, y, 18, '255,210,110', 1); for (let i = 0; i < 8; i++) { const v = t * 20 + i * .8, z = 4 + (i * 37 + t * 60) % 8; line([[x + C(v) * 2, y + S(v) * 2], [x + C(v) * z, y + S(v) * z]], i % 2 ? '#fff3c0' : '#ffb12e', 1.5); } }
      }, mad ? S(t * 24) * .1 : S(t * 2) * .03);
    },
    /* ---------- Cinder Toad: mad is how high it is in its jump ---------- */
    toad(t, { mad: k }) {
      shadow(14 + k * 8, 15 - k * 4, .4 - k * .12); const g = .6 + .4 * S(t * 4);
      at(0, -k * 10, () => {
        c.scale(1 - (k ? .06 : -.02 * S(t * 3)), 1 + (k ? .1 : -.03 * S(t * 3)));
        for (const s of LR) { const p = k ? [[s * 9, 6], [s * 17, 12], [s * 13, 21]] : [[s * 9, 4], [s * 18, 2], [s * 16, 12]]; bar(p, '#5b3230', 5, 9); oval(p[2][0] + s * 1.4, p[2][1], 5, 2.4, '#5b3230', 2.4); }
        shape(() => { c.moveTo(-15, 6); c.bezierCurveTo(-17, -5, -9, -11, 0, -11); c.bezierCurveTo(9, -11, 17, -5, 15, 6); c.quadraticCurveTo(12, 13, 0, 13); c.quadraticCurveTo(-12, 13, -15, 6); }, lin(-10, -11, 8, 13, '#8d5148', '#5d3032', '#33191f'), 3.4);
        for (const p of [[[-11, -1], [-7, -5], [-3, -3], [0, -8]], [[11, 0], [7, -4], [3, -5]], [[-4, -9], [-6, -5]]]) { line(p, '#c4360a', 3); line(p, `rgb(255,${Math.round(170 + 50 * g)},80)`, 1.4); }
        for (const s of LR) { oval(s * 8, -10, 5.2, 5, '#7b433d', 3); oval(s * 8, -10.4, 3.4, 3.3, '#ffc24a'); oval(s * 8, -10.4, 3, 1.1, '#1a0a0a'); }
        shape(() => { c.moveTo(-11.6, 3); c.quadraticCurveTo(0, k ? 13 : 7.6, 11.6, 3); c.quadraticCurveTo(0, k ? 17 : 11, -11.6, 3); }, '#1a0808', 0); glow(0, 7, 13, '255,120,40', .7 + .2 * g); curve([-10, 4], [0, k ? 14 : 8.6], [10, 4], '#ff9a3a', 1.8);
      });
      if (k && !flat) for (let i = 0; i < 5; i++) { const q = turn(t * 1.4 + i / 5); oval(S(i * 9) * 11, 8 + q * 14, 2.4 * (1 - q), 2.4 * (1 - q), i % 2 ? '#ffb12e' : '#ff6a1c'); }
    },
    /* ---------- Black Taper: a candle that burns dark ---------- */
    taper(t) {
      if (!flat) { c.save(); c.setLineDash([3, 6]); c.lineDashOffset = -t * 14; c.strokeStyle = 'rgba(180,120,255,.5)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(0, 8, 27, 17, 0, 0, TAU); c.stroke(); c.restore(); oval(0, -12, 32, 32, rad(0, -12, 2, 32, 'rgba(20,4,40,.85)', 'rgba(20,4,40,0)')); }
      shadow(15, 14);
      shape(() => { c.moveTo(-15, 14); c.quadraticCurveTo(-13, 8, -8, 9); c.lineTo(-7.6, -12); c.quadraticCurveTo(0, -16, 7.6, -12); c.lineTo(8, 9); c.quadraticCurveTo(13, 8, 15, 14); c.quadraticCurveTo(0, 18.6, -15, 14); }, lin(-9, 0, 9, 0, '#6a5478', '#332641', '#150d1f'), 3.4);
      for (const [x, h] of [[-5.4, 9], [-1.6, 5], [4.6, 12]]) shape(() => { c.moveTo(x - 1.7, -12); c.lineTo(x + 1.7, -12); c.lineTo(x + 1.7, h - 12); c.quadraticCurveTo(x, h - 9, x - 1.7, h - 12); c.closePath(); }, '#86709a', 0); line([[-5.6, -4], [-5.8, 8]], 'rgba(230,210,255,.45)', 1.6);
      for (const s of LR) { shape(() => { c.moveTo(s * 1.4, 1.6); c.quadraticCurveTo(s * 4, -1.6, s * 6.2, .6); c.quadraticCurveTo(s * 4.4, 3.6, s * 1.4, 1.6); }, '#0c0514', 0); eye(s * 3.8, 1, 1.1, 1.2, '#d9a8ff', '190,110,255', t, .8); } line([[-2.4, 6.6], [0, 5.6], [2.4, 6.6]], '#0c0514', 1.4);
      bar([[0, -13], [0, -18]], '#33264a', 1.4, 3.4); const l = S(t * 5) * .22; around(0, -23, 18, '160,90,255', .6);
      shape(() => tear(0, -24, 7.6, 17 + S(t * 9) * 1.6, l), '#a56cff', 0); shape(() => tear(0, -23, 6, 13.4, l), '#0a0410', 0); shape(() => tear(0, -21.4, 2.8, 6, l), '#6a35c8', 0);
    },
    /* ---------- Ember Gulper: it swells with what it swallows ---------- */
    gulper(t, { mad: k }) {
      const f = 1 + k * .24 + .02 * S(t * 4), full = k > .9; shadow(15, 14 * f);
      at(0, 0, () => {
        c.scale(f, f); if (k) around(0, 3, 34, '255,140,40', .6 * k);
        for (const s of LR) { const q = S(t * 7 + s) * 1.6; shape(() => { c.moveTo(s * 9, -9); c.quadraticCurveTo(s * 13, -20 + q, s * 18, -18 + q); c.quadraticCurveTo(s * 17, -9, s * 13, -4); }, '#4a3444', 3); }
        oval(0, 0, 15, 14, rad(-5, -6, 1, 22, '#8a6878', '#4d3546', '#20131f'), 3.4);
        oval(0, 5, 9.6, 7.4, full ? '#ffb84a' : '#c85a1c'); oval(0, 5, 7, 5.4, full ? '#ffe9a0' : '#ff9a3a'); for (let i = 0; i < 2 + Math.round(k * 4); i++) { const v = t * 2 + i * 1.05; oval(C(v) * 4.6, 5 + S(v * 1.3) * 3, 1.3, 1.3, full ? '#fff' : '#ffe38a'); }
        for (const x of [-8, -4, 0, 4, 8]) { const y = -1.4 + Math.abs(x) * .1; shape(pt([[x - 2, y], [x + 2, y], [x, 2.6]]), '#fff6e2', 1.2); } for (const x of [-6, -2, 2, 6]) { const y = 11.4 - Math.abs(x) * .14; shape(pt([[x - 2, y], [x + 2, y], [x, 8]]), '#fff6e2', 1.2); }
        for (const s of LR) eye(s * 6, -6.4, 2, 2.4, '#ffd34a', '255,200,60', t, .7);
      });
      if (!k && !flat) for (let i = 0; i < 3; i++) { const q = turn(t * .7 + i / 3), v = i * 2.2 + 1; oval(C(v) * 26 * (1 - q), 5 + S(v) * 22 * (1 - q), 2, 2, `rgba(255,200,90,${q})`); }
    }
  };
  // x, y, radius of one eye; the other is its mirror image
  const EYE = { bat: [2.1, -6.6, 1.5], slime: [4.8, 1.4, 1.8], spider: [3.9, -1, 2], skull: [4.6, -1.8, 1.6], ghost: [3.1, -6.4, 1.9], gloom: [4.9, -2.6, 2.4], snuffer: [2.7, -6, 1.7], wisp: [3.4, 1.4, 1.8], mimic: [5.6, -15, 1.8], draft: [5.6, -10, 1.6], mirror: [4, 3, 1.9], squib: [3, -1.6, 1.8], toad: [8, -10.4, 2.6], taper: [3.8, 1, 1.3], gulper: [6, -6.4, 2.1] };
  function eyes(k, t, a) {
    if (k === 'eye') return [[C(a) * 3.2, bob(k, t) + S(a) * 3, 3]]; // the Watcher has only one
    if (k === 'charger') return LR.map(s => [12 * C(a) - s * 4.7 * S(a), 12 * S(a) + s * 4.7 * C(a), 1.7]);
    if (k === 'rat') return [[12 * side(a), -1.4, 1.7]]; if (k === 'glass') return [[16.4 * side(a), 3, 1.7]]; // from the side
    const [x, y, r] = EYE[k]; return LR.map(s => [s * x, y + bob(k, t), r]);
  }
  const paint = (ctx, fn) => { const on = c; c = ctx; c.save(); try { fn(); } finally { c.restore(); c = on; } };
  function draw(ctx, k, t, { a = 0, mad = 0, lit = true, small = false, got = 0, shut = false, flat: f = false } = {}) { const was = flat; flat = f; try { paint(ctx, () => D[k](t, { a, mad, lit, small, got, shut })); } finally { flat = was; } }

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
  /* ---------- what the nine new ones leave around them (build 53) ---------- */
  const stars = (ctx, x, y, t, k = 1) => paint(ctx, () => { c.globalAlpha *= k; for (let i = 0; i < 4; i++) { const v = t * 4.4 + i * 1.571, q = 4.4 + S(v) * 1.1; at(x + C(v) * 15, y + S(v) * 5, () => { const p = []; for (let j = 0; j < 10; j++) { const w = j * .6283 - 1.571, z = j % 2 ? q * .46 : q; p.push([C(w) * z, S(w) * z]); } shape(pt(p), '#ffe38a', 3); }, t * 2 + i); } });
  const hole = (ctx, x, y, a) => paint(ctx, () => at(x, y, () => { c.scale(1.15, 1.15); for (const [r, col] of [[17, K], [14.4, '#8a7c92'], [10.6, K], [9.4, '#050308']]) { c.fillStyle = col; c.beginPath(); c.moveTo(-r, 1); c.lineTo(-r, -8); c.arc(0, -8, r, PI, TAU); c.lineTo(r, 1); c.fill(); } }, a));
  const blaze = (ctx, x, y, r, k, t) => paint(ctx, () => {
    r *= k; at(x, y, () => { c.scale(1, .67); glow(0, 0, r * 1.25, '255,120,30', .95 * k); glow(0, 0, r * .8, '255,190,80', .7 * k); });
    for (let i = 0; i < 4; i++) { const v = i * 1.7 + x; Look.flame(c, x + C(v) * r * .5, y + S(v) * r * .3 - 3, .55 * k, t + i, '#ff7a1c', '#ffd36a', 0); }
  });
  const thread = (ctx, x0, y0, x1, y1, r) => paint(ctx, () => { c.strokeStyle = 'rgba(170,110,255,.55)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x0, y0 - 10); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - 26, x1, y1); c.stroke(); c.beginPath(); c.arc(x1, y1, r + 5, 0, TAU); c.stroke(); });
  const wind = (ctx, a, on, t) => paint(ctx, () => {
    c.rotate(a); c.beginPath(); c.moveTo(8, -10); c.lineTo(270, -105); c.lineTo(270, 105); c.lineTo(8, 10); c.closePath(); c.fillStyle = lin(8, 0, 270, 0, `rgba(200,245,230,${on ? .2 : .1})`, 'rgba(200,245,230,0)'); c.fill();
    if (on) for (let i = 0; i < 9; i++) { const q = turn(t * 1.9 + i * .117), x = 20 + q * 240, y = ((i * 53 % 11) / 11 - .5) * (20 + x * .62); curve([x, y], [x + 14, y - 4], [x + 30, y], `rgba(225,255,245,${.6 * (1 - q)})`, 2); }
  });
  return { R, draw, eyes, candle, smoulder, stars, hole, blaze, thread, wind };
})();
