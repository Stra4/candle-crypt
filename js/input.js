/* Candle Crypt — © 2026 Zengrove Games. All rights reserved. Not open source: see LICENSE. */
/* Input — keyboard, mouse and touch, turned into two simple questions the game asks every frame:
 *   Input.move()  -> {x, y}     where to walk   (WASD, left stick)
 *   Input.aim()   -> {x, y, m}  where to attack (arrow keys, right stick)
 * plus named one-shot actions the game listens to with Input.on(name, fn):
 *   'pause', 'bomb', 'confirm', 'left', 'right', 'blur'
 *
 * Mouse: Input.mouse = {on, x, y, down}. While "on", the game aims at the cursor (x, y in canvas CSS
 * pixels), "down" means the left button is held (throw sparks) and the right button fires 'bomb'.
 * Mouse aiming switches on when a real mouse moves or clicks over the game during play, and off again
 * when the arrow keys or a touch are used — so every player simply uses whatever they touched last.
 *
 * Touch: two virtual joysticks. They can be fixed pads (Input.bindPad) and/or
 * "floating" sticks that appear under the thumb on a canvas (Input.attachFloating).
 * Adding a gamepad later means writing into Input.sticks — the game does not change.
 */
(function () {
  'use strict';
  var keys = {};
  var sticks = { L: { x: 0, y: 0, id: null }, R: { x: 0, y: 0, id: null } };
  var floating = { L: null, R: null };
  var FR = 58; // floating stick radius in CSS pixels
  var touchy = false;
  try { touchy = matchMedia('(pointer:coarse)').matches; } catch (e) {}
  var handlers = {};
  var mouse = { on: false, x: 0, y: 0, down: false, travel: 0, lx: null, ly: null };
  var lastTouch = 0; // touch screens fake mouse events right after a tap: ignore mouse input for a moment
  function mouseOff() { mouse.on = false; mouse.down = false; mouse.travel = 0; mouse.lx = null; }
  var ACTIONS = {
    pause: ['KeyP', 'Escape'],
    bomb: ['KeyE', 'Space'],
    confirm: ['Enter'],
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD']
  };
  var NO_SCROLL = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];

  function emit(name) { if (handlers[name]) handlers[name](); }

  addEventListener('keydown', function (e) {
    if (NO_SCROLL.indexOf(e.code) >= 0) e.preventDefault();
    keys[e.code] = true;
    if (e.code.indexOf('Arrow') === 0) mouseOff();
    if (e.repeat) return;
    for (var n in ACTIONS) if (ACTIONS[n].indexOf(e.code) >= 0) emit(n);
  });
  addEventListener('keyup', function (e) { keys[e.code] = false; });
  addEventListener('blur', function () { reset(); emit('blur'); });
  addEventListener('pointerdown', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') { lastTouch = Date.now(); mouseOff(); }
  }, true);

  function move() {
    var x = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + sticks.L.x;
    var y = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0) + sticks.L.y;
    var m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    if (m < 0.15) { x = 0; y = 0; }
    return { x: x, y: y };
  }
  function aim() {
    var x = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0) + sticks.R.x;
    var y = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0) + sticks.R.y;
    return { x: x, y: y, m: Math.hypot(x, y) };
  }

  /* Fixed on-screen pad: an element with a .base circle and a .knob inside. */
  function bindPad(el, s) {
    if (!el) return;
    var base = el.querySelector('.base'), knob = el.querySelector('.knob');
    var upd = function (e) {
      var b = base.getBoundingClientRect(), R = b.width / 2;
      var dx = (e.clientX - b.left - R) / R, dy = (e.clientY - b.top - R) / R, m = Math.hypot(dx, dy);
      if (m > 1) { dx /= m; dy /= m; }
      s.x = dx; s.y = dy;
      knob.style.transform = 'translate(' + dx * R * 0.6 + 'px,' + dy * R * 0.6 + 'px)';
    };
    el.addEventListener('pointerdown', function (e) { s.id = e.pointerId; try { el.setPointerCapture(e.pointerId); } catch (_) {} upd(e); e.preventDefault(); });
    el.addEventListener('pointermove', function (e) { if (e.pointerId === s.id) upd(e); });
    var end = function (e) { if (e.pointerId === s.id) { s.id = null; s.x = 0; s.y = 0; knob.style.transform = ''; } };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }

  /* Floating sticks: left half of the canvas moves, right half attacks. isActive() decides when they are on. */
  function attachFloating(canvas, isActive) {
    canvas.addEventListener('pointerdown', function (e) {
      if (!isActive() || e.pointerType === 'mouse') return;
      touchy = true; e.preventDefault();
      var b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, k = x < b.width / 2 ? 'L' : 'R';
      if (floating[k]) return;
      floating[k] = { id: e.pointerId, ox: x, oy: y, x: 0, y: 0 };
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });
    canvas.addEventListener('pointermove', function (e) {
      ['L', 'R'].forEach(function (k) {
        var f = floating[k]; if (!f || f.id !== e.pointerId) return;
        var b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
        var dx = (x - f.ox) / FR, dy = (y - f.oy) / FR, m = Math.hypot(dx, dy);
        if (m > 1.3) { f.ox = x - dx / m * 1.3 * FR; f.oy = y - dy / m * 1.3 * FR; dx = (x - f.ox) / FR; dy = (y - f.oy) / FR; m = 1.3; }
        if (m > 1) { dx /= m; dy /= m; }
        f.x = dx; f.y = dy; sticks[k].x = dx; sticks[k].y = dy;
      });
    });
    var end = function (e) {
      ['L', 'R'].forEach(function (k) { var f = floating[k]; if (f && f.id === e.pointerId) { floating[k] = null; sticks[k].x = 0; sticks[k].y = 0; } });
    };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  }

  /* Mouse over the game canvas: aim at the cursor, hold the left button to throw, right button = flare.
     isPlaying() says when clicks belong to the game (not to a menu). */
  function attachMouse(canvas, isPlaying) {
    var real = function () { return Date.now() - lastTouch > 1000; };
    var at = function (e) { var b = canvas.getBoundingClientRect(); mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top; };
    canvas.addEventListener('mousemove', function (e) {
      if (!real()) return;
      at(e);
      if (!mouse.on && isPlaying()) {
        if (mouse.lx !== null) mouse.travel += Math.abs(e.clientX - mouse.lx) + Math.abs(e.clientY - mouse.ly);
        if (mouse.travel > 24) mouse.on = true; // a real move, not a bump of the desk
      }
      mouse.lx = e.clientX; mouse.ly = e.clientY;
    });
    canvas.addEventListener('mousedown', function (e) {
      if (!real()) return;
      at(e);
      if (!isPlaying()) return;
      e.preventDefault();
      mouse.on = true;
      if (e.button === 0) mouse.down = true;
      else if (e.button === 2) emit('bomb');
    });
    addEventListener('mouseup', function (e) { if (e.button === 0) mouse.down = false; });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  /* A touch button that fires a named action (e.g. the bomb button). */
  function bindButton(el, name) {
    if (!el) return;
    el.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); emit(name); });
  }

  function reset() {
    for (var k in keys) keys[k] = false;
    floating.L = floating.R = null;
    mouse.down = false;
    sticks.L.x = sticks.L.y = sticks.R.x = sticks.R.y = 0;
  }

  window.Input = {
    keys: keys, sticks: sticks, floating: floating, FR: FR,
    get touchy() { return touchy; },
    mouse: mouse,
    on: function (name, fn) { handlers[name] = fn; },
    move: move, aim: aim,
    bindPad: bindPad, attachFloating: attachFloating, attachMouse: attachMouse, bindButton: bindButton, reset: reset
  };
})();
