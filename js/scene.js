/* Candle Crypt — © 2026 Zengrove Games. All rights reserved. Not open source: see LICENSE. */
/* Build 49. The big picture behind the title, the defeat and the victory: a long hall that goes down into the dark, arch after arch.
   Only pictures, like js/look.js: no Math.random(), no rand(), and it knows nothing of the game.
   Two layers. The still one (hall, stones, floor) is painted once for each size and mood and kept: Scene.back().
   The moving one has only flames and smoke: Scene.flames() and Scene.smoke(), on a canvas of their own.
   A scene is described by {w, h, cx, gy, half, k, mood, side}: its size in CSS pixels, the middle of the great arch, the line where
   the floor starts, half the width of the arch, how big things are (1 = a screen of 1024 x 576), 'dying' | 'dead' | 'born', and
   where the words go: 'left' or 'down' (upright phones). Inside, everything is painted in units of k. */
const Scene = (() => {
  const { numbers, fill, oval } = Look, N = 6; // N: how many arches
  const poly = (c, p, f) => { c.fillStyle = f; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
  const light = (c, x, y, r, stops) => { const g = c.createRadialGradient(x, y, 0, x, y, r); for (const [o, f] of stops) g.addColorStop(o, f); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const fade = (c, x0, y0, x1, y1, stops, box) => { const g = c.createLinearGradient(x0, y0, x1, y1); for (const [o, f] of stops) g.addColorStop(o, f); c.fillStyle = g; c.fillRect(...box); };

  // the line of a pointed arch: h half its width, t its top, b its foot
  function arch(c, cx, h, t, b) { const sp = t + h * 1.05; c.moveTo(cx - h, b); c.lineTo(cx - h, sp); c.quadraticCurveTo(cx - h, t + h * .32, cx, t); c.quadraticCurveTo(cx + h, t + h * .32, cx + h, sp); c.lineTo(cx + h, b); }
  // the arches of the hall, one behind the other, each a little lower
  const top = o => -.055 * o.gy, arches = o => { const t = top(o), V = o.gy - (o.gy - t) * .2; return i => { const k = Math.pow(.7, i); return { h: o.half * k, t: V + (t - V) * k, b: V + (o.gy - V) * k, k }; }; };
  // where the torches of the hall hang: x, y and size
  function torches(o) { const at = arches(o), L = []; for (let i = 4; i >= 0; i--) { const a = at(i), b = at(i + 1), mid = q => q.b - (q.b - q.t) * .42; for (const s of [-1, 1]) L.push({ x: o.cx + s * (a.h * .52 + b.h * .48), y: (mid(a) + mid(b)) / 2, z: o.half / 100 * a.k }); } return L; }

  function hall(c, o) {
    const { cx, gy, half, mood } = o, born = mood === 'born', dead = mood === 'dead', at = arches(o), T = top(o), V = gy - (gy - T) * .2, far = at(N), TT = torches(o);
    const g = c.createRadialGradient(cx, V - far.h, 1, cx, V - far.h, half * 1.3); (born ? ['#fffbe0', '#ffd680', '#f08a34', '#7c3020'] : dead ? ['#2a1018', '#1a0b14', '#0f0811', '#0a060e'] : ['#ffc060', '#d95a22', '#5c1f1e', '#1b0d16']).forEach((v, i) => g.addColorStop([0, .14, .5, 1][i], v)); c.fillStyle = g; c.fillRect(cx - half, T, 2 * half, gy - T + 4);
    for (let i = N - 1; i >= 0; i--) {
      const a = at(i), b = at(i + 1), w = born ? [24 + i * 2, 48, 18 + i * 9] : dead ? [318, 18, 4.5 + i * .4] : [346 + i * 5, 30 + i * 5, 8 + i * 3.4];
      c.save(); c.beginPath(); arch(c, cx, a.h, a.t, a.b); c.clip(); c.beginPath(); c.rect(cx - half * 1.1, T - 20, half * 2.2, gy - T + 40); arch(c, cx, b.h, b.t, b.b); c.closePath(); c.fillStyle = `hsl(${w[0]},${w[1]}%,${w[2]}%)`; c.fill('evenodd');
      // courses of stone, running to the end of the hall
      c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = Math.max(.7, 1.8 * a.k);
      const row = (q, y) => q.b + (q.t - q.b) * y;
      for (const s of [-1, 1]) for (let q = 1; q < 8; q++) {
        const y = q / 9, ya = row(a, y), yb = row(b, y); c.beginPath(); c.moveTo(cx + s * a.h, ya); c.lineTo(cx + s * b.h, yb); c.stroke(); if (q > 6) continue;
        const u = .25 + ((q * 37 + i * 13) % 50) / 100, y2 = (q + 1) / 9, X = cx + s * (a.h + (b.h - a.h) * u), on = v => row(a, v) + (row(b, v) - row(a, v)) * u; c.beginPath(); c.moveTo(X, on(y)); c.lineTo(X, on(y2)); c.stroke();
      }
      // three steps down
      for (let q = 0; q < 3; q++) { const e = z => [a.h + (b.h - a.h) * z, a.b + (b.b - a.b) * z], [ph, pb] = e(q / 3), [nh, nb] = e((q + 1) / 3), l = (born ? 34 : dead ? 5 : 9) + i * (dead ? .5 : 3.6), th = Math.max(1, 3.4 * a.k); poly(c, [[cx - ph, pb + 1], [cx + ph, pb + 1], [cx + nh, nb], [cx - nh, nb]], `hsl(${born ? 28 : dead ? 318 : 14},${born ? 60 : dead ? 16 : 38}%,${l + 3}%)`); c.fillStyle = dead ? 'rgba(0,0,0,.6)' : 'rgba(255,176,96,.5)'; c.fillRect(cx - nh, nb, 2 * nh, th); }
      c.restore();
      // the edge of the next arch catches the light behind it
      c.strokeStyle = dead ? 'rgba(120,70,80,.28)' : `rgba(255,${born ? 226 : 160},${born ? 150 : 84},${.4 + .08 * i})`; c.lineWidth = Math.max(1, 3.4 * b.k); c.beginPath(); arch(c, cx, b.h, b.t, b.b); c.stroke();
      // the torches between them: light and wood. Their fire is on the other layer
      if (i < 5) for (const { x, y, z } of TT.slice((4 - i) * 2, (4 - i) * 2 + 2)) {
        if (!dead) light(c, x, y - 8 * z, 74 * z, [[0, born ? 'rgba(255,226,150,.8)' : 'rgba(255,150,60,.66)'], [.35, 'rgba(255,120,44,.24)'], [1, 'rgba(255,100,40,0)']]);
        poly(c, [[x - 3.4 * z, y - 2 * z], [x + 3.4 * z, y - 2 * z], [x + 2 * z, y + 20 * z], [x - 2 * z, y + 20 * z]], '#5b3a22'); c.fillStyle = '#2a1a1c'; c.fillRect(x - 5 * z, y - 4 * z, 10 * z, 5 * z);
      }
    }
    if (born) { // the light of the core comes up the stairs
      c.save(); c.beginPath(); arch(c, cx, half, T, gy); c.clip(); c.globalCompositeOperation = 'lighter'; c.translate(cx, V - far.h);
      for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832 + .1, w = i & 1 ? .04 : .075, R = half * 2.4, q = c.createRadialGradient(0, 0, half * .12, 0, 0, R); q.addColorStop(0, 'rgba(255,214,130,.34)'); q.addColorStop(1, 'rgba(255,170,80,0)'); poly(c, [[0, 0], [Math.cos(a - w) * R, Math.sin(a - w) * R], [Math.cos(a + w) * R, Math.sin(a + w) * R]], q); } c.restore();
    }
  }
  // the stones round the great arch, warm on the side of the light
  function ring(c, o) {
    const { cx, gy, half } = o, t0 = top(o), sp = t0 + half * 1.05, d = half * .133, r = numbers(9), n = 11;
    const on = t => [(1 - t) ** 2 * half + 2 * (1 - t) * t * half, (1 - t) ** 2 * sp + 2 * (1 - t) * t * (t0 + half * .32) + t * t * t0];
    for (const s of [-1, 1]) {
      const P = []; for (let y = gy; y > sp; y -= d * 1.05) P.push([half, y, 1, 0]);
      for (let i = 0; i <= n; i++) { const a = on(i / n), b = on(Math.min(1, i / n + .02)), t = on(Math.max(0, i / n - .02)), dx = b[0] - t[0], dy = b[1] - t[1], l = Math.hypot(dx, dy) || 1; P.push([a[0], a[1], -dy / l, dx / l]); }
      for (let i = 0; i < P.length - 1; i++) {
        const [ax, ay, nx, ny] = P[i], [bx, by, mx, my] = P[i + 1], k = r(), Q = [[ax, ay], [bx, by], [bx + mx * d, by + my * d], [ax + nx * d, ay + ny * d]].map(([x, y]) => [cx + s * x, y]);
        poly(c, Q, `hsl(${330 + k * 14},${26 + k * 8}%,${12.5 + k * 4.5}%)`); c.strokeStyle = '#08040b'; c.lineWidth = 2.2; c.stroke();
        const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], p = m(Q[0], Q[1]), q = m(Q[2], Q[3]), g = c.createLinearGradient(p[0], p[1], p[0] + (q[0] - p[0]) * .7, p[1] + (q[1] - p[1]) * .7); g.addColorStop(0, 'rgba(255,130,64,.62)'); g.addColorStop(.3, 'rgba(255,100,50,.2)'); g.addColorStop(1, 'rgba(255,90,40,0)'); poly(c, Q, g);
      }
    }
  }
  // the wall round the arch, brick by brick, lost in the dark away from the light
  function wall(c, o) {
    const { w, cx, gy, half, mood } = o, r = numbers(31), bw = 50, bh = 21; c.save(); c.beginPath(); c.rect(0, 0, w, gy + 2); arch(c, cx, half, top(o), gy + 4); c.closePath(); c.clip('evenodd'); c.fillStyle = '#08040b'; c.fillRect(0, 0, w, gy + 2);
    for (let y = 0, j = 0; y < gy; y += bh, j++) for (let x = -(j & 1 ? bw / 2 : 0); x < w; x += bw) { const l = Math.max(0, 1 - Math.hypot(x + bw / 2 - cx, y - gy * .5) / (half * 2.13)), e = r(); fill(c, x + 1, y + 1, bw - 2, bh - 2, 2.4, mood === 'born' ? `hsl(${352 + l * 22},${30 + l * 26}%,${8 + l * 17 + e * 3}%)` : mood === 'dead' ? `hsl(${280 + l * 20},${18 + l * 8}%,${5 + l * 4 + e * 2}%)` : `hsl(${326 + l * 26},${24 + l * 16}%,${5.5 + l * 8 + e * 2.4}%)`); } c.restore();
  }
  function ground(c, o) {
    const { w, h, cx, gy } = o, r = numbers(4), vy = gy - 150, Y = [gy]; fade(c, 0, gy, 0, h, [[0, '#3a2430'], [.35, '#22151f'], [1, '#0c0710']], [0, gy, w, h - gy]); for (let s = 15; Y[Y.length - 1] < h; s *= 1.42) Y.push(Y[Y.length - 1] + s); c.lineWidth = 2;
    for (let i = 0; i < Y.length - 1; i++) {
      const y0 = Y[i], y1 = Y[i + 1], k0 = (y0 - vy) / 150, k1 = (y1 - vy) / 150, off = i % 2 ? .5 : 0;
      for (let j = -12; j < 12; j++) { const l = r(), q = [[j + off, k0, y0], [j + 1 + off, k0, y0], [j + 1 + off, k1, y1], [j + off, k1, y1]].map(([u, k, y]) => [cx + u * 78 * k, y]); if (q[3][0] > w + 200 || q[2][0] < -200) continue; poly(c, q, l < .5 ? `rgba(0,0,0,${.05 + l * .2})` : `rgba(255,220,200,${(l - .5) * .07})`); c.strokeStyle = 'rgba(0,0,0,.5)'; c.stroke(); }
      c.fillStyle = 'rgba(255,214,180,.07)'; c.fillRect(0, y0 + 1, w, 1.4);
    }
    fade(c, 0, gy - 3, 0, gy + 4, [[0, 'rgba(255,120,60,0)'], [.5, 'rgba(255,130,70,.6)'], [1, 'rgba(255,120,60,0)']], [0, gy - 3, w, 7]);
  }
  // candles that burnt out here, long ago
  function stub(c, x, y, h, w) { oval(c, x, y + 1, w * .95, w * .3, 'rgba(0,0,0,.4)'); const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, '#8b7466'); g.addColorStop(.5, '#5f4c4c'); g.addColorStop(1, '#33252d'); fill(c, x - w / 2, y - h, w, h + 1, 3, g); oval(c, x, y - h + 1.4, w / 2, w * .17, '#a38b78'); c.strokeStyle = '#1b1016'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - h + 1); c.quadraticCurveTo(x + 1, y - h - 4, x + 3, y - h - 6); c.stroke(); }

  /* the still layer, as a canvas of w x h CSS pixels, q canvas pixels each. The last two are kept */
  const kept = new Map(); let made = 0;
  function back(o, q) {
    const key = [o.w, o.h, o.cx, o.gy, o.half, o.k, o.mood, o.side, q].map(v => typeof v === 'number' ? v.toFixed(2) : v).join(); let cv = kept.get(key); if (cv) return cv;
    cv = document.createElement('canvas'); cv.width = Math.round(o.w * q); cv.height = Math.round(o.h * q); const c = cv.getContext('2d', { alpha: false }), k = o.k; c.scale(q * k, q * k); made++;
    const e = { ...o, w: o.w / k, h: o.h / k, cx: o.cx / k, gy: o.gy / k, half: o.half / k }, { w, h, cx, gy, half, mood } = e;
    c.fillStyle = '#07040a'; c.fillRect(0, 0, w, h); hall(c, e); wall(c, e); ring(c, e); if (mood === 'dead') { c.fillStyle = 'rgba(8,4,14,.6)'; c.fillRect(cx - half * 1.4, 0, half * 2.8, gy); }
    ground(c, e); if (mood === 'born') { c.save(); c.beginPath(); c.rect(0, gy, w, h - gy); c.clip(); light(c, cx, gy, half * 2.7, [[0, 'rgba(255,190,90,.62)'], [1, 'rgba(255,140,60,0)']]); c.restore(); } if (mood === 'dead') { c.fillStyle = 'rgba(8,4,14,.5)'; c.fillRect(0, gy - 3, w, h - gy + 3); }
    const r = numbers(21), deep = Math.min(h - gy, 230); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const x = cx + s * half * (1.15 + r()), y = gy + 8 + r() * deep * .3, z = .8 + (y - gy) / 90; stub(c, x, y, (14 + r() * 26) * z, (9 + r() * 5) * z); }
    // the dark where the words go
    if (e.side === 'left') { const x = cx - half * .72; fade(c, 0, 0, x, 0, [[0, 'rgba(8,4,12,.94)'], [.55, 'rgba(8,4,12,.76)'], [1, 'rgba(8,4,12,0)']], [0, 0, x, h]); fade(c, 0, h * .72, 0, h, [[0, 'rgba(6,3,9,0)'], [1, 'rgba(6,3,9,.75)']], [0, h * .72, w, h * .28]); }
    else fade(c, 0, e.words / k - 26, 0, e.words / k + 60, [[0, 'rgba(7,4,10,0)'], [.45, 'rgba(7,4,10,.86)'], [1, '#07040a']], [0, e.words / k - 26, w, h]);
    for (let i = 0; i < 64; i++) { const x = r() * w, y = r() * h, hot = r() < .55 && Math.abs(x - cx) < half * 1.7; c.globalAlpha = .25 + r() * .6; oval(c, x, y, .7 + r() * 1.5, .7, hot ? '#ffb060' : '#6e5a68'); } c.globalAlpha = 1;
    kept.set(key, cv); if (kept.size > 2) kept.delete(kept.keys().next().value); return cv;
  }

  /* ---------- the moving layer ---------- */
  // the fire of the torches, t in seconds
  function flames(c, o, t) { if (o.mood === 'dead') return; torches(o).forEach(({ x, y, z }, i) => { const f = 1 + Math.sin(t * 13 + i * 2.1) * .05 + Math.sin(t * 7.3 + i) * .05, l = Math.sin(t * 3.7 + i * 1.7) * .1; for (const [col, s] of [['#ff8a1e', 1], ['#ffb12e', .68], ['#fff3c0', .4]]) { c.fillStyle = col; Look.flamePath(c, x, y - 3 * z, 6.4 * z * s, 20 * z * s * f, l); c.fill(); } }); }
  // the thread of smoke over a wick that has just gone out. x, y: the ember; s: the size of the candle
  function smoke(c, x, y, s, t) { c.lineCap = 'round'; const a = Math.sin(t * .9) * 3 * s, b = Math.sin(t * .7 + 1) * 4 * s; for (const [lw, al] of [[7, .07], [4, .12], [1.8, .3]]) { c.strokeStyle = `rgba(214,204,226,${al})`; c.lineWidth = lw * s * .7; c.beginPath(); c.moveTo(x, y - 1.6 * s); c.bezierCurveTo(x + 10 * s + a, y - 13 * s, x - 12 * s + a, y - 21 * s, x + s + a, y - 35 * s); c.bezierCurveTo(x + 10 * s - b, y - 45 * s, x - 4 * s + b, y - 53 * s, x + 3 * s + b, y - 66 * s); c.stroke(); } light(c, x, y, 9 * s, [[0, `rgba(255,120,50,${.5 + .2 * Math.sin(t * 4)})`], [1, 'rgba(255,90,40,0)']]); oval(c, x, y, 1.25 * s, 1.25 * s, '#ff6a2a'); }

  /* ---------- who stands in it ---------- */
  // the light a burning hero throws: on the air and on the stones. x, y: its feet; s: its size
  function glow(c, x, y, s) { light(c, x, y - 34 * s, 76 * s, [[0, 'rgba(255,190,90,.62)'], [.3, 'rgba(255,160,60,.25)'], [1, 'rgba(255,140,40,0)']]); c.save(); c.translate(x, y); c.scale(1, .26); light(c, 0, 0, 78 * s, [[0, 'rgba(255,170,80,.5)'], [1, 'rgba(255,150,60,0)']]); c.restore(); }
  // a black figure with a thin line of light around it, from a picture of the hero
  function dark(pic, d) { const mk = f => { const o = document.createElement('canvas'); o.width = pic.width; o.height = pic.height; const g = o.getContext('2d'); g.drawImage(pic, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = f; g.fillRect(0, 0, o.width, o.height); return o; }, line = mk('rgba(255,150,84,.62)'), out = document.createElement('canvas'), g = out.getContext('2d'); out.width = pic.width; out.height = pic.height; for (const [u, v] of [[-d, 0], [d, 0], [0, -d], [-d * .7, -d * .7], [d * .7, -d * .7]]) g.drawImage(line, u, v); g.drawImage(mk('#070409'), 0, 0); return out; }
  function lock(c, x, y, s) { oval(c, x, y, 10.5 * s, 10.5 * s, 'rgba(13,8,16,.92)'); c.strokeStyle = '#6a5568'; c.lineWidth = 1.4 * s; c.beginPath(); c.arc(x, y, 10.5 * s, 0, 7); c.stroke(); c.strokeStyle = '#c9b4c4'; c.lineWidth = 1.8 * s; c.beginPath(); c.arc(x, y - 2.4 * s, 3.1 * s, Math.PI, 0); c.stroke(); fill(c, x - 4.6 * s, y - 2.6 * s, 9.2 * s, 7.4 * s, 1.8 * s, '#c9b4c4'); }
  // the end of a run: a pool of wax with two closed eyes. Returns where its ember is
  function melted(c, x, y, s) {
    const E = (dx, dy, rx, ry, f) => oval(c, x + dx * s, y + dy * s, rx * s, ry * s, f), X = v => x + v * s, Y = v => y + v * s; light(c, x, Y(-10), 60 * s, [[0, 'rgba(255,120,60,.3)'], [1, 'rgba(255,90,50,0)']]);
    E(0, 2.4, 29, 7.4, 'rgba(0,0,0,.5)'); E(0, 0, 27, 6.6, '#a08f78'); E(-15, -1, 11, 4, '#a08f78'); E(15, .6, 13, 4.4, '#a08f78'); E(0, -1.2, 24, 5.2, '#cfbd9e'); E(-13, -2, 9, 3, '#cfbd9e'); E(14, -.8, 10, 3, '#cfbd9e');
    c.fillStyle = '#e4d5b8'; c.beginPath(); c.moveTo(X(-13), Y(-1)); c.bezierCurveTo(X(-11), Y(-7), X(-10), Y(-14), X(-3), Y(-14.6)); c.bezierCurveTo(X(5), Y(-15.4), X(10), Y(-11), X(11.6), Y(-6)); c.quadraticCurveTo(X(12.6), Y(-2), X(15), Y(0)); c.quadraticCurveTo(x, Y(4), X(-13), Y(-1)); c.fill();
    c.fillStyle = 'rgba(120,92,70,.4)'; c.beginPath(); c.moveTo(X(4), Y(-14.6)); c.bezierCurveTo(X(9), Y(-13), X(10), Y(-9), X(11.6), Y(-6)); c.quadraticCurveTo(X(12.6), Y(-2), X(15), Y(0)); c.quadraticCurveTo(X(9), Y(1.6), X(4), Y(1.8)); c.quadraticCurveTo(X(7), Y(-6), X(4), Y(-14.6)); c.fill();
    c.strokeStyle = '#2a1520'; c.lineWidth = 1.5 * s; c.lineCap = 'round'; for (const k of [-4.4, 3.4]) { c.beginPath(); c.arc(X(k), Y(-6.6), 2.1 * s, .25, Math.PI - .25); c.stroke(); } c.strokeStyle = '#2a1a18'; c.lineWidth = 1.6 * s; c.beginPath(); c.moveTo(X(-1), Y(-14.4)); c.quadraticCurveTo(X(-1), Y(-18), X(2.4), Y(-19.4)); c.stroke();
    return [X(2.6), Y(-19.6)];
  }
  return { back, flames, smoke, glow, dark, lock, melted, torches, get made() { return made; } };
})();
