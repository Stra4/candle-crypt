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
- `t31.py`–`t35.py` – checks for the features added in builds 31–35 (menus, pause, achievements, hero unlocks, Snuffer burst, hit-stop, save codes …).
- `fuzz32.py` – random-input stress test (no crashes, no JS errors).

## Notes
- The tests rely on internal names in `js/game.js` (update, draw, hurt, mk, kill, placeBomb, explode, lightAt, booms, glows, parts, hitStop, state, now, cur, …). If one is renamed, update the tests and `hook.py`.
- `t33.py` uses `?unlock=all`. When that flag is removed for the itch.io release, change or drop that part of the test.
- New build → add a `tNN.py` for its features and add it to the list in `run_all.py`.
