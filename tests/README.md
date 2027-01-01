# Candle Crypt tests

Automated browser tests (Playwright + Chromium). They load the real game from the repo root and check it.

## Run
```
pip install playwright && python3 -m playwright install chromium
python3 tests/run_all.py
```
`run_all.py` starts its own local server on port 8765 and runs everything. It ends with `ALL PASSED` or `FAILED: [...]`.

## Files
- `hook.py` – test-only helpers (`window.__k`), injected into `js/game.js` while testing. **Never copy this into the game.**
- `t31.py`–`t56.py` – checks for the features added in builds 31–56 (everything build 47 saved opens and goes on, `t56_save47.json` being a record, a run and a Daily Flame saved by build 47; how often a Watcher comes; how often and how many Cold Wisps, Reflections and Ember Gulpers, `t54_run53.json` being a run and a Daily Flame saved by build 53; the nine new enemies, what each does, no room that stays shut, the same daily crypt for everyone, `t53_run52.json` being a run and a Daily Flame saved by build 52; the ten small enemies, the melting Candle and the flicker, `t52_run51.json` being a run saved by build 51; the six new bosses: mood, eyes, nothing cut, ready before you meet them, the way back to full screen, the question before a run is lost; every note plays once and covers nothing, the next rooms are painted before you walk in, the time in the pause; the big picture of the title and the end screens at seven sizes, who gave the last hit, the shop, the altar and the Warden; the new look: a picture for every relic, readings that never touch, the same daily crypts as build 47; silence when the player leaves, ads that cannot hang the game, the Y8 package with a pretend SDK, Daily Flame, CrazyGames zip, same speed at every refresh rate, menus, pause, achievements, hero unlocks, Snuffer burst, hit-stop, save codes, itch.io embed mode and zip, one touch layout, Shades and loot never stuck in terrain, quiet title background, enemies only where the player can walk, darker Core, touch flare recharge and its ring, softer Core cracks, lava and Wisp light with the same rooms per seed, in-app browser message, automatic quality, touch devices without full screen, first title and dark first room for new players, no duplicate relics, menus on phones …).
  `t37.py` plays on phone sizes with and without full screen, with full screen refused and inside iframes on another origin (port 8793).
  `t36.py` builds the itch zip into a temp folder and plays it inside an iframe on another origin (ports 8781 and 8782).
- `t48_days.json` – fingerprints of seven daily crypts, floor by floor, taken from build 55, which changed who lives on floors 5 and 6. Renew them only for a change to the crypts that is meant: `T48_REF=1 BASE=http://localhost:PORT/ python3 tests/t48.py`.
- `fuzz32.py` – random-input stress test (no crashes, no JS errors).

## Notes
- `hook.py` also gives every test page a save with one finished run (a new player gets a shorter title and a dark first room). `t44.py` to `t56.py` set `CC_NEW=1` to start without one. On pages that emulate a phone it also turns `click()` into a tap.
- The tests rely on internal names in `js/game.js` (update, draw, hurt, mk, kill, placeBomb, explode, lightAt, booms, glows, parts, hitStop, state, now, cur, …). If one is renamed, update the tests and `hook.py`.
- `?unlock=all` and `?ads=test` work only on localhost / 127.0.0.1, which is where the tests run (`t33.py` uses `?unlock=all`).
- `t47.py` plays the Y8 package, which holds the real IDs. Y8 forbids visits and ad views made by scripts: every browser that opens that package must be launched like there, behind a local proxy that passes nothing on. Never run a test on the live Y8 page.
- New build → add a `tNN.py` for its features and add it to the list in `run_all.py`.
