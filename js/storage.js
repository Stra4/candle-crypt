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
  var KEY = 'candlecrypt.save.v1', RUN = 'candlecrypt.run.v1', DRUN = 'candlecrypt.dailyrun.v1', RUNV = 1;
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

  /* ---------- save codes: take progress to another device or another site ----------
     A code is "CC1-" + base64url(the whole save record as JSON, UTF-8) + "-" + 6 hex of a checksum.
     The record is read and written whole, under the same key and in the same shape as always.
     The run in progress (RUN) is never in a code. */
  var CODE_PREFIX = 'CC1-';
  function b64urlEncode(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64urlDecode(s) {
    var b = s.replace(/-/g, '+').replace(/_/g, '/');
    while (b.length % 4) b += '=';
    var bin = atob(b), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }
  // FNV-1a, 32 bit; the code keeps the low 24 bits as 6 hex digits
  function checksum(s) {
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ('00000' + (h & 0xffffff).toString(16)).slice(-6);
  }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function isNum(v) { return typeof v === 'number' && isFinite(v) && v >= 0; }
  // does this look like a Candle Crypt save record? (the fields that exist must have sensible types)
  function validSave(o) {
    if (!isObj(o) || !isNum(o.bestFloor) || !isNum(o.wins)) return false;
    if ('bestTime' in o && !isNum(o.bestTime)) return false;
    if ('charIndex' in o && !isNum(o.charIndex)) return false;
    if ('settings' in o && !isObj(o.settings)) return false;
    if ('flame' in o && typeof o.flame !== 'string') return false;
    if ('tips' in o && !Array.isArray(o.tips)) return false;
    if ('daily' in o && !(isObj(o.daily) && isObj(o.daily.days))) return false; // build 46
    if ('ach' in o) {
      var a = o.ach;
      if (!isObj(a)) return false;
      if ('got' in a && !isObj(a.got)) return false;
      if ('stats' in a && !isObj(a.stats)) return false;
      if ('sets' in a && !isObj(a.sets)) return false;
      if ('seen' in a && !Array.isArray(a.seen)) return false;
    }
    return true;
  }
  // the record exactly as stored (or the defaults, for a player who has never saved)
  function rawRecord() {
    var raw = Save.backend.getItem(KEY);
    if (raw) { try { var o = JSON.parse(raw); if (isObj(o)) return raw; } catch (e) { } }
    if (!data) load();
    return JSON.stringify(data);
  }
  function exportCode() {
    var body = b64urlEncode(rawRecord());
    return CODE_PREFIX + body + '-' + checksum(body);
  }
  // a pasted code -> the save record it holds, or null if anything is wrong. Changes nothing.
  function parseCode(str) {
    if (typeof str !== 'string') return null;
    var s = str.replace(/\s+/g, '');            // messengers break long text into lines
    if (s.indexOf(CODE_PREFIX) !== 0) return null;
    s = s.slice(CODE_PREFIX.length);
    var cut = s.lastIndexOf('-');
    if (cut < 1) return null;
    var body = s.slice(0, cut), sum = s.slice(cut + 1).toLowerCase();
    if (!/^[A-Za-z0-9_-]+$/.test(body) || sum !== checksum(body)) return null;
    try { var o = JSON.parse(b64urlDecode(body)); return validSave(o) ? o : null; } catch (e) { return null; }
  }
  // replace this device's progress with o (a record from parseCode) and drop the run in progress
  function importData(o) {
    if (!validSave(o)) return false;
    Save.backend.setItem(KEY, JSON.stringify(o));
    Save.clearRun(); Save.clearDailyRun();
    data = null; load();
    return true;
  }

  function readRun(k) { var raw = Save.backend.getItem(k); if (!raw) return null; try { var r = JSON.parse(raw); return r && r.v === RUNV ? r : null; } catch (e) { return null; } }
  function writeRun(k, r) { r.v = RUNV; Save.backend.setItem(k, JSON.stringify(r)); }
  function dropRun(k) { if (Save.backend.removeItem) Save.backend.removeItem(k); else Save.backend.setItem(k, ''); }

  var Save = {
    backend: localBackend,
    load: load,
    get: function (k) { if (!data) load(); return data[k]; },
    set: function (k, v) { if (!data) load(); data[k] = v; persist(); },
    getSetting: function (k) { if (!data) load(); return data.settings[k]; },
    setSetting: function (k, v) { if (!data) load(); data.settings[k] = v; persist(); },
    reset: function () { data = copy(DEFAULTS); persist(); },
    // The run in progress is kept apart from records, so a broken or old run can never touch them.
    getRun: function () { return readRun(RUN); },
    setRun: function (r) { writeRun(RUN, r); },
    clearRun: function () { dropRun(RUN); },
    // the Daily Flame keeps its run in progress under its own key: it can never touch the normal one
    getDailyRun: function () { return readRun(DRUN); },
    setDailyRun: function (r) { writeRun(DRUN, r); },
    clearDailyRun: function () { dropRun(DRUN); },
    // save codes (see above)
    exportCode: exportCode,
    parseCode: parseCode,
    importData: importData,
    record: function () { return JSON.parse(rawRecord()); }
  };

  window.Save = Save;
})();
