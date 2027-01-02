# Handoff

For whoever continues this project (a person, Codex or another assistant). Written 2027-01-01 at commit `0c6b451`.
Read `AGENTS.md` first: it holds the rules. `README.md` has the overview and how to run the game. This file has what those two do not say.

## Where things stand

Version 1 (the bedroom) can be played from start to finish and is pushed to `main`.
Done: five puzzles, ending, result screen with score and sharing, touch controls, 19 joke objects, developer links,
"coming soon" teasers, speed work. The developer has played each step, on a PC and on a Pixel 8a.

Added after that, on 2027-01-02: new touch controls, one aim system, smaller see-through text, hints for stuck players,
better graphics with a "low" level for weak phones, and a feedback button on the result screen.

**Online** at https://loadshedding-the-last-1.vercel.app/. Vercel builds and publishes every push to `main`, so push only what works.
(GitHub Pages would serve from a subfolder and need `base: '/<repo name>/'` in `vite.config.js`.)

Not done for Version 1:
1. Loading screen.
2. Mute button.
3. Test on a cheap Android phone. Only a Pixel 8a has been tried.
4. Link preview for Facebook and WhatsApp (Open Graph tags and a picture). An idea, not requested yet.

## How the developer likes to work

- A student who wants to learn: small clear files, short comments, simple words.
- One task at a time. For a new feature, give a short plan and wait for "start".
- After each task, say how to test it in the browser. They test, then ask for the commit and push.
- Commit or push only when asked. No new libraries without asking. No features that were not requested.
- Comedy only, never horror. All player text in Bangla and English.

## Decisions already made

- **No flashlight in Version 1.** `AGENTS.md` still mentions a battery that drains with a flashlight; that is outdated. The battery starts at 1% and only goes up, while charging.
- **The score is the final battery.** All five puzzles are needed for the ending, so "5/5" is always the same. Charging is slow (0.5% per second) so that plugging in early earns a better title: 70 / 40 / 15 / 0.
- **The drawer code is random in every round** and appears in the circled row of the exam routine.
- **The links panel** appears only on the main menu and the result screen. The support and feedback buttons must stay smaller than "Play again". The feedback form (Google Forms) is `FEEDBACK` in `links.js`.
- **No dates** in the "coming soon" texts.
- No tracking and no requests to other sites.

## Full solution

1. Tap the exam routine and read the circled room number. Enter it on the desk drawer: matchbox and pen.
2. Matchbox on the candle. Only then can the books be moved.
3. Tap the books, then the phone.
4. Pen on the backpack, take the power bank. Select it and tap the phone in the inventory bar: charging starts.
5. Take the screwdriver from the trophy on the shelf and use it on the window. After 5 seconds mosquitoes come.
6. Matchbox on the mosquito coil (refused before the mosquitoes come). They are gone 6.5 seconds later.
7. Ending: Ammu calls, the current returns, the neighbours cheer, a subtitle, the result screen.

"Use" means: select the item in the bar, then tap the object, or aim at it from nearby and press E or the round button (touch).

## How it works

Everything follows the game state. Nothing in the scene stores progress.

```
tap or E -> Game.#use(id) -> PuzzleSystem.use(id) -> setFlag / collectItem (gameState.js)
         -> listeners -> Bedroom.showProgress(flags), HUD.showProgress(...)
```

- "Restart" and "Play again" only reset the state; the room and the HUD follow.
- Game states: `menu`, `playing`, `paused`, `dialog`, `result`. Puzzle and ending timers run only while `playing`.
- Flags must be listed in `START_PROGRESS` in `puzzles.js`. An unknown name throws an error on purpose.
- Text and rules live in `src/data/`: `puzzles.js`, `hints.js`, `ending.js`, `links.js`, `comingSoon.js`.

| To add | Where |
| --- | --- |
| A joke object | Name in `OBJECT_NAMES`, text in `LOOK_MESSAGES`, and `#interactive(object, id)` in `Bedroom.js` |
| An item to pick up | `ITEMS`, plus an icon in `src/assets/icons` |
| An item used on something | `ITEM_USES` |
| A code lock | `LOCKS`, and a clue the player can see |
| Something that happens later | `DELAYED` or `REMINDERS` |
| A puzzle step | Also a stage in `HINT_STAGES` in `hints.js`, or stuck players get no help there |
| An ending step | `ENDING.steps`, handled in `Game.#playEndingStep` |

## Traps

