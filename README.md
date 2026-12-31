# Candle Crypt

© 2026 Zengrove Games. All rights reserved. This is not open-source software: see [LICENSE](LICENSE).

A small roguelike for the browser. Plain HTML, CSS and JavaScript: no libraries, no build step, no external requests.

## Files

```
index.html                 page markup, loads the files below in order
css/style.css              all styles (bundled font, no Google Fonts call)
fonts/                     Alegreya SC 700 and Alegreya Sans 500/700 (SIL Open Font License, see OFL-Alegreya-SC.txt and OFL-Alegreya-Sans.txt)
js/storage.js   Save       progress + settings in ONE localStorage record: "candlecrypt.save.v1"; save codes (export/import)
js/audio.js     Sound      synthesized sound effects; player mute + forced silence during ads
js/ads.js       Ads        the only file that talks to an ad platform
js/input.js     Input      keyboard + mouse + gamepad + touch (two virtual joysticks), as move()/aim() + actions
js/daily.js     Daily      the Daily Flame: the day (UTC), its hero and first relic, seeded random numbers, points, days played
js/achievements.js Ach     achievements, hero unlocks and flame colours (saved through Save)
js/look.js      Look       paints the rooms, doors, rocks, lava, torches, plates and key hints; keeps what does not move as ready pictures; paints the next rooms in small steps (prepStep() in js/game.js)
js/icons.js     Icons      one picture for every relic and curse, by name
js/bosses.js    Bosses     the look of six bosses (the Warden is in js/game.js), their eyes and how far they paint; only paints, like Look
js/foes.js      Foes       the look of the nineteen small enemies, their eyes in the dark, and the Candle that melts with its wax; only paints, like Look
js/scene.js     Scene      the big picture behind the title, the defeat, the victory and the Daily results; only paints, like Look
js/game.js                 the game itself; uses only the objects above
tests/                     automated Playwright tests, run with python3 tests/run_all.py (not part of the game)
tools/make_itch_zip.py     builds dist/candle-crypt-itch-bNN.zip for itch.io (dist/ is not in git)
tools/make_crazygames_zip.py  the same files for CrazyGames, with one mark in index.html (data-portal="crazygames")
tools/make_y8_zip.py       the same files for Y8 plus js/y8.js, marked data-portal="y8", without any address of another site
js/y8.js                   Y8 only: its SDK, ads and statistics, and the App ID / Game ID (never loaded or packed elsewhere)
.gitignore                 keeps Python cache folders out of git
```

Everything in the game (graphics, sounds, names, story) is original: graphics are drawn in code,
sounds are generated in code, and the only third-party assets are the two OFL-licensed fonts.

`Look` and `Icons` only paint: they decide nothing in the game and never take a random number from it (`Look` has its own, from
the seed of the room). Since they paint the background now, `dayNumbers()` in `js/game.js` still takes the numbers the old
pictures took from the day, so the crypt of a date stays the same. A new relic or curse needs a picture in `js/icons.js`.

## Daily Flame
One crypt a day, the same for everyone, worked out from the date with no server. In a daily run, making a floor or a room uses
random numbers seeded from date, floor and room (`inDay()` in `js/game.js`), so the order of the doors does not matter; relics
that will drop later are chosen when the floor is made (`planFloor()`). Normal runs still use `Math.random()`. Scores live in the
`daily` field of the save, the daily run in progress under its own key `candlecrypt.dailyrun.v1`. On localhost
`?day=2026-12-28` plays another day. A change to how floors are made also changes the crypt of the day.

## Controls

| | Keyboard | Mouse | Gamepad | Touch |
|---|---|---|---|---|
| Move | WASD | | left stick | left stick |
| Throw sparks | arrow keys | aim with the cursor, hold the left button | right stick | right stick |
| Flare | E or Space | right click | RT, RB, LT or LB | flare button |
| Flicker (a short dash without harm, every 3.5 seconds) | F or Shift | | A | smoke button |
| Pause | P or Esc | | Start | Pause |
| Menus | Enter, A/D | click | D-pad, A, B | tap |

The game switches between keyboard, mouse and gamepad on its own: whatever the player touched last.

## Running locally

Open `index.html` directly, or serve the folder (needed for some browsers):

```
python3 -m http.server 8000      # then open http://localhost:8000
```

Test switches in the address work **only on localhost / 127.0.0.1** (tests, video capture) and are
ignored online (GitHub Pages, itch.io): `?unlock=all` opens every hero and flame for one visit,
`?ads=test` shows placeholder ads, `?ads=crazygames` picks the CrazyGames provider. `?ads=off` works everywhere.

## itch.io

```
python3 tools/make_itch_zip.py         # -> dist/candle-crypt-itch-bNN.zip (index.html at the root, css/ js/ fonts/)
python3 tools/make_crazygames_zip.py   # -> dist/candle-crypt-crazygames-bNN.zip (no full screen button, no itch links, no save codes)
python3 tools/make_y8_zip.py           # -> dist/candle-crypt-y8-bNN.zip ("-test" at the end while the IDs in js/y8.js are empty)
```

