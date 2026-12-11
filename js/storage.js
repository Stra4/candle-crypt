/* Candle Crypt — © 2026 Zengrove Games. All rights reserved. Not open source: see LICENSE. */
/* Save — progress and settings, kept in ONE versioned record.
 *
 * The rest of the game only calls Save.get / Save.set / Save.getSetting / Save.setSetting.
 * Where the data physically lives is decided by Save.backend (localStorage today).
 * To move to another store later (for example the CrazyGames SDK data module,
 * which offers the same getItem/setItem shape), replace Save.backend and nothing else.
 */
(function () {
  'use strict';
  var KEY = 'candlecrypt.save.v1', RUN = 'candlecrypt.run.v1', RUNV = 1;
  var DEFAULTS = { bestFloor: 1, wins: 0, bestTime: 0, charIndex: 0, settings: { muted: false } };

  var localBackend = {
    getItem: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    setItem: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* storage full or blocked */ } },
    removeItem: function (k) { try { window.localStorage.removeItem(k); } catch (e) { } }
  };

  var data = null;

  function copy(o) { return JSON.parse(JSON.stringify(o)); }

  function load() {
    var raw = null, parsed = {};
    raw = Save.backend.getItem(KEY);
    if (raw) { try { parsed = JSON.parse(raw) || {}; } catch (e) { parsed = {}; } }
    data = copy(DEFAULTS);
    for (var k in parsed) { if (k !== 'settings') data[k] = parsed[k]; }
    if (parsed.settings) for (var s in parsed.settings) data.settings[s] = parsed.settings[s];

    // One-time migration from the early test builds, which used separate keys.
    if (!raw) {
      var old = function (k) { var v = Save.backend.getItem(k); return v == null ? null : +v; };
      if (old('krypti-best') != null) data.bestFloor = old('krypti-best');
      if (old('krypti-wins') != null) data.wins = old('krypti-wins');
      if (old('krypti-besttime') != null) data.bestTime = old('krypti-besttime');
      if (old('krypti-char') != null) data.charIndex = old('krypti-char');
      persist();
    }
    return data;
  }

  function persist() { Save.backend.setItem(KEY, JSON.stringify(data)); }

  var Save = {
    backend: localBackend,
    load: load,
    get: function (k) { if (!data) load(); return data[k]; },
    set: function (k, v) { if (!data) load(); data[k] = v; persist(); },
    getSetting: function (k) { if (!data) load(); return data.settings[k]; },
    setSetting: function (k, v) { if (!data) load(); data.settings[k] = v; persist(); },
    reset: function () { data = copy(DEFAULTS); persist(); },
    // The run in progress is kept apart from records, so a broken or old run can never touch them.
    getRun: function () { var raw = Save.backend.getItem(RUN); if (!raw) return null; try { var r = JSON.parse(raw); return r && r.v === RUNV ? r : null; } catch (e) { return null; } },
    setRun: function (r) { r.v = RUNV; Save.backend.setItem(RUN, JSON.stringify(r)); },
    clearRun: function () { if (Save.backend.removeItem) Save.backend.removeItem(RUN); else Save.backend.setItem(RUN, ''); }
  };

  window.Save = Save;
})();
