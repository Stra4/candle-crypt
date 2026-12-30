/* Candle Crypt — © 2026 Zengrove Games. All rights reserved. Not open source: see LICENSE. */
/* Ach — achievements, hero unlocks and flame colours.
 *
 * Everything lives in the save record under 'ach' and is read and written only through Save,
 * so moving saves to another store (CrazyGames data module) moves these too.
 * Every achievement has a fixed id. Ach.onUnlock(def) is the one place that hears about a new one:
 * that is where Newgrounds medals (or any other platform) can be reported later.
 *
 * The game reports what happens (Ach.unlock, Ach.add, Ach.max, Ach.addTo); this file decides
 * what that earns. ?unlock=all in the address opens every hero and flame for this visit only:
 * it is never saved, and it works only on localhost / 127.0.0.1 (tests, video capture), never online.
 */
(function () {
  'use strict';
  var CATS = ['Progress', 'Bosses', 'Light and dark', 'Exploration', 'Skill', 'More', 'Secret'];
  var SPEED_BURN = 900; // seconds: the only place that says how fast Speed Burn is. The win, the pause and the text below read it
  var DEFS = [
    { id: 'first_flicker', n: 'First Flicker', d: 'Finish floor 1', cat: 'Progress' },
    { id: 'deeper_still', n: 'Deeper Still', d: 'Reach the Caverns', cat: 'Progress' },
    { id: 'into_the_fire', n: 'Into the Fire', d: 'Reach the Magma Veins', cat: 'Progress' },
    { id: 'heart_of_world', n: 'Heart of the World', d: 'Reach the Core', cat: 'Progress' },
    { id: 'last_light', n: 'Last Light', d: 'Finish the game', cat: 'Progress', flame: 'white' },
    { id: 'total_eclipse', n: 'Total Eclipse', d: 'Defeat the Eclipse, hitting it only while its eye is open', cat: 'Bosses', flame: 'purple' },
    { id: 'moth_to_flame', n: 'Moth to a Flame', d: 'Defeat the Moth Queen without being hit by her dive', cat: 'Bosses' },
    { id: 'waxproof', n: 'Waxproof', d: 'Defeat any boss without losing wax', cat: 'Bosses' },
    { id: 'lamplighter', n: 'Lamplighter', d: 'Light every torch yourself in 10 rooms', cat: 'Light and dark', stat: 'roomsLit', goal: 10 },
    { id: 'night_owl', n: 'Night Owl', d: 'Defeat a boss without lighting a torch', cat: 'Light and dark', flame: 'blue' },
    { id: 'barely_burning', n: 'Barely Burning', d: 'From floor 2 on, clear a whole floor on 1 wax, never more', cat: 'Light and dark' },
    { id: 'shadow_boxer', n: 'Shadow Boxer', d: 'Destroy a Shade with a flare', cat: 'Light and dark' },
    { id: 'crack_in_wall', n: 'Crack in the Wall', d: 'Find a secret room', cat: 'Exploration' },
    { id: 'seal_breaker', n: 'Seal Breaker', d: 'Melt 20 wax seals', cat: 'Exploration', stat: 'seals', goal: 20 },
    { id: 'altar_ego', n: 'Altar Ego', d: 'Trade wax at a Wax Altar 5 times', cat: 'Exploration', stat: 'altars', goal: 5 },
    { id: 'big_spender', n: 'Big Spender', d: 'Spend 100 embers in shops', cat: 'Exploration', stat: 'spent', goal: 100 },
    { id: 'untouched', n: 'Untouched', d: 'Get through a whole floor without losing wax', cat: 'Skill' },
    { id: 'pyromaniac', n: 'Pyromaniac', d: 'Destroy 5 enemies with one flare', cat: 'Skill', flame: 'red' },
    { id: 'speed_burn', n: 'Speed Burn', d: 'Finish the game in under ' + SPEED_BURN / 60 + ' minutes', cat: 'Skill', flame: 'gold' },
    { id: 'struck_match', n: 'Struck a Match', d: 'Finish the game as Match', cat: 'Skill', flame: 'green' },
    { id: 'collector', n: 'Collector', d: 'Find 20 different relics', cat: 'More', set: 'relics', goal: 20 },
    { id: 'second_wind', n: 'Second Wind', d: 'Finish the game after a Rekindle', cat: 'More' },
    { id: 'full_candelabra', n: 'Full Candelabra', d: 'Finish the game with all 5 heroes', cat: 'More', set: 'winsBy', goal: 5, flame: 'rainbow' },
    { id: 'burnt_out', n: 'Burnt Out', d: 'Go out before clearing 3 rooms', cat: 'Secret', hidden: true },
    { id: 'so_close', n: 'So Close', d: 'Go out to the Hollow Wick', cat: 'Secret', hidden: true },
    { id: 'snuff_said', n: 'Snuff Said', d: 'Destroy 50 Snuffers', cat: 'Secret', hidden: true, stat: 'snuffers', goal: 50, flame: 'black' }
  ];
  // What locks each hero. Candle is always open.
  var HEROES = {
    tallow: { d: 'Defeat the Warden', stat: 'wardenWins', goal: 3 },
    lantern: { d: 'Light torches', stat: 'torches', goal: 50 },
    tealight: { d: 'Reach the Crystal Depths', stat: 'floorMax', goal: 5, plain: true },
    match: { d: 'Defeat the Hollow Wick', stat: 'wins', goal: 1, plain: true }
  };
  var FLAMES = [
    { id: 'orange', n: 'Orange', o: '#ff8a1e', i: '#ffe38a' },
    { id: 'white', n: 'White', o: '#e8eeff', i: '#ffffff' },
    { id: 'purple', n: 'Purple', o: '#a25cff', i: '#ecd2ff' },
    { id: 'blue', n: 'Blue', o: '#3d8bff', i: '#c4e6ff' },
    { id: 'red', n: 'Red', o: '#e3262f', i: '#ffb38a' },
    { id: 'gold', n: 'Gold', o: '#ffc21a', i: '#fff4b8' },
    { id: 'green', n: 'Green', o: '#38c964', i: '#d8ffcc' },
    { id: 'black', n: 'Black', o: '#160c1c', i: '#6a46b8' },
    { id: 'rainbow', n: 'Rainbow', o: null, i: null }
  ];
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var ALL = LOCAL && /[?&]unlock=all\b/.test(location.search);
  var st = null;

  function load() {
    if (st) return st;
    var s = Save.get('ach');
    st = s && typeof s === 'object' ? s : {};
    st.got = st.got || {}; st.stats = st.stats || {}; st.sets = st.sets || {}; st.seen = st.seen || [];
    return st;
  }
  function save() { Save.set('ach', st); }
  function def(id) { for (var i = 0; i < DEFS.length; i++) if (DEFS[i].id === id) return DEFS[i]; return null; }
  function value(d) { load(); return d.set ? (st.sets[d.set] || []).length : (st.stats[d.stat] || 0); }

  function unlock(id) {
    load(); var d = def(id);
    if (!d || st.got[id]) return false;
    st.got[id] = Date.now(); save();
    if (Ach.onUnlock) try { Ach.onUnlock(d); } catch (e) { /* the game's toast must never break play */ }
    return true;
  }
  function checkGoals(key) {
    for (var i = 0; i < DEFS.length; i++) {
      var d = DEFS[i];
      if ((d.stat === key || d.set === key) && !st.got[d.id] && value(d) >= d.goal) unlock(d.id);
    }
  }
  function add(key, n) { load(); st.stats[key] = (st.stats[key] || 0) + (n == null ? 1 : n); save(); checkGoals(key); return st.stats[key]; }
  function max(key, v) { load(); if (v > (st.stats[key] || 0)) { st.stats[key] = v; save(); checkGoals(key); } return st.stats[key]; }
  function addTo(set, v) {
    load(); var a = st.sets[set] || (st.sets[set] = []);
    if (a.indexOf(v) < 0) { a.push(v); save(); checkGoals(set); }
    return a.length;
  }

  // a hero is earned when its stat reaches the goal; stats can be this device's or any save record's
  function heroDoneIn(stats, id) { var h = HEROES[id]; return !h || ((stats || {})[h.stat] || 0) >= h.goal; }
  function heroDone(id) { load(); return heroDoneIn(st.stats, id); }
  function heroOpen(id) { return ALL || heroDone(id); }
  function heroLock(id) {
    var h = HEROES[id]; if (!h) return '';
    return h.plain ? h.d : h.d + ' ' + Math.min(st.stats[h.stat] || 0, h.goal) + '/' + h.goal;
  }
  // heroes earned since they were last announced (announces each one once)
  function newHeroes() {
    load(); var out = [];
    for (var id in HEROES) if (heroDone(id) && st.seen.indexOf(id) < 0) { st.seen.push(id); out.push(id); }
    if (out.length) save();
    return out;
  }

  function flames() {
    load(); var out = [];
    for (var i = 0; i < FLAMES.length; i++) {
      var f = FLAMES[i], src = null;
      for (var j = 0; j < DEFS.length; j++) if (DEFS[j].flame === f.id) src = DEFS[j];
      if (f.id === 'orange' || ALL || (src && st.got[src.id])) out.push(f);
    }
    return out;
  }
  function flame(id) { for (var i = 0; i < FLAMES.length; i++) if (FLAMES[i].id === id) return FLAMES[i]; return FLAMES[0]; }
  function flameFrom(id) { for (var i = 0; i < DEFS.length; i++) if (DEFS[i].flame === id) return DEFS[i]; return null; }

  // everything the Achievements screen needs, in display order
  function list() {
    load();
    return DEFS.map(function (d) {
      var got = !!st.got[d.id], f = d.flame ? flame(d.flame) : null;
      return { id: d.id, cat: d.cat, got: got, hidden: !!d.hidden && !got, n: d.n, d: d.d,
        prog: d.goal ? Math.min(value(d), d.goal) + '/' + d.goal : '', reward: f ? f.n + ' flame' : '' };
    });
  }
  function count() { load(); var n = 0; for (var i = 0; i < DEFS.length; i++) if (st.got[DEFS[i].id]) n++; return n; }
  // the four numbers a save code shows, worked out from a whole save record (never from ?unlock=all)
  function summary(rec) {
    var a = rec && typeof rec.ach === 'object' && rec.ach ? rec.ach : {}, got = a.got || {}, stats = a.stats || {};
    var heroes = 1, achs = 0; // Candle is always open
    for (var id in HEROES) if (heroDoneIn(stats, id)) heroes++;
    for (var i = 0; i < DEFS.length; i++) if (got[DEFS[i].id]) achs++;
    return { bestFloor: rec.bestFloor || 1, wins: rec.wins || 0, heroes: heroes, heroTotal: Object.keys(HEROES).length + 1, achs: achs, achTotal: DEFS.length };
  }

  var Ach = {
    CATS: CATS, DEFS: DEFS, HEROES: HEROES, FLAMES: FLAMES, all: ALL,
    unlock: unlock, has: function (id) { load(); return !!st.got[id]; },
    add: add, max: max, addTo: addTo, stat: function (k) { load(); return st.stats[k] || 0; },
    heroOpen: heroOpen, heroLock: heroLock, newHeroes: newHeroes,
    flames: flames, flame: flame, flameFrom: flameFrom,
    list: list, count: count, total: DEFS.length, summary: summary,
    SPEED_BURN: SPEED_BURN,
    onUnlock: null
  };
  window.Ach = Ach;
})();
