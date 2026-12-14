# Candle Crypt

© 2026 Zengrove Games. All rights reserved. This is not open-source software: see [LICENSE](LICENSE).

A small roguelike for the browser. Plain HTML, CSS and JavaScript: no libraries, no build step, no external requests.

## Files

```
index.html                 page markup, loads the files below in order
css/style.css              all styles (bundled font, no Google Fonts call)
fonts/                     Alegreya SC 700 (SIL Open Font License, see OFL-Alegreya-SC.txt)
js/storage.js   Save       progress + settings in ONE localStorage record: "candlecrypt.save.v1"; save codes (export/import)
js/audio.js     Sound      synthesized sound effects; player mute + forced silence during ads
js/ads.js       Ads        the only file that talks to an ad platform
js/input.js     Input      keyboard + mouse + gamepad + touch (two virtual joysticks), as move()/aim() + actions
js/achievements.js Ach     achievements, hero unlocks and flame colours (saved through Save)
js/game.js                 the game itself; uses only the objects above
tests/                     automated Playwright tests, run with python3 tests/run_all.py (not part of the game)
.gitignore                 keeps Python cache folders out of git
```

Everything in the game (graphics, sounds, names, story) is original: graphics are drawn in code,
sounds are generated in code, and the only third-party asset is the OFL-licensed font.

## Controls

| | Keyboard | Mouse | Gamepad | Touch |
|---|---|---|---|---|
| Move | WASD | | left stick | left stick |
| Throw sparks | arrow keys | aim with the cursor, hold the left button | right stick | right stick |
| Flare | E or Space | right click | RT, RB, LT or LB | flare button |
| Pause | P or Esc | | Start | Pause |
| Menus | Enter, A/D | click | D-pad, A, B | tap |

The game switches between keyboard, mouse and gamepad on its own: whatever the player touched last.

## Running locally

Open `index.html` directly, or serve the folder (needed for some browsers):

```
python3 -m http.server 8000      # then open http://localhost:8000
```

## Ads

The game calls only:

| Call | When |
|---|---|
| `Ads.showInterstitial(done)` | after a game over, when the player picks "Try again" or "Change character" |
| `Ads.showRewardedAd(onReward, onFail)` | "Watch an ad to continue", once per run |
| `Ads.gameplayStart()` / `Ads.gameplayStop()` | sent automatically whenever play starts or stops (pause, menus, ads, game over) |
| `Ads.happytime()` | on winning a run |

While an ad plays, `Ads` calls the game's `onPause` (game frozen, input cleared, sound suspended)
and `onResume` afterwards. A rewarded ad that fails gives no reward; the player sees a short note instead.

`js/ads.js` → `CONFIG`:

- `provider: 'none'` — no real ads. Currently `simulate: false`: nothing ad-like appears, "Try again" starts straight away and the continue button is hidden.
- URL switch for testing the ad flow: `?ads=test` shows a short "Ad placeholder" and the continue button.
- `provider: 'crazygames'` — skeleton for the CrazyGames HTML5 SDK v3. To finish it:
  1. add `<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>` before `js/ads.js` in `index.html`
  2. in `providers.crazygames.init` return `window.CrazyGames.SDK.init()`
  3. check the method names against docs.crazygames.com, set `CONFIG.provider = 'crazygames'`, test with their QA tool.
- Android later: add a `capacitor` provider with the same `init / available / request / gameplayStart...` shape.

## Saving

`Save.get / Save.set / Save.getSetting / Save.setSetting`. Data: best floor, wins, best time,
last character, sound setting. To store elsewhere (e.g. the CrazyGames SDK data module), replace
`Save.backend` with any object that has `getItem(key)` and `setItem(key, value)`.

The run in progress is a separate record, `candlecrypt.run.v1` (`Save.getRun / setRun / clearRun`).
It is written on entering or clearing a room, on a new floor, on pause and when the page is hidden.
Leaving mid-fight brings you back to that room's door with its enemies reset. Death or victory
deletes it, so a run can't be replayed from a save. The title shows "Continue" when one exists.

## Controls

- Keyboard: WASD move, arrows attack, E or Space flare, P or Esc pause.
- Touch: left stick moves, right stick attacks, flare button. In full screen the sticks float under the thumbs.
- New input methods (e.g. a gamepad) only need to write into `Input.sticks`.

## License

© 2026 Zengrove Games. All rights reserved. See [LICENSE](LICENSE).
The font Alegreya SC is under the SIL Open Font License 1.1 (fonts/OFL-Alegreya-SC.txt).
Contact: zengrovegames@gmail.com
