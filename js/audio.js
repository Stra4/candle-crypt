/* Sound — tiny synthesized sound effects (no audio files, nothing borrowed).
 *
 * Two separate "off" switches:
 *   - muted:  the player's own setting (saved).
 *   - paused: forced silence while an ad plays (Ads calls pauseAll / resumeAll).
 * Sound is heard only when neither is on.
 */
(function () {
  'use strict';
  var ac = null, muted = false, paused = false;

  function init() {
    if (ac) { if (ac.state === 'suspended' && !paused) ac.resume().catch(function () {}); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; }
  }

  function play(freq, dur, type, vol) {
    if (!ac || muted || paused) return;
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

  window.Sound = {
    init: init,
    play: play,
    load: function () { muted = !!(window.Save && Save.getSetting('muted')); },
    get muted() { return muted; },
    setMuted: function (m) { muted = !!m; if (window.Save) Save.setSetting('muted', muted); },
    pauseAll: function () { paused = true; if (ac && ac.state === 'running') ac.suspend().catch(function () {}); },
    resumeAll: function () { paused = false; if (ac && ac.state === 'suspended') ac.resume().catch(function () {}); }
  };
})();
