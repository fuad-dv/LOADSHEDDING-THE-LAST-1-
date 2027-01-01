# LOADSHEDDING: THE LAST 1%

বিদ্যুৎ নাই, চার্জ নাই, শান্তি নাই!

A browser survival comedy about a Bangladeshi student, a power cut and a phone at 1%.
**Milestone 1:** playable 3D bedroom prototype. Built with Three.js and Vite, no other dependencies.

## Run it

Needs Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev       # development server, http://localhost:5173
npm run build     # production build in dist/
npm run preview   # serve the production build
```

## Controls

| Key | Action |
| --- | --- |
| Mouse | Turn the camera (click the game to capture the mouse) |
| W A S D or arrow keys | Move, relative to the camera |
| Click or tap | Pick up an item; select it in the inventory bar |
| Q | Free the mouse to click the inventory bar; press again to turn the camera |
| E | Interact |
| Esc or P | Pause and resume |

On a touch screen: left stick to walk, drag to look around, tap to use things.

## Modules

| File | Job |
| --- | --- |
| `src/main.js` | Boots the game; shows a message if WebGL is missing |
| `src/game/Game.js` | Renderer, main loop, game states, interaction definitions |
| `src/game/config.js` | Room size, player speed and other tunable numbers |
| `src/game/world/Bedroom.js` | Places every object; exposes colliders and interaction points |
| `src/game/world/RoomShell.js` | Floor, ceiling, walls, window, door |
| `src/game/world/furniture.js` | Bed, table, chair, stools, fan, shelf |
| `src/game/world/props.js` | Phone, candle, mosquito coil, switch, bottle, decorations |
| `src/game/world/Lighting.js` | Moonlight, fill light, moonbeam |
| `src/game/world/textures.js` | Textures drawn in code |
| `src/game/entities/Player.js` | Character model, movement, walk animation |
| `src/game/systems/InputSystem.js` | Keyboard to movement and actions |
| `src/game/systems/CollisionSystem.js` | Walls and furniture |
| `src/game/systems/InteractionSystem.js` | Finds the nearest usable object |
| `src/game/systems/PointerPicker.js` | Finds and highlights the object under the mouse or finger |
| `src/game/systems/ThirdPersonCamera.js` | Over-the-shoulder camera: mouse look, follow, wall collision |
| `src/game/systems/OcclusionSystem.js` | Fades walls and furniture that hide the player |
| `src/game/utils/` | Mesh-building helpers and GPU clean-up |
| `src/game/utils/bake.js` | Merges the parts of a model into one mesh, for speed |
| `src/game/systems/AdaptiveResolution.js` | Lowers the resolution when the frame rate stays low |
| `src/systems/gameState.js` | Progress: flags, battery, collected and selected items |
| `src/systems/inventory.js` | Rules for picking up and selecting items |
| `src/systems/puzzleSystem.js` | Rules for locks, using items and looking at objects |
| `src/systems/sound.js` | Breeze and mosquito buzz, made in code |
| `src/game/world/Mosquitoes.js` | Mosquitoes around the player |
| `src/systems/endingSequence.js` | Plays the ending once every puzzle is done |
| `src/data/ending.js` | Ending text, score titles and timings |
| `src/data/puzzles.js` | All puzzle data: names, items, codes, clues, messages |
| `src/ui/` | `MainMenu`, `PauseMenu`, `HUD`, `InventoryBar`, `LockDialog`, `CloseUpDialog`, `ResultScreen`, `CreditsPanel` (links in `src/data/links.js`), `ComingSoon` (teasers in `src/data/comingSoon.js`), sharing, `Joystick`, touch detection, and a small DOM helper |

## Add an interactable object

1. Place it in `Bedroom.js` and store its position in `this.anchors`.
2. To make it highlight, wrap it in `this.#interactive(object, 'my-id')` and add its name to `src/data/puzzles.js`.
3. Say what it does in `src/data/puzzles.js` (`LOOK_MESSAGES`, `LOCKS`, `ITEM_USES`, `CLOSE_UPS`).
4. For the E key, add it to the `reachable` list in `Game.js` with its anchor and radius.

## Fonts

Baloo Da 2 and Hind Siliguri, both under the SIL Open Font License (texts in `src/assets/fonts`).