**Speed**
- `bake.js` merges the parts of each model into one mesh. A part that moves or fades by itself must be wrapped in `keepSeparate()`, or it will stay stuck in place.
- Shadows are only redrawn while something moves (`#updateShadows` in `Game.js`). A new moving object may need to extend `shadowsUntil`.
- Never add, remove or hide lights during play: three.js then rebuilds its shaders and the game stutters. Change the intensity instead.
- Use `material()` from `build.js` (Lambert). `MeshStandardMaterial` took about twice as long to draw.
- `AdaptiveResolution` lowers the resolution below 48 FPS and never raises it again until a reload. If the lowest is still too slow, shadows are redrawn 10 times a second instead of 30.
- `quality.js` picks `low`, `phone` or `computer` once at the start. Try one with `?quality=low` in the address (dev server only).
- Shading under furniture and along walls is painted into the floor and wall textures (`shadeFloor`, `wallTexture`). It is free, but it does not follow furniture that moves.
- The plaster texture is marked `shared`, so `bake.js` can merge the wall parts that use it. Other textured parts are never merged.
- Smooth shapes: `material(colour, { flatShading: false })`. `bake.js` merges smooth and flat parts separately, so mixing them in one model costs an extra draw call.
- Draw calls at 360x640: about 60-68, and 102-110 in a frame that redraws the shadows.

**Touch**
- The mouse is captured only after real mouse input (`touchMode.js`). Capturing it after a tap was the likely cause of dead touch controls on the real phone.
- Follow fingers by `pointerId`, never `isPrimary`: the second finger must work while the first holds the joystick.
- `TouchControls.js` gives each finger on the canvas one job when it lands: walk (bottom left corner) or look (everywhere else). A walk area over the whole left side made people walk when they wanted to look. `Joystick.js` only draws the stick. The numbers are in `TOUCH` in `config.js`.
- In-game buttons use `onPress()` from `press.js`, not `click`: phones may not send a click while another finger is down.
- A touch tap is shorter than 250 ms and never moved more than 10 px, measured at its furthest point (`PointerPicker.js`).
- The camera only drifts behind the player with a mouse, never in touch mode.
- `touchend` is cancelled on the canvas. Without that, a tap also presses a button in the window it just opened.
- `#ui` ignores touches by default. A new kind of button or link needs `pointer-events: auto`.
- Small objects need a `hitArea()` so that a finger can hit them.

**Aiming**
- `TargetSystem.js` chooses one target for E, the round button and the captured mouse. Only a finger or a free cursor picks the exact object under it. The numbers are in `AIM` in `config.js`.
- The object right under the crosshair wins, even a joke object; of two, the smaller one. Otherwise puzzle objects go first (they used to win always, and then the radio, plant and shelf could not be used). `PuzzleSystem.isUseful()` decides which is which, from the flags of its puzzle steps.
- Everything must be within 1.5 m of a place where the player can stand. Check this for a new object.

**Text on the screen**
- Names, messages and the bubble share one see-through style in `main.css`. They must never cover the crosshair, the joystick or the round button. Check a long new message at 360x640 and 740x360.
- The strip at the very bottom (`--hint-space`) is for the hints. Hints go from vague to direct and never contain the drawer code.
- `roomName` in `ITEMS` hides what an item is until it is picked up: the screwdriver shows as "Trophy" in the room.

**See-through things**
- A material that is see-through from the start needs its normal value in `material.userData.opacity`, or `OcclusionSystem` makes it fully solid.

**Browser**
- The share menu and the clipboard need HTTPS or localhost. On `http://192.168...` the Share button copies the link in an older way instead.
- Vite refuses to start a second dev server for the same project.

## Testing

There are no automated tests in the repository. Each step was checked with temporary scripts in headless Chrome, then by the developer.

```bash
npm run dev -- --host   # also prints the address for a phone on the same Wi-Fi
npm run build           # must succeed before every commit
```

In the dev version only, the browser console has `__game` and `__state`. Jump to the ending (press Start first):

```js
['candleLit','drawerUnlocked','booksMoved','phoneFound','phoneCharging','windowOpen','coilLit'].forEach((f) => __state.setFlag(f)); __state.setBattery(72);
```

Other useful lines: `__state.gameState` (everything), `__state.gameState.codes` (the drawer code), `__state.setFlag('windowOpen')`.

The green line at the top is also dev-only. Its FPS number counts how often the browser is ready to draw. The game itself skips some of those on fast screens (`MIN_FRAME_MS`), so the real number can be lower.

Check after every change: mouse, touch and E; phone upright (360x640) and sideways (740x360); pause in the middle; Play again.

## Later versions

Do not build these until asked. Version 2: living room and IPS puzzle. Version 3: kitchen and rooftop. Idea: street.
The data files are ready for more puzzles, but `Bedroom.js` and `ROOM` in `config.js` assume a single room. A second room needs a plan first.
