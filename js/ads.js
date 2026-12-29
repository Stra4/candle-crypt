/* Candle Crypt — © 2026 Zengrove Games. All rights reserved. Not open source: see LICENSE. */
/* Ads — the ONLY place the game talks to an ad platform.
 *
 * The game calls just these:
 *   Ads.init({ onPause, onResume })   once at start-up
 *   Ads.showInterstitial(done, place)  a break between runs ('retry' or 'title'); done() is always called
 *   Ads.showRewardedAd(onReward, onFail)  onReward only if the ad really finished; onFail(code)
 *   Ads.prepareRewarded()              a run is on: have a rewarded ad ready for its end, if this portal wants that
 *   Ads.track(name, value)             a number for the portal's own statistics; goes nowhere on a portal without them
 *   Ads.use(name, provider)            a portal's own file adds itself here (it is loaded right after this one)
 *   Ads.rewardedAvailable()            should the "watch an ad" button be shown?
 *   Ads.gameplayStart() / gameplayStop() / loadingStart() / loadingStop() / happytime()
 *
 * Rules every provider must follow (they match the CrazyGames requirements):
 *   - when an ad STARTS  -> onPause(late)  (game freezes, sound off; late: the game had stopped waiting for it)
 *   - when it FINISHES or FAILS -> onResume() (game and sound come back)
 *   - a rewarded ad that fails or is not filled gives NO reward.
 *
 * CONFIG.provider:
 *   'none'        no real ads (GitHub Pages, testing with friends)
 *   'crazygames'  CrazyGames HTML5 SDK v3 (fill in later, see the provider below)
 *   'capacitor'   an Android ad plugin later
 * CONFIG.simulate: with provider 'none', show a short fake ad so the
 *   pause/mute/reward flow can be tested. OFF for the GitHub test build:
 *   friends see nothing ad-like. Turn it on for one visit with ?ads=test
 *   (only on localhost / 127.0.0.1: online, ?ads=test and ?ads=crazygames are ignored).
 */
