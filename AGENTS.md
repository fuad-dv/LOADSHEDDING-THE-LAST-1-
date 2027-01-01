# LOADSHEDDING: THE LAST 1%

A short browser-based 3D puzzle game about a Bangladeshi student during a summer-night power cut (load-shedding). Built by one student developer. Goal: a polished, funny, shareable game that Bangladeshi players enjoy and share on social media.

## Tone and rules
- **Comedy puzzle. NO horror, no ghosts, no jump scares.** Light "dark room" mood only.
- Very Bangladeshi: Bangla + English UI text (Bangla font must render correctly), local humor, familiar objects (IPS, power bank, mosquito coil, exam routine, hand fan).
- Original game. Take inspiration from room-escape / puzzle-adventure games, but do not copy any existing game's characters, assets or puzzles.
- Short and replayable: Version 1 should take about 8-10 minutes.

## Tech
- Vite + three.js, vanilla JavaScript (no framework unless I ask).
- Must run well on a cheap Android phone browser. Support **mouse and touch** from the start.
- Low-poly style, small files, compressed textures. Fast loading on mobile data.
- Do not add new libraries without asking me first.
- Keep code in small, clear files. Add short comments explaining non-obvious code. I am a student and want to learn from it.

## Suggested structure
```
src/
  main.js            // app entry
  scene/             // room, lights, character, camera
  systems/
    interaction.js   // raycasting, tap/click, highlight
    inventory.js     // items the player holds
    gameState.js     // single source of truth for progress
    ui.js            // HUD, messages, objective text
  data/
    puzzles.js       // items, clues, lock codes, messages (all puzzle data here)
public/              // models, textures, audio
```
**Rule:** puzzle data (items, codes, text, order) lives in `data/puzzles.js`. Engine code must not hard-code puzzle details, so I can add rooms and puzzles later.

## Version 1 scope: bedroom only
Story: 11:47 PM, current nai. Phone is at 1%. Find your phone and survive until the power returns.

Puzzle flow:
1. **Candle:** Find matchbox in the study table drawer. Drawer has a 3-digit lock; the code is a clue on the exam routine poster on the wall. Light the candle (room becomes brighter).
2. **Find the phone:** It is under the pile of books on the desk. Move the books.
3. **Power bank:** Inside the backpack, whose zip is stuck. Use a pen/key from the drawer to open it.
4. **Window:** Hot room. Window latch is stuck. Find screwdriver, open the window. Cool wind comes in, but mosquitoes increase.
5. **Mosquito coil:** Take the coil from the shelf and light it with the matchbox. Mosquitoes go away.
6. **Ending:** Mother calls from the other room, lights and fan come back. Funny result screen with a score title (example: "Load-shedding Master", "Mosquito Victim").

Light pressure only: the phone battery drains slowly when the flashlight is used. No separate heat / mosquito bars in Version 1.

Funny feedback: wrong item on an object gives a funny short message in Bangla/English. Each puzzle clue must be visible somewhere in the room (fair puzzles).

## Later versions (do not build yet)
- Version 2: living room + IPS puzzle.
- Version 3: kitchen + rooftop.
- Idea for later: street.

## Working style
- I work step by step. One small task at a time. Do not build features I did not ask for.
- Before big changes, tell me the plan in a few lines first.
- After each task, tell me how to test it in the browser.
- Keep the project running with `npm run dev`. Do not break existing features.
- I commit to Git after each working step.

## Build order
1. Interaction system (hover/tap highlight, object names), mouse + touch.
2. Inventory.
3. Game state.
4. Puzzle 1 end to end, then the rest one by one.
5. Battery timer, ending screen.
6. Mobile controls polish, sound, loading screen.
7. Deploy (Vercel or GitHub Pages).

## First task to start with
Add the interaction system: raycast from the camera, highlight the object under the pointer or finger, and log its name in the console. Objects that can be interacted with should be marked in the scene (for example with `userData.interactive = true` and an `id`). Do not add inventory or puzzles yet.