Upload the zip as an HTML game ("This file will be played in the browser"). Settings:
viewport **960 × 600**, tick "Fullscreen button" and "Mobile friendly" (orientation: landscape).

Inside an iframe the game switches to **embed mode** by itself: it fills the frame, the guide and footer
are hidden and the header keeps only Full screen / Pause / Sound. The first click or tap gives the game
the keyboard and starts the sound; arrows and Space never scroll the itch page. If the frame does not
allow full screen, the Full screen button is hidden and "Play full screen" simply fills the frame.
On itch.io the title also offers "Played the test version? Paste your save code".
On touch screens in landscape the game always uses the full-screen layout ("game view", `body.gv`), with or without
full screen, in a frame or not: sticks at the bottom corners at the same height, the flare button just above the
right stick, and small Pause and Exit buttons on the left wall under the wax bar. Out of full screen a small Full screen
button stands in the place of Exit, Resume goes back to full screen (not after Exit), and the pause has a Full screen
button on computers too (`CANFS` in `js/game.js`; never on CrazyGames, not on iPhone).
Portrait and desktop keep the page layout.
Touch devices where a page cannot go full screen (iPhone; asked of the browser, `NOFS` in `js/game.js`, `body.nofs`) show no
full screen buttons: "Play" fills the visible part of the browser, follows its bars and stays clear of the notch. Turned
upright, the game waits behind the "Turn your phone sideways" screen.

## In-app browsers and automatic quality

Instagram, Messenger, Facebook, TikTok and other Android WebViews draw slowly. The game knows them by the user agent
(also inside an iframe) and, on the title only, suggests opening the game in the real browser: a link on Android,
an instruction on iPhone. The link and texts are in `js/game.js` (`inappBox`).

On every device `quality()` in `js/game.js` measures real frames during play. Under ~45 fps for 2 seconds, the canvas
resolution drops one step (2, 1.5, 1, 0.75 pixels per CSS pixel) and stays there until the page is reloaded. In-app browsers start at 1.
Only sharpness changes. `?quality=full` turns this off, only on localhost / 127.0.0.1 (for video capture on a slow machine).

## Ads

The game calls only:

| Call | When |
|---|---|
| `Ads.showInterstitial(done)` | after a game over, when the player picks "Try again" or "Change character" |
| `Ads.showRewardedAd(onReward, onFail)` | "Watch an ad to rekindle", once per run |
| `Ads.prepareRewarded()` | inside a run (start, new floor, Continue), so a rewarded ad can be ready at the defeat |
| `Ads.track(name, value)` | numbers for a portal's statistics; does nothing unless the portal has them (only Y8) |
| `Ads.gameplayStart()` / `Ads.gameplayStop()` | sent automatically whenever play starts or stops (pause, menus, ads, game over) |
| `Ads.happytime()` | on winning a run |

While an ad plays, `Ads` calls the game's `onPause` (game frozen, input cleared, sound suspended)
and `onResume` afterwards. A rewarded ad that fails gives no reward; the player sees a short note instead.
If no ad opens within 2 seconds the game goes on. One that opens later still pauses and silences the game, and leaves it in the pause menu.

Y8 (`js/y8.js`): a break ad on "Try again" only, never the first of a visit; Rekindle only if an ad is already there at the defeat;
events `run_start`, `first_room_done`, `floor_reached`, `run_lost`, `run_won`, `run_minutes`, `rekindle`, `daily_start`, `daily_score`.

`js/ads.js` → `CONFIG`:

- `provider: 'none'` — no real ads. Currently `simulate: false`: nothing ad-like appears, "Try again" starts straight away and the continue button is hidden.
- URL switch for testing the ad flow: `?ads=test` shows a short "Ad placeholder" and the continue button; `?ads=crazygames` selects that provider (both localhost / 127.0.0.1 only).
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
A player who has never finished a run (`isNew()` in `js/game.js`) gets a short title (name, story, Play) and a dark first room.
It is worked out from fields that were saved already (`ach.stats.floorMax`, `bestFloor`, `wins`) and this run record; nothing new is stored.
Leaving mid-fight brings you back to that room's door with its enemies reset. Death or victory
deletes it, so a run can't be replayed from a save. The title shows "Continue" when one exists.

## Controls

- Keyboard: WASD move, arrows attack, E or Space flare, F or Shift flicker, P or Esc pause.
- Touch: left stick moves, right stick attacks, flare button, smoke button for the flicker (left of the flare; under it when the phone is upright). In landscape (and in full screen) the sticks float under the thumbs.
- New input methods (e.g. a gamepad) only need to write into `Input.sticks`.

## License

© 2026 Zengrove Games. All rights reserved. See [LICENSE](LICENSE).
The font Alegreya SC is under the SIL Open Font License 1.1 (fonts/OFL-Alegreya-SC.txt).
Contact: zengrovegames@gmail.com
