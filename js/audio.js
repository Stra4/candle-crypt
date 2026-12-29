/* Candle Crypt — © 2026 Zengrove Games. All rights reserved. Not open source: see LICENSE. */
/* Sound — tiny synthesized sound effects (no audio files, nothing borrowed).
 *
 * Three separate "off" switches:
 *   - muted:  the player's own setting (saved).
 *   - paused: forced silence while an ad plays (Ads calls pauseAll / resumeAll).
 *   - away:   the player left (another tab, another window, a locked phone): js/game.js says so.
 * Sound is heard only when none is on.
 */
(function () {
  'use strict';
  var ac = null, muted = false, paused = false, away = false;

  // the audio clock runs only while nobody asked for silence. Always sent, never skipped by looking at ac.state:
  // that value lags behind a suspend() that was asked for a moment ago.
  function sync() {
    if (!ac || ac.state === 'closed') return;
    try { (paused || away ? ac.suspend() : ac.resume()).catch(function () {}); } catch (e) { /* ignore */ }
  }
  function init() {
    if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; }
    sync();
  }

  function play(freq, dur, type, vol) {
    if (!ac || muted || paused || away) return;
    try {
      var t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.5), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ac.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* ignore */ }
  }

  /* ---------- Music: generated live, one theme per region ----------
   * The game calls Sound.music.set({biome, combat, boss, danger, on}) every frame.
   *   danger 0..1 (1 = almost no wax left): faster, brighter, adds a heartbeat.
   *   combat: drums and arpeggio come in. boss: heavier bass, drums always.
   */
  var THEMES = [
    { root: 45, scale: [0, 2, 3, 5, 7, 8, 10], bpm: 70, prog: [0, 5, 3, 4], pad: 'sawtooth', lead: 'triangle', cut: 700 },  // Crypt: A minor
    { root: 50, scale: [0, 2, 3, 5, 7, 9, 10], bpm: 76, prog: [0, 3, 4, 0], pad: 'sawtooth', lead: 'triangle', cut: 800 },  // Caverns: D dorian
    { root: 52, scale: [0, 2, 3, 5, 7, 8, 10], bpm: 80, prog: [0, 5, 2, 6], pad: 'triangle', lead: 'sine', cut: 1400 },     // Crystal: E minor, bells
    { root: 48, scale: [0, 1, 3, 5, 7, 8, 10], bpm: 86, prog: [0, 1, 0, 6], pad: 'sawtooth', lead: 'square', cut: 600 },    // Magma: C phrygian
    { root: 42, scale: [0, 2, 3, 5, 7, 8, 11], bpm: 94, prog: [0, 5, 4, 0], pad: 'sawtooth', lead: 'square', cut: 1000 }    // Core: F# harmonic minor
  ];
  var M = { on: false, st: { biome: 0, combat: false, boss: false, danger: 0, on: false }, bus: null, filt: null, next: 0, step: 0, timer: null, vol: 0 };
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function deg(th, d) { var n = th.scale.length, o = Math.floor(d / n); return th.root + th.scale[((d % n) + n) % n] + 12 * o; }
  function tone(type, f, t, dur, vol, dest, glide) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
  }
  var noiseBuf = null;
  function noise(t, dur, vol, hp, dest) {
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + dur + 0.02);
  }
  function setupMusic() {
    if (M.bus || !ac) return;
    M.bus = ac.createGain(); M.bus.gain.value = 0;
    M.filt = ac.createBiquadFilter(); M.filt.type = 'lowpass'; M.filt.frequency.value = 900; M.filt.Q.value = 0.7;
    M.filt.connect(M.bus); M.bus.connect(ac.destination);
    M.next = ac.currentTime + 0.1;
    M.timer = setInterval(schedule, 50);
  }
  function schedule() {
    if (!ac || !M.bus) return;
    var st = M.st, th = THEMES[Math.max(0, Math.min(THEMES.length - 1, st.biome))];
    var target = (st.on && !muted && !paused && !away) ? 0.32 : 0;
    M.vol += (target - M.vol) * 0.15; M.bus.gain.setTargetAtTime(M.vol, ac.currentTime, 0.1);
    var dz = Math.max(0, Math.min(1, st.danger));
    var bpm = th.bpm * (1 + 0.28 * dz) + (st.boss ? 10 : 0), six = 60 / bpm / 4;
    M.filt.frequency.setTargetAtTime(th.cut + 1600 * dz + (st.combat ? 400 : 0) + (st.boss ? 500 : 0), ac.currentTime, 0.3);
    if (M.next < ac.currentTime - 0.2) M.next = ac.currentTime + 0.05;
    while (M.next < ac.currentTime + 0.15) {
      var t = M.next, s = M.step % 64, beat = s % 16, bar = Math.floor(s / 16), chord = th.prog[bar];
      var fight = st.combat || st.boss;
      if (beat === 0) {                        // pad chord, once per bar
        for (var i = 0; i < 3; i++) { var m = deg(th, chord + i * 2) + 12; tone(th.pad, hz(m), t, six * 16, 0.045, M.filt); tone(th.pad, hz(m) * 1.004, t, six * 16, 0.035, M.filt); }
      }
      if (beat % 8 === 0 || (st.boss && beat % 4 === 0) || (dz > 0.6 && beat % 4 === 2)) tone('triangle', hz(deg(th, chord) - 12), t, six * 3.5, st.boss ? 0.24 : 0.18, M.filt);
      if (fight || dz > 0.4) {                 // arpeggio
        if (beat % 2 === 0) { var ar = [0, 2, 4, 7, 4, 2, 0, 4][(beat / 2) % 8]; tone(th.lead, hz(deg(th, chord + ar) + 12), t, six * 1.6, 0.05 + 0.03 * dz, M.filt); }
      }
      if (fight) {                             // drums
        if (beat % 8 === 0 || (st.boss && beat % 8 === 6)) tone('sine', 110, t, 0.28, 0.5, M.bus, 42);
        if (beat % 8 === 4) noise(t, 0.16, 0.12, 1200, M.bus);
        if (beat % 2 === 1) noise(t, 0.04, 0.05 + 0.04 * dz, 7000, M.bus);
      }
      if (dz > 0.55 && (beat === 0 || beat === 3 || beat === 8 || beat === 11)) tone('sine', 62, t, 0.18, 0.35 * dz, M.bus, 40); // heartbeat
      M.next += six; M.step++;
    }
  }

  window.Sound = {
    music: {
      set: function (o) { for (var k in o) M.st[k] = o[k]; if (M.st.on && ac) setupMusic(); }
    },
    init: init,
    play: play,
    /* a short burst of filtered noise (the flare's flash) */
    hiss: function (dur, vol, hp) {
      if (!ac || muted || paused || away) return;
      try { noise(ac.currentTime, Math.min(0.5, dur), vol, hp || 1000, ac.destination); } catch (e) { /* ignore */ }
    },
    load: function () { muted = !!(window.Save && Save.getSetting('muted')); },
    get muted() { return muted; },
    setMuted: function (m) { muted = !!m; if (window.Save) Save.setSetting('muted', muted); },
    get away() { return away; },
    setAway: function (a) { away = !!a; sync(); },
    pauseAll: function () { paused = true; sync(); },
    resumeAll: function () { paused = false; sync(); }
  };
})();
