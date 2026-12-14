/* Candle Crypt — © 2026 Zengrove Games. All rights reserved. Not open source: see LICENSE. */
/* Ads — the ONLY place the game talks to an ad platform.
 *
 * The game calls just these:
 *   Ads.init({ onPause, onResume })   once at start-up
 *   Ads.showInterstitial(done)         a break between runs; done() is always called
 *   Ads.showRewardedAd(onReward, onFail)  onReward only if the ad really finished
 *   Ads.rewardedAvailable()            should the "watch an ad" button be shown?
 *   Ads.gameplayStart() / gameplayStop() / loadingStart() / loadingStop() / happytime()
 *
 * Rules every provider must follow (they match the CrazyGames requirements):
 *   - when an ad STARTS  -> onPause()  (game freezes, sound off)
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

  var hooks = { onPause: function () {}, onResume: function () {} };
  var busy = false;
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
       docs.crazygames.com (HTML5 v3 SDK) before going live. */
    crazygames: {
      sdk: function () { return window.CrazyGames && window.CrazyGames.SDK; },
      init: function () {
        // 1) add <script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script> to index.html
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

  function run(type, onDone) {
    if (busy) { log('ad already running'); return; }
    busy = true;
    var paused = false, ended = false;
    var finish = function (ok, err) {
      if (ended) return; ended = true;
      if (err) log(type, 'failed', err);
      if (paused) hooks.onResume();
      busy = false;
      onDone(ok);
    };
    var cb = {
      adStarted: function () { if (!paused) { paused = true; hooks.onPause(); } },
      adFinished: function () { finish(true); },
      adError: function (e) { finish(false, e); }
    };
    try { provider().request(type, cb); } catch (e) { finish(false, e); }
  }

  window.Ads = {
    config: CONFIG,
    init: function (h) {
      for (var k in h) hooks[k] = h[k];
      return provider().init().catch(function (e) { log('init failed', e); });
    },
    get busy() { return busy; },
    rewardedAvailable: function () { return provider().available(); },
    // false on the ad-free build (GitHub): there the continue is simply free
    hasAds: function () { return CONFIG.provider !== 'none' || CONFIG.simulate; },
    showInterstitial: function (done) {
      log('interstitial');
      run('interstitial', function () { if (done) done(); });
    },
    showRewardedAd: function (onReward, onFail) {
      log('rewarded');
      run('rewarded', function (ok) { if (ok) { if (onReward) onReward(); } else if (onFail) onFail(); });
    },
    gameplayStart: function () { safe(function () { provider().gameplayStart(); }); },
    gameplayStop: function () { safe(function () { provider().gameplayStop(); }); },
    loadingStart: function () { safe(function () { provider().loadingStart(); }); },
    loadingStop: function () { safe(function () { provider().loadingStop(); }); },
    happytime: function () { safe(function () { provider().happytime(); }); }
  };
})();
