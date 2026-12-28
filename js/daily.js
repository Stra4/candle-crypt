/* Candle Crypt — © 2026 Zengrove Games. All rights reserved. Not open source: see LICENSE. */
/* Daily — the Daily Flame: one crypt a day, the same for everyone.
 *
 * Everything comes from the date (UTC), there is no server: the hero, the first relic, and every random number that
 * decides what a floor or a room holds. This file knows the day, the random streams, the points and the record of days
 * played; js/game.js plays it and draws the screens.
 *
 * Saved through Save under one field, 'daily': { days: { '2026-12-28': [best score, days in a row up to then] } },
 * the last KEEP days played. The run in progress is kept apart (Save.getDailyRun), so it never touches the normal one.
 */
(function () {
  'use strict';
  var DAY = 864e5, KEEP = 14, RE = /^\d{4}-\d\d-\d\d$/;
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  // ?day=2026-12-28 plays another day; only on localhost (tests), ignored online
  var fake = LOCAL ? (/[?&]day=(\d{4}-\d\d-\d\d)\b/.exec(location.search) || [])[1] : null;

  function num(day) { return Math.round(Date.parse(day + 'T00:00:00Z') / DAY); }
  function str(n) { return new Date(n * DAY).toISOString().slice(0, 10); }
  function today() { return fake && num(fake) === num(fake) ? fake : new Date().toISOString().slice(0, 10); }
  function add(day, n) { return str(num(day) + n); }
  // milliseconds to the next crypt (midnight UTC)
  function left() { return DAY - Date.now() % DAY; }

  /* ---------- random numbers from text: the same text gives the same numbers in every browser ---------- */
  function hash(s) {
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    return h >>> 0;
  }
  function stream(key) {
    var a = typeof key === 'number' ? key : hash(key);
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffle(a, rnd) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* ---------- who you are today, and what you start with ---------- */
  // first relics that suit each hero; never a curse, never a trade-off
  var FIRST = {
    candle: ['Twin Wick', 'Triple Spark', 'Splitting Spark', 'Owl Eye', 'Piercing Flame', 'Short Wick', 'Ember Coat', 'Moth Companion'],
    tallow: ['Ember Coat', 'Bat Wing', 'Blood Wax', 'Moth Companion', 'Hot Wax', 'Sunshard'],
    match: ['Wax Reservoir', 'Twin Wick', 'Splitting Spark', 'Ember Coat', 'Blood Wax', 'Moth Companion'],
    lantern: ['Splitting Spark', 'Piercing Flame', 'Short Wick', 'Bat Wing', 'Blast Wick', 'Twin Wick'],
    tealight: ['Hot Wax', 'Big Flame', 'Triple Spark', 'Twin Wick', 'Ember Coat', 'Piercing Flame']
  };
  // every hero once in five days, in an order that changes; never the same hero two days running
  function week(n) { return shuffle(Object.keys(FIRST), stream('heroes ' + n)); }
  function order(n) {
    var o = week(n), before = week(n - 1);
    // the last of the block before may itself have been moved, but only ever from the first two places
    if (o[0] === before[4]) { o[0] = o[1]; o[1] = before[4]; }
    return o;
  }
  function spec(day) {
    var n = num(day), hero = order(Math.floor(n / 5))[(n % 5 + 5) % 5], l = FIRST[hero];
    return { hero: hero, relic: l[Math.floor(stream('relic ' + day)() * l.length)] };
  }

  /* ---------- points ---------- */
  var PTS = { floor: 500, boss: 200, enemy: 10, win: 3000 };
  // d = what a run has done: f floors cleared, b bosses, k enemies, w 1 when the core burns again
  function score(d) { return d ? d.f * PTS.floor + d.b * PTS.boss + d.k * PTS.enemy + (d.w ? PTS.win : 0) : 0; }

  /* ---------- the days played ---------- */
  function days() {
    var d = Save.get('daily'), out = {};
    d = d && typeof d === 'object' && d.days && typeof d.days === 'object' ? d.days : {};
    for (var k in d) if (RE.test(k) && Array.isArray(d[k]) && isFinite(d[k][0]) && isFinite(d[k][1])) out[k] = [+d[k][0], Math.max(1, +d[k][1])];
    return out;
  }
  function best(day) { var d = days()[day]; return d ? d[0] : null; }
  // a finished run counts for the day it started. Returns true when it is that day's best so far
  function record(day, pts) {
    if (!RE.test(day)) return false;
    var d = days(), old = d[day], top = !old || pts > old[0];
    if (old) { if (top) old[0] = pts; }
    else {
      var prev = d[add(day, -1)];
      d[day] = [pts, prev ? prev[1] + 1 : 1];
      // a run that ended after midnight can fill the day before one already played: the days after it count on from it
      for (var k = add(day, 1), n = d[day][1]; d[k]; k = add(k, 1)) d[k][1] = ++n;
    }
    var keys = Object.keys(d).sort().slice(-KEEP), keep = {};
    keys.forEach(function (k) { keep[k] = d[k]; });
    Save.set('daily', { days: keep });
    return top;
  }
  // days in a row, up to today; yesterday's still burns until today is over
  function streak() { var d = days(), t = today(), e = d[t] || d[add(t, -1)]; return e ? e[1] : 0; }
  // the last seven days, today last
  function last7() {
    var d = days(), t = today(), out = [];
    for (var i = 6; i >= 0; i--) {
      var k = add(t, -i);
      out.push({ day: k, lit: !!d[k], today: !i, name: i ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(num(k) * DAY).getUTCDay()] : 'Today' });
    }
    return out;
  }

  window.Daily = {
    today: today, add: add, left: left, stream: stream, shuffle: shuffle, spec: spec, FIRST: FIRST,
    PTS: PTS, score: score, best: best, record: record, streak: streak, last7: last7
  };
})();
