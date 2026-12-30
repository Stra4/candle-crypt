/* Candle Crypt — © 2026 Zengrove Games. All rights reserved. Not open source: see LICENSE. */
/* The look of the crypt: stones, doors, torches, light, and the plates of the readings. Only pictures, never a decision.
   1. It never calls Math.random() and never the game's rand(): a picture must not change a room, an enemy or the daily crypt.
      Its numbers come from numbers(seed), so a room looks the same every time you walk in.
   2. It knows nothing of the game: whatever it needs comes in as an argument. Everything is in game units (720 x 432).
   3. What does not move is painted once and kept: rooms, doors, rocks, stands, lights. Look.scale() throws it all away
      when the size of the canvas changes. */
const Look = (() => {
  const W = 720, H = 432, T = 48, CX = W / 2, CY = H / 2, FY = 15; // FY: where the face of the top wall starts
  const numbers = s => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
  /* colours of each area. floor/cap/face/frame: hue, saturation, lightness (floor also: how much the slabs differ). warm: the colour of the light */
  const AREA = {
    'The Crypt': { floor: [262, 11, 25, 5], grout: '#120d17', cap: [268, 14, 13], face: [268, 13, 22], frame: [270, 9, 38], warm: '255,158,70', k: 1 },
    'The Caverns': { floor: [30, 20, 23, 5], grout: '#120c07', cap: [26, 20, 11], face: [28, 20, 19], frame: [32, 16, 34], warm: '255,165,80', k: 1 },
    'Crystal Depths': { floor: [200, 24, 22, 5], grout: '#07111a', cap: [206, 26, 11], face: [204, 26, 20], frame: [200, 22, 38], warm: '214,226,240', k: .62 },
    'Magma Veins': { floor: [8, 24, 18, 4], grout: '#0c0504', cap: [8, 28, 9], face: [10, 26, 17], frame: [14, 22, 32], warm: '255,130,60', k: 1 },
    'The Core': { floor: [18, 44, 18, 4], grout: '#120501', cap: [18, 46, 10], face: [20, 44, 18], frame: [24, 40, 34], warm: '255,140,50', k: 1 }
  };
  const area = n => AREA[n] || AREA['The Crypt'];
  // a rounded box without ctx.roundRect, which older phones do not have
  const box = (c, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const fill = (c, x, y, w, h, r, f) => { box(c, x, y, w, h, r); c.fillStyle = f; c.fill(); };
  const oval = (c, x, y, rx, ry, f, a = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); };
  const poly = (c, p, f) => { c.fillStyle = f; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };

  /* ---------- pictures that are kept ---------- */
  let K = 1; const kept = new Map(), rooms = new Map(), spare = [];
  function scale(k) { k = Math.max(.5, Math.min(3, k)); if (Math.abs(k - K) < .01) return; K = k; kept.clear(); rooms.clear(); spare.length = 0; }
  /* A canvas is only a list of strokes until somebody shows it; then all of them are painted at once, and the game stands still for a moment.
     Showing it to a canvas of one pixel paints them now. Emptying that pixel lets go of the picture, or the next stroke would copy it whole. */
  const tiny = document.createElement('canvas'); tiny.width = tiny.height = 1; const tc = tiny.getContext('2d');
  const settle = s => { tc.drawImage(s, 0, 0, 1, 1, 0, 0, 1, 1); tiny.width = 1; };
  /* ahead of time: fn draws on the one pixel, only so that the small pictures it uses get made. One new picture per call; true: call again */
  let ahead = false, fresh = null; const none = { c: tiny, w: 1, h: 1, x: 0, y: 0 };
  function ready(fn) { ahead = true; fresh = null; try { fn(tc); } finally { ahead = false; tiny.width = 1; } if (fresh) settle(fresh); return !!fresh; }
  function sprite(key, w, h, paint) { let s = kept.get(key); if (!s) { if (ahead && fresh) return none; const c = document.createElement('canvas'); c.width = Math.ceil(w * K); c.height = Math.ceil(h * K); const g = c.getContext('2d'); g.scale(K, K); g.translate(w / 2, h / 2); const was = ahead; ahead = false; try { paint(g); } finally { ahead = was; } s = { c, w: c.width / K, h: c.height / K, x: w / 2, y: h / 2 }; kept.set(key, s); if (ahead) fresh = c; } return s; }
  const put = (c, s, x, y, k = 1) => c.drawImage(s.c, x - s.x * k, y - s.y * k, s.w * k, s.h * k);
  // a round light. rgb: '255,160,60'
  function glow(c, x, y, r, rgb, a) {
    if (a <= 0 || r <= 0) return; let s = kept.get('glow' + rgb);
    if (!s) { if (ahead && fresh) return; s = document.createElement('canvas'); s.width = s.height = 128; const g = s.getContext('2d'), q = g.createRadialGradient(64, 64, 1, 64, 64, 64); q.addColorStop(0, `rgba(${rgb},1)`); q.addColorStop(.5, `rgba(${rgb},.45)`); q.addColorStop(.8, `rgba(${rgb},.14)`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(0, 0, 128, 128); kept.set('glow' + rgb, s); if (ahead) fresh = s; }
    const o = c.globalAlpha; c.globalAlpha = o * Math.min(1, a); c.drawImage(s, x - r, y - r, 2 * r, 2 * r); c.globalAlpha = o;
  }

  /* ---------- fire ---------- */
  function flamePath(c, x, y, w, h, lean = 0) { c.beginPath(); c.moveTo(x + lean * w, y - h); c.bezierCurveTo(x + w * .5 + lean * w * .5, y - h * .5, x + w, y - h * .2, x + w * .86, y + h * .16); c.bezierCurveTo(x + w * .7, y + h * .46, x - w * .7, y + h * .46, x - w * .86, y + h * .16); c.bezierCurveTo(x - w, y - h * .2, x - w * .4 + lean * w * .5, y - h * .45, x + lean * w, y - h); c.closePath(); }
  // o: outer colour, i: inner colour (the flame colours a player has unlocked)
  function flame(c, x, y, s, t, o = '#ff7a1c', i = '#ffc044', lean) {
    const f = 1 + Math.sin(t * 21) * .05 + Math.sin(t * 9.3) * .05, l = lean === undefined ? Math.sin(t * 5.1) * .12 : lean;
    c.fillStyle = o; flamePath(c, x, y, 7 * s, 17 * s * f, l); c.fill(); c.fillStyle = i; flamePath(c, x, y + 1.6 * s, 4.8 * s, 11.6 * s * f, l * 1.2); c.fill(); c.fillStyle = 'rgba(255,255,240,.72)'; flamePath(c, x, y + 2.9 * s, 2.6 * s, 6.4 * s * f, l * 1.2); c.fill();
  }

  /* ---------- the room: floor, walls, and what makes an area a place ----------
     Build 50: a room can be painted a little at a time, one step per frame, so these are generators (function*): every `yield` ends a step.
     The strokes and the numbers R() come in the same order either way, so the picture is the same. all(): the whole thing at once */
  const all = g => { while (!g.next().done); };
  function slab(c, x, y, w, h, B, R) {
    const [H0, S0, L0, V] = B.floor, l = L0 + (R() - .5) * V * 1.6, h0 = H0 + (R() - .5) * 8;
    c.save(); box(c, x + 1.3, y + 1.3, w - 2.6, h - 2.6, 3 + R() * 3); c.fillStyle = hsl(h0, S0, l); c.fill(); c.clip();
    const g = c.createLinearGradient(x, y, x + w * .6, y + h); g.addColorStop(0, 'rgba(255,240,225,.075)'); g.addColorStop(.5, 'rgba(255,240,225,0)'); g.addColorStop(1, 'rgba(0,0,0,.16)'); c.fillStyle = g; c.fillRect(x, y, w, h);
    for (let i = 0; i < 3; i++) oval(c, x + R() * w, y + R() * h, 6 + R() * 16, 4 + R() * 9, R() < .5 ? 'rgba(0,0,0,.05)' : 'rgba(255,235,220,.03)', R() * 3);
    c.lineWidth = 2.2; c.strokeStyle = hsl(h0, S0 + 4, l + 9, .55); c.beginPath(); c.moveTo(x + 2.4, y + h - 5); c.lineTo(x + 2.4, y + 2.4); c.lineTo(x + w - 5, y + 2.4); c.stroke();
    c.lineWidth = 2.6; c.strokeStyle = 'rgba(0,0,0,.34)'; c.beginPath(); c.moveTo(x + w - 2.2, y + 5); c.lineTo(x + w - 2.2, y + h - 2.2); c.lineTo(x + 5, y + h - 2.2); c.stroke();
    if (R() < .2) { // a crack
      let px = x + w * (.2 + R() * .6), py = y + 2, a = 1.2 + R() * .8; const P = [[px, py]]; c.lineWidth = 1.3;
      for (let i = 0; i < 6; i++) { a += (R() - .5) * 1.2; px += Math.cos(a) * 9; py += Math.sin(a) * 9; P.push([px, py]); }
      for (const [o, col] of [[0, 'rgba(0,0,0,.5)'], [1, 'rgba(255,240,225,.09)']]) { c.strokeStyle = col; c.beginPath(); P.forEach(([u, v], i) => i ? c.lineTo(u + o, v + o) : c.moveTo(u + o, v + o)); c.stroke(); }
    }
    c.restore();
    if (R() < .1) { const cx = x + (R() < .5 ? 2 : w - 2), cy = y + (R() < .5 ? 2 : h - 2); oval(c, cx, cy, 3 + R() * 3, 3 + R() * 3, B.grout); } // a broken corner
  }
  // the dying sun, carved in the floor of the first room and of every boss: the story of the game
  function* sun(c, x, y, k) {
    for (const [o, col] of [[1.4, 'rgba(255,236,214,.13)'], [0, 'rgba(0,0,0,.42)']]) {
      c.save(); c.translate(o, o); c.strokeStyle = col; c.lineWidth = 2.4; c.lineCap = 'round'; for (const r of [86, 78, 30]) { c.beginPath(); c.arc(x, y, r * k, 0, 7); c.stroke(); }
      for (let i = 0; i < 16; i++) { if (i === 3 || i === 4 || i === 10) continue; const a = i / 16 * 6.2832, l = i % 2 ? 56 : 68; c.beginPath(); c.moveTo(x + Math.cos(a - .07) * 38 * k, y + Math.sin(a - .07) * 38 * k); c.lineTo(x + Math.cos(a) * l * k, y + Math.sin(a) * l * k); c.lineTo(x + Math.cos(a + .07) * 38 * k, y + Math.sin(a + .07) * 38 * k); c.stroke(); }
      c.beginPath(); c.moveTo(x, y - 15 * k); c.quadraticCurveTo(x + 12 * k, y - k, x + 8 * k, y + 8 * k); c.arc(x, y + 7 * k, 8 * k, .2, Math.PI - .2); c.quadraticCurveTo(x - 12 * k, y - k, x, y - 15 * k); c.stroke(); c.restore(); yield;
    }
  }
  function* floor(c, B, R, emblem) {
    yield; c.fillStyle = B.grout; c.fillRect(T, T, W - 2 * T, H - 2 * T); yield; let done = 0; const used = Array.from({ length: 7 }, () => Array(13).fill(0));
    for (let r = 0; r < 7; r++) for (let k = 0; k < 13; k++) {
      if (used[r][k]) continue; let w = 1, h = 1; const q = R(), fits = (a, b) => { if (r + b > 7 || k + a > 13) return false; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) if (used[r + j][k + i]) return false; return true; };
      if (q < .26 && fits(2, 1)) w = 2; else if (q < .42 && fits(1, 2)) h = 2; else if (q < .47 && fits(2, 2)) w = h = 2;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used[r + j][k + i] = 1; slab(c, T + k * T, T + r * T, w * T, h * T, B, R); if ((done += w * h) >= 5) { done = 0; yield; }
    }
    if (emblem) { yield; yield* sun(c, CX, CY, emblem); }
  }
  // darker towards the walls, and the shadow the top wall throws
  function* shade(c) {
    let g = c.createRadialGradient(CX, CY, 90, CX, CY, 390); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.42)'); const q = c.canvas.height / H, cut = i => i === 0 ? T : i === 5 ? H - T : Math.round((T + (H - 2 * T) * i / 5) * q) / q; for (let i = 0; i < 5; i++) { c.fillStyle = g; c.fillRect(T, cut(i), W - 2 * T, cut(i + 1) - cut(i)); yield; } // five bands that meet between two rows of pixels
    g = c.createLinearGradient(0, T, 0, T + 30); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(.35, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(T, T, W - 2 * T, 30);
    g = c.createLinearGradient(T, 0, T + 16, 0); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(T, T, 16, H - 2 * T);
    g = c.createLinearGradient(W - T, 0, W - T - 12, 0); g.addColorStop(0, 'rgba(0,0,0,.32)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(W - T - 12, T, 12, H - 2 * T);
  }
  // the top of a wall, seen from above
  function* capStones(c, x0, y0, w, h, B, R, up = 0) {
    const [H0, S0, L] = B.cap, L0 = L + up; let n = 0; c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); c.fillStyle = hsl(H0, S0, L0 - 6); c.fillRect(x0, y0, w, h);
    for (let r = Math.floor(y0 / 24), y = r * 24; y < y0 + h; y += 24, r++) { if (n > 40) { n = 0; yield; } for (let x = Math.floor(x0 / 40) * 40 - (r & 1 ? 20 : 0); x < x0 + w; x += 40) {
      n++; const l = L0 + (R() - .5) * 3.4; fill(c, x + 1.2, y + 1.2, 37.6, 21.6, 3.5, hsl(H0 + (R() - .5) * 8, S0, l)); c.strokeStyle = hsl(H0, S0, l + 6, .5); c.lineWidth = 1.3; c.beginPath(); c.moveTo(x + 3, y + 20); c.lineTo(x + 3, y + 3); c.lineTo(x + 36, y + 3); c.stroke();
    } } c.restore();
  }
  // the side of a wall that looks at you
  function face(c, x0, y0, w, h, B, R) {
    const [H0, S0, L0] = B.face, rh = h / 3; c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); c.fillStyle = hsl(H0, S0 + 4, Math.max(2, L0 - 14)); c.fillRect(x0, y0, w, h);
    for (let r = 0; r < 3; r++) for (let x = x0 - (r & 1 ? 16 : 0); x < x0 + w;) { const bw = 26 + R() * 12, l = L0 + (R() - .5) * 5 - r * 1.6; fill(c, x + .9, y0 + r * rh + .9, bw - 1.8, rh - 1.8, 2.4, hsl(H0 + (R() - .5) * 8, S0, l)); c.strokeStyle = hsl(H0, S0, l + 9, .6); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + 2.5, y0 + r * rh + 2); c.lineTo(x + bw - 2.5, y0 + r * rh + 2); c.stroke(); x += bw; }
    const g = c.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, 'rgba(0,0,0,.12)'); g.addColorStop(.25, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.34)'); c.fillStyle = g; c.fillRect(x0, y0, w, h); c.restore();
  }
  function* outerWalls(c, B, R) {
    yield* capStones(c, 0, 0, W, FY, B, R); yield* capStones(c, 0, FY, T, H - FY, B, R); yield; yield* capStones(c, W - T, FY, T, H - FY, B, R); yield; yield* capStones(c, T, H - T, W - 2 * T, T, B, R); yield; face(c, T - 1, FY, W - 2 * T + 2, T - FY, B, R); yield;
    c.strokeStyle = hsl(B.cap[0], B.cap[1], B.cap[2] + 13); c.lineWidth = 2; c.beginPath(); c.moveTo(T - 1, H - T + 1.5); c.lineTo(W - T + 1, H - T + 1.5); c.stroke();
    c.globalAlpha = .75; c.beginPath(); c.moveTo(T - 1.5, FY); c.lineTo(T - 1.5, H - T + 1); c.moveTo(W - T + 1.5, FY); c.lineTo(W - T + 1.5, H - T + 1); c.moveTo(T - 1, FY - 1); c.lineTo(W - T + 1, FY - 1); c.stroke(); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(0,0,0,.75)'; c.lineWidth = 2.5; c.strokeRect(T - .2, T - .2, W - 2 * T + .4, H - 2 * T + .4);
  }
  /* walls inside a room (rocks with .wall): painted together, with a light rim, so that it is clear they stand in the way */
  function* innerWalls(c, walls, B, R) {
    if (!walls.length) return; const S = new Set(walls.map(k => k.x + ',' + k.y)), has = (x, y) => S.has(x + ',' + y) || x < T || y < T || x >= W - T || y >= H - T, rim = hsl(B.cap[0], B.cap[1] + 4, B.cap[2] + 30), F = 19;
    for (const k of walls) if (!has(k.x, k.y + T)) { const g = c.createLinearGradient(0, k.y + T, 0, k.y + T + 16); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(k.x, k.y + T, T, 16); }
    c.save(); c.beginPath(); for (const k of walls) { const dn = !has(k.x, k.y + T); c.rect(k.x, k.y - 4, T, T + 4 - (dn ? F : 0)); } c.clip(); let x0 = W, y0 = H, x1 = 0, y1 = 0; for (const k of walls) { x0 = Math.min(x0, k.x); y0 = Math.min(y0, k.y); x1 = Math.max(x1, k.x + T); y1 = Math.max(y1, k.y + T); } yield* capStones(c, x0, y0 - 4, x1 - x0, y1 - y0 + 4, B, R, 11); c.restore(); yield;
    const row = [...walls].sort((a, b) => a.y - b.y || a.x - b.x); for (let i = 0; i < row.length; i++) { const k = row[i]; if (has(k.x, k.y + T)) continue; let n = 1; while (row[i + n] && row[i + n].y === k.y && row[i + n].x === k.x + n * T && !has(row[i + n].x, k.y + T)) n++; face(c, k.x, k.y + T - F, n * T, F, B, R); c.fillStyle = rim; c.fillRect(k.x, k.y + T - F - 2, n * T, 2.2); i += n - 1; yield; }
    for (const k of walls) { const dn = !has(k.x, k.y + T), Y = k.y - 4, h = T + 4 - (dn ? F : 0), edge = (x, y, w, q, col) => { c.fillStyle = col; c.fillRect(x, y, w, q); }, d = 'rgba(0,0,0,.7)'; if (!has(k.x, k.y - T)) { edge(k.x, Y - 2, T, 2, d); edge(k.x, Y, T, 2.2, rim); } if (!has(k.x - T, k.y)) { edge(k.x - 2, Y, 2, h + (dn ? F : 0), d); edge(k.x, Y, 2, h, rim); } if (!has(k.x + T, k.y)) { edge(k.x + T, Y, 2, h + (dn ? F : 0), d); edge(k.x + T - 2, Y, 2, h, rim); } }
  }

  /* small things. Only flat things lie on the floor: the candle can walk over them. What stands, stands against the top wall */
  function skull(c, x, y, s, col = '#cfc3b2') {
    c.save(); c.translate(x, y); c.scale(s, s); oval(c, 0, 8, 9, 3, 'rgba(0,0,0,.35)'); c.fillStyle = col; c.beginPath(); c.arc(0, -1, 8, 0, 7); c.fill(); fill(c, -5, 3, 10, 6.5, 2, col); c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.arc(3, 1, 7, -1, 1.6); c.fill();
    oval(c, -3.1, 0, 2.2, 2.6, '#1a1118'); oval(c, 3.1, 0, 2.2, 2.6, '#1a1118'); poly(c, [[0, 2.2], [-1.2, 4.4], [1.2, 4.4]], '#1a1118'); c.fillRect(-2.6, 6.2, 1, 3); c.fillRect(-.4, 6.2, 1, 3); c.fillRect(1.9, 6.2, 1, 3); c.restore();
  }
  function bone(c, x, y, a, l) { c.save(); c.translate(x, y); c.rotate(a); c.lineCap = 'round'; for (const [o, col, w] of [[1.6, 'rgba(0,0,0,.35)', 4], [0, '#b9ac9b', 3]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(-l / 2, o); c.lineTo(l / 2, o); c.stroke(); } for (const s of [-1, 1]) for (const t of [-1, 1]) oval(c, s * l / 2, t * 1.8, 2.2, 2.2, '#cfc3b2'); c.restore(); }
  function puddle(c, x, y, s) { // a candle that burnt down, long ago
    c.save(); c.translate(x, y); c.scale(s, s); oval(c, 0, 3, 17, 7.4, 'rgba(0,0,0,.3)'); c.fillStyle = '#a8977b'; c.beginPath(); for (let i = 0; i <= 10; i++) { const a = i / 10 * 6.283, r = 13 + ((i * 37) % 5); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r * .46); } c.fill(); oval(c, -1, -1, 10, 4.2, '#c9b894'); oval(c, 0, -2.4, 5.6, 2.8, '#ddcfae'); c.strokeStyle = '#241a1c'; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -3); c.quadraticCurveTo(.6, -6, 2.4, -7); c.stroke(); c.restore();
  }
  function web(c, x, y, sx, sy) {
    c.save(); c.translate(x, y); c.scale(sx, sy); c.strokeStyle = 'rgba(220,212,232,.2)'; c.lineWidth = 1; const A = [.05, .42, .8, 1.17, 1.52]; for (const a of A) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 44, Math.sin(a) * 44); c.stroke(); }
    for (const r of [13, 23, 33]) { c.beginPath(); A.forEach((a, i) => { const px = Math.cos(a) * r, py = Math.sin(a) * r; if (!i) c.moveTo(px, py); else { const b = (A[i - 1] + a) / 2; c.quadraticCurveTo(Math.cos(b) * r * .86, Math.sin(b) * r * .86, px, py); } }); c.stroke(); } c.restore();
  }
  function niche(c, x, B, what) {
    const w = 26, y = FY + 4, arch = (d, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(x - w / 2 - d, T - 1); c.lineTo(x - w / 2 - d, y + 9); c.arc(x, y + 9, w / 2 + d, Math.PI, 0); c.lineTo(x + w / 2 + d, T - 1); c.fill(); };
    arch(3, hsl(B.frame[0], B.frame[1], B.frame[2] - 12)); c.strokeStyle = 'rgba(255,240,225,.12)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y + 9, w / 2 + 2.4, Math.PI, 0); c.stroke(); arch(0, '#0b070f');
    if (what === 0) skull(c, x, T - 11, .82);
    else if (what === 1) { c.fillStyle = '#6d5a63'; c.beginPath(); c.moveTo(x - 6, T - 3); c.quadraticCurveTo(x - 10, T - 14, x - 4, T - 19); c.lineTo(x + 4, T - 19); c.quadraticCurveTo(x + 10, T - 14, x + 6, T - 3); c.fill(); c.fillStyle = '#8a7580'; c.fillRect(x - 5, T - 21, 10, 3); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x - 4, T - 15, 2, 9); }
    else for (const [dx, h] of [[-7, 8], [0, 13], [7, 6]]) { fill(c, x + dx - 2.6, T - 3 - h, 5.2, h, 1.6, '#d8c8a6'); c.strokeStyle = '#2a1d20'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + dx, T - 3 - h); c.lineTo(x + dx + .6, T - 6 - h); c.stroke(); }
  }
  function banner(c, x) {
    const y = FY + 1, p = d => [[x - 11 + d, y + 2], [x + 11, y + 2], [x + 11, T + 6], [x + 5, T + 1], [x, T + 7]]; c.fillStyle = '#1b1220'; c.fillRect(x - 14, y, 28, 2.6); poly(c, [...p(0), [x - 5, T + 1], [x - 11, T + 6]], '#5c2430'); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x + 4, y + 2, 7, T - y - 1);
    c.strokeStyle = '#d99a3a'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y + 15, 4.6, 0, 7); c.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; c.beginPath(); c.moveTo(x + Math.cos(a) * 6.4, y + 15 + Math.sin(a) * 6.4); c.lineTo(x + Math.cos(a) * 9, y + 15 + Math.sin(a) * 9); c.stroke(); }
  }
  function crystals(c, x, y, a, s, col) { // a = the way they grow, so they are right on every wall
    c.save(); c.translate(x, y); c.rotate(a); const g = c.createRadialGradient(0, -6 * s, 1, 0, -6 * s, 26 * s); g.addColorStop(0, col + '44'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(-26 * s, -32 * s, 52 * s, 52 * s);
    for (const [dx, h, w, r] of [[-8, 15, 4.4, -.3], [7, 19, 5, .24], [0, 27, 6.4, 0]]) { c.save(); c.translate(dx * s, 0); c.rotate(r); c.scale(s, s); gem(c, w, h, col); c.restore(); } c.restore();
  }
  function gem(c, w, h, col) { poly(c, [[-w, 0], [-w * .8, -h * .62], [0, -h], [w * .8, -h * .62], [w, 0]], col); poly(c, [[-w * .8, -h * .62], [0, -h], [0, 0], [-w, 0]], 'rgba(255,255,255,.38)'); poly(c, [[w * .8, -h * .62], [0, -h], [0, 0], [w, 0]], 'rgba(0,0,30,.22)'); }
  function rug(c, x, y, w, h, a, b, g) {
    fill(c, x - w / 2 + 2, y - h / 2 + 4, w, h, 5, 'rgba(0,0,0,.35)'); fill(c, x - w / 2, y - h / 2, w, h, 5, a); c.strokeStyle = g; c.lineWidth = 2; box(c, x - w / 2 + 7, y - h / 2 + 7, w - 14, h - 14, 3); c.stroke(); fill(c, x - w / 2 + 12, y - h / 2 + 12, w - 24, h - 24, 2, b);
    c.lineWidth = 1.5; for (const s of [-1, 1]) for (let v = y - h / 2 + 3; v < y + h / 2 - 1; v += 4.4) { c.beginPath(); c.moveTo(x + s * w / 2, v); c.lineTo(x + s * (w / 2 + 6), v + (v * 7 % 3) - 1); c.stroke(); }
  }
  function crate(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s); oval(c, 0, 17, 21, 6, 'rgba(0,0,0,.4)'); fill(c, -17, -14, 34, 32, 2.5, '#3c2415'); fill(c, -15.4, -12.6, 30.8, 8, 1.4, '#7a5030'); for (let i = 0; i < 4; i++) { c.fillStyle = i & 1 ? '#684327' : '#5c3a21'; c.fillRect(-15.4 + i * 7.7, -3.6, 7, 20); }
    for (const [col, w] of [['#3c2415', 3.4], ['#8a5c36', 2]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(-14, 15.6); c.lineTo(14, -2.6); c.stroke(); } for (const [dx, h] of [[-9, 9], [-2, 13], [5, 7], [10, 11]]) { fill(c, dx - 2.6, -12 - h, 5.2, h + 1, 1.6, '#e6d9bb'); c.strokeStyle = '#2a1a18'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(dx, -12 - h); c.lineTo(dx + .6, -15 - h); c.stroke(); } c.restore();
  }
  function pot(c, x, y, s, col) {
    const body = (d, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(-7 - d, 11.6 + d); c.bezierCurveTo(-15 - 2 * d, 2, -8 - d, -8 - d, -5 - d, -11 - d); c.lineTo(5 + d, -11 - d); c.bezierCurveTo(8 + d, -8 - d, 15 + 2 * d, 2, 7 + d, 11.6 + d); c.fill(); };
    c.save(); c.translate(x, y); c.scale(s, s); oval(c, 0, 13, 14, 4.6, 'rgba(0,0,0,.4)'); body(1.4, '#1c1017'); body(0, col); oval(c, -6, 0, 2.2, 6, 'rgba(255,240,220,.22)', .2); fill(c, -8, -15, 16, 4.6, 2, '#1c1017'); c.restore();
  }
  function special(c, type) {
    if (type === 'shop') { rug(c, CX, T + 172, 336, 104, '#4a1c28', '#5d2431', '#d0923c'); }
    if (type === 'item') {
      for (const [r, w, a] of [[92, 3, .75], [84, 1.4, .5]]) for (const [col, q] of [['rgba(0,0,0,.5)', w + 2], [`rgba(226,170,70,${a})`, w]]) { c.strokeStyle = col; c.lineWidth = q; c.beginPath(); c.ellipse(CX, CY + 6, r * 1.75, r * .86, 0, 0, 7); c.stroke(); }
      for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, x = CX + Math.cos(a) * 154, y = CY + 6 + Math.sin(a) * 75.7; poly(c, [[x, y - 3.4], [x + 3.4, y], [x, y + 3.4], [x - 3.4, y]], 'rgba(226,170,70,.8)'); }
    }
    if (type === 'altar') rug(c, CX, CY + 74, 86, 170, '#3f1426', '#521b30', '#b5703a');
  }
  function* decor(c, n, B, R, type, taken) {
    const clear = x => !taken.some(s => Math.abs(s - x) < 34), spots = [226, 276, 444, 494].filter(clear), quiet = type === 'shop' || type === 'altar'; // nothing behind the readings in the two top corners
    if (type === 'shop') { if (clear(500)) crate(c, 500, T - 7, .92); /* none on the left: the stall stands there */ if (clear(464)) pot(c, 464, T - 3, .9, '#7a5a68'); }
    if (n === 'The Crypt') {
      if (type !== 'shop') for (const x of spots) { const q = R(), k = Math.floor(R() * 3); if (q < .5) niche(c, x, B, k); else if (q < .74) banner(c, x); }
      yield;
      web(c, T + 1, T + 1, 1, 1); if (R() < .7) web(c, W - T - 1, T + 1, -1, 1); if (R() < .4) web(c, T + 1, H - T - 1, .8, -.8);
      if (!quiet) { const s = [[96, 344], [624, 344], [624, 92], [96, 96]], i = Math.floor(R() * 4), [x, y] = s[i], [u, v] = s[(i + 1) % 4], [p, q] = s[(i + 2) % 4]; bone(c, x - 9, y + 5, .5 + R(), 15); bone(c, x + 8, y + 7, 2.2 + R(), 14); skull(c, x, y, .8); puddle(c, u, v + 4, .95); if (R() < .6) puddle(c, p + 14, q - 6, .7); bone(c, 250 + R() * 220, 330 + R() * 20, R() * 3, 15); }
      yield;
      for (let i = 0; i < 16; i++) { const x = T + 8 + R() * (W - 2 * T - 16), y = T + 8 + R() * (H - 2 * T - 16), s = 1 + R() * 2; oval(c, x + 1, y + 1.4, s + .6, s * .7, 'rgba(0,0,0,.35)'); oval(c, x, y, s, s * .7, hsl(B.floor[0], B.floor[1], B.floor[2] + 14)); }
    }
    if (n === 'The Caverns') {
      c.lineCap = 'round'; for (let i = 0; i < 14; i++) { let x = T + 14 + R() * (W - 2 * T - 28), y = FY + 2, w = 2.4 + R() * 2.6; const col = hsl(26 + R() * 8, 34, 20 + R() * 9); for (let j = 0; j < 5; j++) { const u = x + (R() - .5) * 16, v = y + 8 + R() * 9; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke(); x = u; y = v; w *= .78; } }
      yield;
      for (let i = 0; i < 9; i++) { const x = T + 20 + R() * (W - 2 * T - 40), y = T + 30 + R() * (H - 2 * T - 50), s = 14 + R() * 20; for (let j = 0; j < 16; j++) { const r = 1.6 + R() * 3.4; oval(c, x + (R() - .5) * s * 2, y + (R() - .5) * s, r, r, `hsla(${88 + R() * 14},34%,${22 + R() * 12}%,.5)`); } if (i % 3 === 2) yield; }
      for (let i = 0; i < 5; i++) { const side = i & 1, x = side ? W - T - 24 + R() * 6 : T + 12 + R() * 6, y = 96 + R() * 260; if (Math.abs(y - CY) < 44) continue; for (const [dx, h, r] of [[-5, 7, 5], [4, 10, 6.4], [11, 5, 4]]) { oval(c, x + dx, y + 2, r * .8, 2.6, 'rgba(0,0,0,.3)'); fill(c, x + dx - 1.8, y - h, 3.6, h + 1, 1.6, '#cdbb98'); c.fillStyle = '#8a5a34'; c.beginPath(); c.ellipse(x + dx, y - h, r, r * .72, 0, Math.PI, 0); c.fill(); oval(c, x + dx - r * .25, y - h - r * .3, r * .34, r * .16, '#b98654', -.3); } }
    }
    if (n === 'Crystal Depths') { const C = ['#5fd3e8', '#7f9cff', '#a87fff'], col = () => C[Math.floor(R() * 3)]; for (const x of [84, 226, 284, 436, 494, 560, 636]) if (clear(x) && R() < .7) crystals(c, x, T + 1, Math.PI, .62 + R() * .3, col()); yield; for (const y of [104, 148, 284, 336]) { if (R() < .65) crystals(c, T + 1, y, Math.PI / 2, .7 + R() * .3, col()); if (R() < .65) crystals(c, W - T - 1, y, -Math.PI / 2, .7 + R() * .3, col()); } yield; for (const x of [96, 250, 470, 630]) if (R() < .65) crystals(c, x, H - T - 1, 0, .7 + R() * .35, col()); }
    if (n === 'Magma Veins' || n === 'The Core') { // veins of fire between the stones: thin, so that nobody takes them for lava
      c.lineCap = c.lineJoin = 'round'; for (let i = 0; i < 9; i++) { let x = T + 30 + R() * (W - 2 * T - 60), y = T + 30 + R() * (H - 2 * T - 60), a = R() * 6.28; const P = [[x, y]]; for (let j = 0; j < 7; j++) { a += (R() - .5) * 1.5; x += Math.cos(a) * (9 + R() * 9); y += Math.sin(a) * (7 + R() * 8); if (x < T + 6 || x > W - T - 6 || y < T + 8 || y > H - T - 6) break; P.push([x, y]); }
        for (const [w, col] of [[8, 'rgba(255,80,20,.09)'], [4, 'rgba(20,4,2,.9)'], [1.8, '#c4430f'], [.8, '#ffb45a']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); P.forEach(([u, v], j) => j ? c.lineTo(u, v) : c.moveTo(u, v)); c.stroke(); } if (i % 3 === 2) yield; } }
  }
  function* paint(c, o) {
    const B = area(o.area), R = numbers(o.seed); yield* floor(c, B, R, o.type === 'boss' ? 1.32 : o.type === 'start' ? 1 : 0); yield; special(c, o.type); yield;
    yield* shade(c); yield; yield* outerWalls(c, B, R); yield; yield* decor(c, o.area, B, R, o.type, o.torches); yield; yield* innerWalls(c, o.walls, B, R);
  }
  /* the whole room as one picture. o: {id, area, seed, type, walls:[{x,y}], torches:[x of the torches on the top wall]}.
     room(o): the finished picture, always; what prepare() has not reached yet is painted now.
     prepare(o): one small step of it, really painted; false when nothing is left to do. keep(ids): throws every other room away */
  function begin(o) {
    let r = rooms.get(o.id); if (r) return r; const s = spare.pop() || blank(), c = s.getContext('2d'); c.save(); c.scale(s.width / W, s.height / H);
    r = { s, it: paint(c, o) }; rooms.set(o.id, r); return r;
  }
  /* A new canvas of this size costs as much as a few steps, so a room that is thrown away leaves its canvas, black again, to the next one.
     stock(n): makes them ready, up to n canvases with the rooms counted in */
  function blank() { const s = document.createElement('canvas'); s.width = Math.round(W * K); s.height = Math.round(H * K); const c = s.getContext('2d', { alpha: false }); /* nothing shows through a room: quicker to put on the screen */ c.fillRect(0, 0, s.width, s.height); settle(s); return s; }
  function stock(n) { while (spare.length + rooms.size < n) spare.push(blank()); }
  function room(o) { const r = begin(o); if (r.it) { all(r.it); r.it = null; } return r.s; }
  function prepare(o) { const r = begin(o); if (!r.it) return false; if (r.it.next().done) r.it = null; settle(r.s); return true; }
  function keep(ids) { for (const id of rooms.keys()) if (!ids.includes(id)) { const { s } = rooms.get(id), c = s.getContext('2d'); rooms.delete(id); if (spare.length > 3) continue; for (let i = 0; i < 12; i++) c.restore(); /* a room left half painted */ c.fillRect(0, 0, s.width, s.height); spare.push(s); } }
  // the stones around the room, for screens of another shape
  function wallPattern(ctx, n) { const t = document.createElement('canvas'); t.width = 160; t.height = 96; const c = t.getContext('2d'); c.scale(2, 2); all(capStones(c, 0, 0, 80, 48, area(n), numbers(5))); const p = ctx.createPattern(t, 'repeat'); try { p.setTransform(new DOMMatrix().scale(.5)); } catch (e) { return null; } return p; }

  /* ---------- doors ---------- */
  const KIND = { boss: ['#7d2230', '#ff4a52'], item: ['#a07a26', '#ffd35a'], shop: ['#2f7350', '#7fe6a4'], altar: ['#8a4a34', '#ffb08a'] };
  /* dir: n s e w · kind: what is behind it (boss, item, shop, altar, or null) · state: 'open', 'shut' (iron bars) or 'sealed' (wood; the game puts the wax seal on it) */
  function door(ctx, dir, x, y, n, kind, state) {
    put(ctx, sprite(['door', n, dir, kind, state].join(), 88, 88, c => {
      const F = area(n).frame, B = area(n), st = l => hsl(F[0], F[1], F[2] + l), k = KIND[kind], flat = dir !== 'n', top = flat ? -25 : -22; c.rotate({ n: 0, s: Math.PI, w: -Math.PI / 2, e: Math.PI / 2 }[dir]); // painted as the top door, then turned
      fill(c, -37, top - 1, 74, 24 - top, 6, 'rgba(0,0,0,.35)'); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const h = (24 - top) / 4, X = s > 0 ? 25 : -36; fill(c, X, top + h * i + .6, 11, h - 1.2, 2.4, st((i & 1 ? -5 : 0) - (s > 0 ? 5 : 0))); c.strokeStyle = 'rgba(255,240,225,.16)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(X + 2, top + h * i + 2); c.lineTo(X + 9, top + h * i + 2); c.stroke(); }
      const g = c.createLinearGradient(0, -24, 0, 24); g.addColorStop(0, '#020104'); g.addColorStop(.55, '#07040a'); g.addColorStop(1, hsl(B.floor[0], B.floor[1], Math.max(3, B.floor[2] - 10))); c.fillStyle = g; c.beginPath(); if (flat) c.rect(-25, -26, 50, 50); else { c.moveTo(-25, 24); c.lineTo(-25, 2); c.arc(0, 2, 25, Math.PI, 0); c.lineTo(25, 24); } c.fill();
      if (!flat) for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 7 + .02, b = Math.PI + (i + 1) * Math.PI / 7 - .02; c.fillStyle = st(i === 3 ? 9 : i & 1 ? -4 : 1); c.beginPath(); c.arc(0, 2, 36, a, b); c.arc(0, 2, 25.5, b, a, true); c.closePath(); c.fill(); }
      fill(c, -25, 19, 50, 6, 2, st(-8)); c.fillStyle = 'rgba(255,240,225,.14)'; c.fillRect(-23, 19.6, 46, 1.3);
      if (k) { for (const s of [-1, 1]) { fill(c, s > 0 ? 26.4 : -34.6, flat ? -22 : -2, 8.2, flat ? 42 : 22, 2, k[0]); oval(c, s * 30.5, flat ? -1 : 6, 2.5, 2.5, k[1]); } const q = c.createRadialGradient(0, 8, 2, 0, 8, 32); q.addColorStop(0, k[1] + '44'); q.addColorStop(1, k[1] + '00'); c.fillStyle = q; c.fillRect(-25, -24, 50, 48); }
      const y0 = flat ? -26 : -22; if (state === 'sealed') { for (let i = 0; i < 5; i++) { c.fillStyle = i & 1 ? '#573722' : '#634027'; c.fillRect(-25 + i * 10, flat ? -26 : -14, 9.2, flat ? 46 : 34); } for (const q of flat ? [-20, 8] : [-9, 10]) { c.fillStyle = '#2b2630'; c.fillRect(-25, q, 50, 5); c.fillStyle = '#4a4352'; c.fillRect(-25, q, 50, 1.4); } }
      else if (state === 'shut') { for (let i = 0; i < 5; i++) { const X = -20 + i * 10; fill(c, X - 2.6, y0, 5.2, 20 - y0, 2, '#1b1720'); fill(c, X - 1.9, y0, 2.1, 20 - y0 - 2, 1, '#6a6272'); } for (const q of [-8, 8]) { c.fillStyle = '#1b1720'; c.fillRect(-25, q - 2, 50, 4.6); c.fillStyle = '#6a6272'; c.fillRect(-25, q - 1.6, 50, 1.4); } }
    }), x, y);
  }

  /* ---------- torches ---------- */
  function torch(ctx, x, y, lit, t) {
    const top = y < T, Y = top ? y - 5 : y; if (lit) glow(ctx, x, y - 10, 66, '255,150,50', .3);
    put(ctx, sprite('torch', 24, 36, c => { fill(c, -6, 4, 12, 7, 2.4, '#17131b'); fill(c, -6, 4, 12, 2.2, 1.1, '#4b4452'); poly(c, [[-3.6, -8], [3.6, -8], [2, 13], [-2, 13]], '#5b3a20'); poly(c, [[-3.6, -8], [-1, -8], [-.6, 13], [-2, 13]], '#87592f'); fill(c, -5, -11, 10, 5, 1.8, '#2b2630'); fill(c, -5, -11, 10, 1.6, .8, '#57505f'); }), x, Y);
    if (lit) flame(ctx, x, Y - 13, .95, t + x); else oval(ctx, x, Y - 11, 2.2, 2.2, `rgba(255,120,40,${.35 + .25 * Math.sin(t * 3 + x)})`);
  }

  /* ---------- what stands in the way ---------- */
  function rock(ctx, x, y, n) { // x, y: the corner of its tile
    const v = (x / T * 7 + y / T * 13) % 6; put(ctx, sprite('rock' + n + v, 60, 64, c => {
      const B = area(n), R = numbers(v * 97 + 11), [h0, s0, l0] = [B.floor[0], B.floor[1] + 2, B.floor[2] + 13], col = (l, a = 1) => hsl(h0, s0, l0 + l, a); oval(c, 0, 15, 21, 7, 'rgba(0,0,0,.36)');
      if (n === 'The Crypt' && v < 2) { // a gravestone
        const top = (x0, x1, y1, yy, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(x0, y1); c.lineTo(x0, yy); c.arc((x0 + x1) / 2, yy, (x1 - x0) / 2, Math.PI, 0); c.lineTo(x1, y1); c.fill(); }; top(-15, 15, 16, -6, col(-13)); top(-15, 12, 12, -8, col(0)); c.strokeStyle = col(12, .8); c.lineWidth = 1.6; c.beginPath(); c.arc(-1.5, -8, 12.4, Math.PI * 1.02, Math.PI * 1.7); c.stroke();
        c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); c.moveTo(-6, 5); c.lineTo(3, 5); c.moveTo(-1.5, 5); c.lineTo(-1.5, -3); c.stroke(); c.beginPath(); c.ellipse(-1.5, -8.4, 2.4, 4.2, 0, 0, 7); c.stroke(); fill(c, -19, 11, 38, 7, 3, col(-16)); fill(c, -19, 11, 38, 3, 1.5, col(-6)); return;
      }
      if (n === 'The Crypt' && v < 4) { // a broken pillar
        fill(c, -19, 7, 38, 11, 3, col(-14)); fill(c, -19, 7, 38, 4.5, 2, col(-3)); c.fillStyle = col(-8); c.fillRect(-14, -9, 28, 17); for (let i = 0; i < 4; i++) { c.fillStyle = col(i < 2 ? 2 - i * 3 : -9 - i * 2); c.fillRect(-14 + i * 7, -9, 5.6, 17); } poly(c, v < 3 ? [[-14, -8], [-10, -15], [-2, -11], [5, -17], [14, -9], [9, -5], [-8, -5]] : [[-14, -8], [-7, -17], [1, -12], [9, -14], [14, -9], [9, -5], [-8, -5]], col(6)); oval(c, 1, -9, 7, 2.6, col(-6)); return;
      }
      const P = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .2, r = 17 + R() * 5; P.push([Math.cos(a) * r * 1.02, 1 + Math.sin(a) * r * .86]); }
      c.lineJoin = 'round'; for (const [dx, dy, k, l] of [[0, 1.5, 1, -15], [-1.4, -2.6, .86, -3], [-4, -7, .52, 7]]) { poly(c, P.map(([a, b]) => [a * k + dx, b * k + dy]), col(l)); c.strokeStyle = col(l); c.lineWidth = 4; c.stroke(); } // a lit side and a dark side
      c.strokeStyle = 'rgba(0,0,0,.34)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(4, -6); c.lineTo(8, 1); c.lineTo(5, 8); c.moveTo(8, 1); c.lineTo(13, 3); c.stroke();
      if (n === 'Crystal Depths') for (const [dx, h, w, r, cc] of [[-7, 17, 4.5, -.3, '#5fb8d8'], [3, 24, 5.5, .12, '#7fe0f0']]) { c.save(); c.translate(dx, -3); c.rotate(r); gem(c, w, h, cc); c.restore(); }
      if (n === 'Magma Veins' || n === 'The Core') { c.strokeStyle = '#ff7a2a'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-12, 6); c.lineTo(-5, 1); c.lineTo(-1, 9); c.lineTo(4, 12); c.stroke(); }
    }), x + T / 2, y + T / 2);
  }
  // a pool that broke through the floor. It still fills its tile: the edge you see is the edge that burns
  function lava(ctx, x, y, t) {
    const X = x + T / 2, Y = y + T / 2, v = (x / T * 5 + y / T * 3) % 4; glow(ctx, X, Y, 46, '255,96,30', .45);
    put(ctx, sprite('lava' + v, 64, 64, c => {
      const R = numbers(v * 31 + 7), N = []; for (let i = 0; i < 14; i++) N.push(21 + R() * 5.4); const P = k => { const Q = N.map((r, i) => { const a = i / 14 * 6.2832, s = .35 + .65 * Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [Math.cos(a) * r * k / s, Math.sin(a) * r * k / s]; }); c.beginPath(); for (let i = 0; i <= 14; i++) { const [a, b] = Q[i % 14], [d, e] = Q[(i + 1) % 14]; i ? c.quadraticCurveTo(a, b, (a + d) / 2, (b + e) / 2) : c.moveTo((a + d) / 2, (b + e) / 2); } c.closePath(); };
      P(1.06); c.fillStyle = '#1b0806'; c.fill(); P(.93); c.fillStyle = '#8c2208'; c.fill(); P(.8); const g = c.createRadialGradient(-3, -3, 2, 0, 0, 24); g.addColorStop(0, '#ffe08a'); g.addColorStop(.35, '#ff9a2a'); g.addColorStop(.8, '#f0500f'); g.addColorStop(1, '#c4340a'); c.fillStyle = g; c.fill();
    }), X, Y);
    ctx.strokeStyle = 'rgba(255,240,170,.7)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { const q = Y - 9 + i * 9, u = t * .7 + i * 2.1 + v, w = i === 1 ? 16 : 13; ctx.beginPath(); ctx.moveTo(X - w, q + Math.sin(u) * 2); ctx.bezierCurveTo(X - 6, q - 5 + Math.sin(u + 1) * 3, X + 5, q + 6 + Math.sin(u + 2) * 3, X + w, q + Math.sin(u + 3) * 2); ctx.stroke(); }
    const o = ctx.globalAlpha; for (let i = 0; i < 2; i++) { const k = (t * (.5 + i * .2) + v * .27 + i * .5) % 1, bx = X + Math.sin(v * 9 + i * 4 + Math.floor(t * (.5 + i * .2) + v * .27 + i * .5) * 2.4) * 12, by = Y + Math.cos(v * 5 + i * 3 + Math.floor(t * (.5 + i * .2) + v * .27 + i * .5) * 1.7) * 9; ctx.globalAlpha = o * (1 - k); oval(ctx, bx, by, 1 + k * 4.2, 1 + k * 4.2, '#ffd36a'); } ctx.globalAlpha = o;
  }
  // the way down
  function hatch(ctx, x, y, ready, t) {
    if (ready) glow(ctx, x, y, 62, '255,170,60', .34 + .1 * Math.sin(t * 3)); put(ctx, sprite('hatch' + (ready ? 1 : 0), 76, 64, c => { fill(c, -34, -26, 68, 53, 5, 'rgba(0,0,0,.4)'); fill(c, -32, -26, 64, 50, 4, '#2b212e'); for (let i = 0; i < 4; i++) { fill(c, -31 + i * 15.6, -25, 14.6, 7, 1.6, i & 1 ? '#6d5f74' : '#7d6e84'); fill(c, -31 + i * 15.6, 16, 14.6, 7, 1.6, i & 1 ? '#584b5e' : '#665869'); } for (let i = 0; i < 2; i++) { fill(c, -31, -17 + i * 16.4, 8, 15.4, 1.6, '#74657a'); fill(c, 23, -17 + i * 16.4, 8, 15.4, 1.6, '#4e4254'); } c.fillStyle = '#060309'; c.fillRect(-22, -17, 44, 32); for (let i = 0; i < 4; i++) { const k = i / 4; c.fillStyle = ready ? `rgba(255,${190 - i * 34},${96 - i * 22},${.6 - k * .42})` : `rgba(150,132,160,${.42 - k * .32})`; c.fillRect(-20 + i * 2.6, 9 - i * 7.4, 40 - i * 5.2, 4.6); } }), x, y);
  }

  /* ---------- stands, labels, plates ---------- */
  function stand(ctx, x, y) { put(ctx, sprite('stand', 56, 60, c => { oval(c, 0, 21, 25, 7, 'rgba(0,0,0,.38)'); fill(c, -20, 13, 40, 8, 2.5, '#3b3140'); fill(c, -20, 13, 40, 3, 1.5, '#5d4f63'); fill(c, -14, 4, 28, 10, 1.5, '#4a3e50'); fill(c, -14, 4, 9, 10, 1.5, '#62546a'); fill(c, 6, 4, 8, 10, 1.5, '#372d3c'); fill(c, -18, -2, 36, 7, 2.5, '#55475c'); fill(c, -18, -2, 36, 3.4, 1.8, '#8a7a90'); }), x, y); }
  // an unknown relic waits under a cloth
  function cloth(ctx, x, y) { put(ctx, sprite('cloth', 44, 52, c => { const s = (d, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(-15 - d, 14); c.quadraticCurveTo(-13 - d, -13 - d, 0, -14 - d); c.quadraticCurveTo(13 + d, -13 - d, 15 + d, 14); for (let i = 0; i < 3; i++) { const a = 15 - i * 10; c.quadraticCurveTo(a - 5, 10, a - 10, 14); } c.fill(); }; s(2, '#1a0e15'); s(0, '#5a3f98'); c.strokeStyle = 'rgba(210,190,255,.4)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-7, 9); c.quadraticCurveTo(-6, -4, -3, -10); c.moveTo(8, 9); c.quadraticCurveTo(7, -2, 5, -8); c.stroke(); }), x, y); }
  function twinkle(ctx, x, y, t) { const k = ((t * .8) % 1 + 1) % 1, o = ctx.globalAlpha; ctx.globalAlpha = o * Math.sin(k * Math.PI) * .9; poly(ctx, [[x, y - 4], [x + 1.1, y - 1.1], [x + 4, y], [x + 1.1, y + 1.1], [x, y + 4], [x - 1.1, y + 1.1], [x - 4, y], [x - 1.1, y - 1.1]], '#fff6dc'); ctx.globalAlpha = o; }
  function plate(c, x, y, w, h, r = 9, a = .84) { fill(c, x, y, w, h, r, `rgba(13,8,17,${a})`); box(c, x + .8, y + .8, w - 1.6, h - 1.6, r - 1); c.strokeStyle = '#574459'; c.lineWidth = 1.6; c.stroke(); c.strokeStyle = 'rgba(255,214,160,.16)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + r, y + 2.4); c.lineTo(x + w - r, y + 2.4); c.stroke(); }
  // a piece of coal that still burns
  function ember(c, x, y, s, t) {
    glow(c, x, y, 11 * s, '255,120,35', .36 + .14 * Math.sin(t * 5 + x)); const P = (a, f) => poly(c, a.map(([u, v]) => [x + u * s, y + v * s]), f); P([[-7.4, 1], [-5, -5.6], [.6, -7.4], [6, -4.6], [7.6, 1], [4.4, 6.2], [-2.4, 7]], '#1c0d10'); P([[-5.8, .8], [-3.9, -4.3], [.6, -5.8], [4.7, -3.5], [6, 1], [3.4, 4.8], [-1.8, 5.4]], '#c23c12'); P([[-5.8, .8], [-3.9, -4.3], [.6, -5.8], [1.4, -1], [-1.8, 1.4]], '#ff7a1c'); P([[.6, -5.8], [4.7, -3.5], [1.4, -1]], '#ffc24a'); P([[-1.8, 1.4], [1.4, -1], [2, 2.6], [-1.4, 3.6]], '#ff9a2e'); P([[-3.6, -2.8], [-.4, -4.4], [0, -1.6], [-2.6, -.4]], '#ffe9a8');
  }
  // the flare: a red stick with a burst of light. The same drawing is in flare.svg, for the button on phones
  function flareIcon(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); c.rotate(.5); fill(c, -4.7, -4, 9.4, 19.4, 2.6, '#1a0e15'); fill(c, -3.3, -2.6, 6.6, 16.6, 1.8, '#d63a2e'); c.fillStyle = '#f3e6cc'; c.fillRect(-3.3, 6, 6.6, 3.2); const P = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, r = i & 1 ? 3.8 : i % 4 ? 7.3 : 11; P.push([Math.cos(a) * r, -7 + Math.sin(a) * r]); } poly(c, P, '#ffd36a'); oval(c, 0, -7, 2.9, 2.9, '#fffbe6'); c.restore(); }
  /* keys and sticks for the hints. label: a letter, 'up' 'down' 'left' 'right', or 'mouse-left' 'mouse-right' */
  function key(c, x, y, label, font, w = 26) {
    if (label.startsWith('mouse')) { const r = label === 'mouse-right'; fill(c, x - 11, y - 14, 22, 31, 11, 'rgba(0,0,0,.4)'); fill(c, x - 11, y - 16, 22, 31, 11, '#57465a'); c.save(); box(c, x - 11, y - 16, 22, 31, 11); c.clip(); c.fillStyle = '#ffb12e'; c.fillRect(r ? x + .8 : x - 11, y - 16, 10.2, 13); c.restore(); c.strokeStyle = '#ffe9c8'; c.lineWidth = 1.3; box(c, x - 11, y - 16, 22, 31, 11); c.stroke(); return; }
    fill(c, x - w / 2, y - 12, w, 27, 5.4, 'rgba(0,0,0,.4)'); fill(c, x - w / 2, y - 13, w, 25, 5.4, '#392b38'); fill(c, x - w / 2 + 2, y - 12, w - 4, 19.6, 4, '#57465a'); box(c, x - w / 2 + 2, y - 12, w - 4, 19.6, 4); c.strokeStyle = 'rgba(255,225,190,.35)'; c.lineWidth = 1.1; c.stroke();
    const a = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }[label]; if (a !== undefined) { c.save(); c.translate(x, y - 2.4); c.rotate(a); poly(c, [[0, -5.4], [5.2, 1.6], [1.7, 1.6], [1.7, 5.4], [-1.7, 5.4], [-1.7, 1.6], [-5.2, 1.6]], '#ffe9c8'); c.restore(); } else { c.font = font; c.textAlign = 'center'; c.fillStyle = '#ffe9c8'; c.fillText(label, x, y + 3); }
  }
  function stick(c, x, y, f, t) { oval(c, x, y, 17, 17, 'rgba(13,8,17,.55)'); c.strokeStyle = 'rgba(255,225,190,.4)'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, 17, 0, 7); c.stroke(); oval(c, x + Math.cos(t * 1.6) * 6, y + Math.sin(t * 1.6) * 6, 8, 8, f); }
  return { scale, numbers, area, glow, flame, flamePath, room, prepare, keep, stock, ready, wallPattern, door, torch, rock, lava, hatch, stand, cloth, twinkle, plate, ember, flareIcon, key, stick, box, fill, oval, sprite, put, get k() { return K; }, get spare() { return spare.length; }, get held() { return [...rooms].map(([id, r]) => [id, !r.it]); } };
})();
