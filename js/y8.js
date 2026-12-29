/* Candle Crypt — © 2026 Zengrove Games. All rights reserved. Not open source: see LICENSE. */
/* Everything about Y8 is in this file. Only tools/make_y8_zip.py puts it in a package; no other version has it.
 * It plugs into js/ads.js (Ads.use) and gives the game: ads, the rekindle ad, and a few numbers for the statistics.
 * The game never waits for it: SDK blocked, slow or broken = the game plays on without ads.
 */
(function () {
  'use strict';
  /* From the "SDK Initialization" tab of the Y8 developer portal. The ONLY place for them.
     While one is empty the SDK is not loaded at all, and the zip gets "-test" in its name. */
  var IDS = { app: '6b33e9cc6adadc93e8294ce7', game: '316449' };
  var SRC = 'https://cdn.y8.com/minimal-sdk/2-0/y8.min.js';

  var sdk = null, live = false, adsReady = false, queue = [], wanted = false, tries = 0;
  /* the rewarded ad asked for during the run. show: opens it, only there while Y8 has one ready */
  var offer = null;

  function load() {
    if (!IDS.app || !IDS.game) return;
    window.addEventListener('y8sdk.ready', function () {
      try {
        sdk = window.y8.sdk();
        // autoLogin false: no sign-in of any kind, everybody plays as a guest
        var p = sdk.init({ appId: IDS.app, autoLogin: false }, {
          gameId: IDS.game, preloadAdBreaks: 'on', sound: 'on',
          onReady: function () { adsReady = true; if (wanted) prepare(); }
        });
        Promise.resolve(p).then(flush, flush);
      } catch (e) { sdk = null; }
    }, { once: true });
    var s = document.createElement('script');
    s.src = SRC; s.async = true;
    document.head.appendChild(s);
  }

  /* ---------- statistics: a name and a number, nothing about the player ---------- */
  function flush() { live = true; queue.splice(0).forEach(function (q) { send(q[0], q[1]); }); }
  function send(name, value) { try { if (value === undefined) sdk.trackCustomEvent(name); else sdk.trackCustomEvent(name, value); } catch (e) { /* ignore */ } }
  function track(name, value) { if (live) send(name, value); else if (queue.length < 50) queue.push([name, value]); }

  /* ---------- ads ---------- */
  function ask(o, fail) { try { Promise.resolve(sdk.showAd(o)).catch(fail); } catch (e) { fail(); } }

  /* In builds under review Y8 opens a panel over the game when it has no ad to show. Players never see it.
     The game pauses under it. */
  function panel() { setTimeout(function () { if (document.querySelector('[role="dialog"][aria-label="No ad available"]')) Ads.cover(); }, 0); }

  function prepare() {
    if (!adsReady) { wanted = true; return; }
    wanted = false;
    if (offer && (offer.show || performance.now() - offer.at < 20000)) return;
    var r = { at: performance.now(), show: null, cb: null, viewed: false, closed: false };
    offer = r;
    function end(status) {
      r.show = null; if (offer === r) offer = null;
      if (!r.cb) return;
      if (r.viewed) r.cb.adFinished(); else r.cb.adError({ code: r.closed ? 'dismissed' : status || 'other' });
    }
    ask({
      type: 'reward', name: 'rekindle',
      beforeReward: function (show) { r.show = show; },
      beforeAd: function () { if (r.cb) r.cb.adStarted(); },
      adViewed: function () { r.viewed = true; if (r.cb) r.cb.adRewarded(); },
      adDismissed: function () { r.closed = true; },
      afterAd: function () { if (r.viewed || r.closed) end(); else setTimeout(end, 500); },
      adBreakDone: function (i) { end(i && i.breakStatus); panel(); }
    }, function () { end('error'); });
  }

  function request(type, cb, place) {
    if (type === 'rewarded') {
      var r = offer, show = r && r.show;
      if (!show) { cb.adError({ code: 'unfilled' }); return; }
      offer = null; r.show = null; r.cb = cb; show(); return;
    }
    // a break ad only on "Try again", and never on the first one of a visit
    if (place !== 'retry' || tries++ === 0 || !adsReady) { cb.adError({ code: 'skipped' }); return; }
    // asking for a break makes Y8 drop a rewarded ad that was not used, except when it refuses the break at once
    var kept = offer; offer = null;
    ask({
      type: 'next', name: 'try_again',
      beforeAd: function () { cb.adStarted(); },
      afterAd: function () { cb.adFinished(); panel(); }, // an unused rekindle ad, dropped now, brings the panel too
      adBreakDone: function (i) {
        var st = i && i.breakStatus;
        if (st === 'frequencyCapped' && !offer) offer = kept;
        cb.adError({ code: st || 'other' }); panel(); // does nothing if the ad was shown
      }
    }, function () { cb.adError({ code: 'error' }); });
  }

  function none() {}
  Ads.use('y8', {
    init: function () { load(); return Promise.resolve(); },
    available: function () { return !!(offer && offer.show); },
    prepare: prepare, request: request, track: track,
    gameplayStart: none, gameplayStop: none, loadingStart: none, loadingStop: none, happytime: none
  });
})();