(function () {
  'use strict';
  var CONFIG = { provider: 'none', simulate: false, fakeSeconds: { interstitial: 1.5, rewarded: 2.5 } };
  try {
    // test switches (?ads=test, ?ads=crazygames) work only on localhost / 127.0.0.1; ?ads=off works everywhere
    var q = new URLSearchParams(location.search).get('ads'), local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    if (q === 'off') CONFIG.simulate = false;
    if (q === 'test' && local) CONFIG.simulate = true;
    if (q === 'crazygames' && local) CONFIG.provider = 'crazygames';
  } catch (e) { /* old browser */ }

  var hooks = { onPause: function () {}, onResume: function () {}, onCover: function () {} };
  var waiting = false, playing = null;
  function log() { try { console.log.apply(console, ['[ads]'].concat([].slice.call(arguments))); } catch (e) {} }

  /* A fake ad: a full-screen placeholder with a countdown. Only used while testing. */
  function fakeAd(type, cb) {
    cb.adStarted();
    var el = document.createElement('div');
    el.className = 'adfake';
    el.innerHTML = '<div><b>Ad placeholder</b><span>' + (type === 'rewarded' ? 'Rewarded ad' : 'Break ad') + ' · test mode</span><i></i></div>';
    document.body.appendChild(el);
    var total = CONFIG.fakeSeconds[type] || 1.5, left = total, bar = el.querySelector('i');
    var id = setInterval(function () {
      left -= 0.1;
      bar.style.width = Math.max(0, 100 * (1 - left / total)) + '%';
      if (left <= 0) { clearInterval(id); el.remove(); cb.adFinished(); }
    }, 100);
  }

  var providers = {
    none: {
      init: function () { return Promise.resolve(); },
      available: function () { return CONFIG.simulate; },
      request: function (type, cb) {
        if (!CONFIG.simulate) { cb.adError({ code: 'unfilled', message: 'no ad provider' }); return; }
        fakeAd(type, cb);
      },
      gameplayStart: function () {}, gameplayStop: function () {},
      loadingStart: function () {}, loadingStop: function () {}, happytime: function () {}
    },

    /* Filled in at the CrazyGames step. Check the method names against
       the CrazyGames docs (HTML5 v3 SDK) before going live. */
    crazygames: {
      sdk: function () { return window.CrazyGames && window.CrazyGames.SDK; },
      init: function () {
        // 1) add their SDK script to index.html (the address is in README.md, Ads)
        // 2) then: return window.CrazyGames.SDK.init();
        return Promise.resolve();
      },
      available: function () { return !!this.sdk(); },
      request: function (type, cb) {
        var sdk = this.sdk();
        if (!sdk) { cb.adError({ code: 'other', message: 'SDK not loaded' }); return; }
        sdk.ad.requestAd(type === 'rewarded' ? 'rewarded' : 'midgame', cb);
      },
      gameplayStart: function () { var s = this.sdk(); if (s && s.game) s.game.gameplayStart(); },
      gameplayStop: function () { var s = this.sdk(); if (s && s.game) s.game.gameplayStop(); },
      loadingStart: function () { var s = this.sdk(); if (s && s.game) s.game.loadingStart(); },
      loadingStop: function () { var s = this.sdk(); if (s && s.game) s.game.loadingStop(); },
      happytime: function () { var s = this.sdk(); if (s && s.game && s.game.happytime) s.game.happytime(); }
    }
  };

  function provider() { return providers[CONFIG.provider] || providers.none; }
  function safe(fn) { try { fn(); } catch (e) { log('provider error', e); } }

  /* One ad request. The game never waits for more than WAIT ms: if no ad has opened by then, it goes on (onDone(false)).
     An ad that opens after that still gets silence and a frozen game: onPause(true), "late". */
  var WAIT = 2000, STUCK = 8000;
  function run(type, place, onDone) {
    if (waiting || playing) { log('ad already running'); return; }
    waiting = true;
    var started = false, ended = false, answered = false, granted = false, timer = 0;
    function answer(ok, code) { answered = true; waiting = false; onDone(ok, code); }
    function finish(ok, err) {
      if (ended) return; ended = true; clearTimeout(timer);
      ok = ok || granted;
      if (!ok && err) log(type, err.code || err);
      if (started) { playing = null; safe(hooks.onResume); }
      if (!answered) answer(ok, err && err.code);
      else if (ok && type === 'rewarded') onDone(true); // it opened late, but it was watched to the end
    }
    function tooLate() {
      if (started || ended) return;
      if (playing) { timer = setTimeout(tooLate, 500); return; } // an earlier ad opened late and is on screen now
      log(type, 'no ad opened in time'); answer(false, 'timeout');
    }
    var cb = {
      adStarted: function () {
        if (started || ended) return; started = true;
        playing = { at: performance.now(), finish: finish };
        safe(function () { hooks.onPause(answered); });
      },
      adRewarded: function () { granted = true; },
      adFinished: function () { finish(true); },
      adError: function (e) { finish(false, e || { code: 'other' }); }
    };
    timer = setTimeout(tooLate, WAIT);
    try { provider().request(type, cb, place); } catch (e) { finish(false, { code: 'error', message: String(e) }); }
  }
  /* An ad that never says it has closed: an open ad covers the game, so a press that reaches the game itself means it is gone */
  document.addEventListener('pointerdown', function (e) {
    if (playing && performance.now() - playing.at > STUCK && e.target.closest && e.target.closest('.stage')) playing.finish(false, { code: 'stuck' });
  }, true);

  window.Ads = {
    config: CONFIG,
    init: function (h) {
      for (var k in h) hooks[k] = h[k];
      return provider().init().catch(function (e) { log('init failed', e); });
    },
    get busy() { return waiting || !!playing; },
    use: function (name, p) { providers[name] = p; CONFIG.provider = name; },
    // something of the portal's covers the game (not an ad): pause
    cover: function () { safe(hooks.onCover); },
    prepareRewarded: function () { safe(function () { var p = provider(); if (p.prepare) p.prepare(); }); },
    track: function (name, value) { safe(function () { var p = provider(); if (p.track) p.track(name, value); }); },
    rewardedAvailable: function () { return provider().available(); },
    // false on the ad-free build (GitHub): there the continue is simply free
    hasAds: function () { return CONFIG.provider !== 'none' || CONFIG.simulate; },
    showInterstitial: function (done, place) {
      log('interstitial');
      run('interstitial', place, function () { if (done) done(); });
    },
    showRewardedAd: function (onReward, onFail) {
      log('rewarded');
      run('rewarded', 'rekindle', function (ok, code) { if (ok) { if (onReward) onReward(); } else if (onFail) onFail(code); });
    },
    gameplayStart: function () { safe(function () { provider().gameplayStart(); }); },
    gameplayStop: function () { safe(function () { provider().gameplayStop(); }); },
    loadingStart: function () { safe(function () { provider().loadingStart(); }); },
    loadingStop: function () { safe(function () { provider().loadingStop(); }); },
    happytime: function () { safe(function () { provider().happytime(); }); }
  };
})();
