<div align="center">

<h1><img src="docs/banner.webp" alt="LOADSHEDDING: THE LAST 1% - বিদ্যুৎ নাই, চার্জ নাই, শান্তি নাই!" width="100%"></h1>

<h2><a href="https://loadshedding-the-last-1.vercel.app/">▶ এখনই খেলো · Play now</a></h2>

*No current, no charge, no peace!*

A short, funny 3D puzzle game about a Bangladeshi student, a summer-night power cut and a phone at 1%.<br>
It runs in the browser, on a computer or a phone. Nothing to install.

<a href="https://developer.mozilla.org/docs/Web/JavaScript"><img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript"></a>
<a href="https://threejs.org"><img src="https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js"></a>
<a href="https://developer.mozilla.org/docs/Web/API/WebGL_API"><img src="https://img.shields.io/badge/WebGL_2-990000?style=for-the-badge&logo=webgl&logoColor=white" alt="WebGL 2"></a>
<a href="https://developer.mozilla.org/docs/Web/HTML"><img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5"></a>
<a href="https://developer.mozilla.org/docs/Web/CSS"><img src="https://img.shields.io/badge/CSS-663399?style=for-the-badge&logo=css&logoColor=white" alt="CSS"></a>
<a href="https://vite.dev"><img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite"></a>
<a href="https://nodejs.org"><img src="https://img.shields.io/badge/Node.js-5FA04E?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js"></a>

[Story](#the-story) · [Screenshots](#screenshots) · [How to play](#how-to-play) · [Run it](#run-it-on-your-computer) · [Tech stack](#tech-stack) · [Roadmap](#roadmap)

</div>

## The story

11:47 PM. Exam season. The fan slows down, the light goes out and the whole neighbourhood groans together.
Your phone is somewhere in this dark room, with 1% battery.

Find it, keep it alive and survive the heat and the mosquitoes until the current comes back.
It is a comedy: no ghosts, no jump scares. The scariest thing in the house is Ammu asking about your studies.

## Screenshots

<div align="center">
<img src="docs/screenshots/menu.webp" alt="Main menu over a candle-lit bedroom at night" width="860">
</div>

| Before the candle | After opening the window |
| --- | --- |
| <img src="docs/screenshots/dark-room.webp" alt="The dark bedroom, lit by the moon and a faint glow behind the books"> | <img src="docs/screenshots/mosquitoes.webp" alt="The candle is lit, mosquitoes fly around and the student jokes about cold tea"> |
| **The drawer lock** | **The current is back!** |
| <img src="docs/screenshots/drawer-lock.webp" alt="Keypad asking for the room number of the exam you fear most"> | <img src="docs/screenshots/power-back.webp" alt="Bright room, with a message that the whole neighbourhood is cheering"> |

<div align="center">

**On a phone**

<img src="docs/screenshots/phone-menu.webp" alt="Main menu on a phone" width="30%">
<img src="docs/screenshots/phone-play.webp" alt="Playing on a phone with the on-screen joystick" width="30%">
<img src="docs/screenshots/phone-result.webp" alt="Result screen with the title Load-shedding Master" width="30%">

</div>

## Features

- **Five connected puzzles** in one room. Every clue is somewhere you can see it.
- **A new drawer code in every round**, so last time's answer won't help.
- **Bangla and English** in the whole game.
- **Lots of things to poke**, from the muri tin to grandpa's radio, each with its own jokes.
- **Hints when you are stuck**, from a vague joke to a clear answer.
- **Four titles to earn**, from "1% Survivor" to "Load-shedding Master".
- **Mouse, keyboard and touch**, with the phone held upright or sideways.
- **Small and private**: models, textures and sounds are made in code. No tracking, no ads, no account.

## How to play

| | Computer | Phone |
| --- | --- | --- |
| Walk | `W` `A` `S` `D` or arrow keys | Drag in the bottom left corner |
| Look around | Click the game, then move the mouse | Drag anywhere else |
| Use something | Aim at it, then click or press `E` | Tap it, or aim and press the round button |
| Choose an item | `1` to `9`, or `Q` frees the mouse to click it | Tap it in the bar |
| Pause | `Esc` or `P` | Pause button |

**To use an item on something:** select it in the bar at the bottom, then tap the object. An item can also be used on another item in the bar.

**Your score** is the phone's battery at the end. It charges slowly, so plug it in as early as you can.

<details>
<summary><b>Stuck? Gentle hints (small spoilers)</b></summary>

1. Too dark? Someone keeps matches in a locked drawer. Which exam do you fear most?
2. Your phone is in the last place a student would look.
3. A stuck zip needs something thin and pointy.
4. Abbu keeps his tools in strange places. Look up.
5. Fresh air has a price. The answer is a green spiral.

</details>

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.19 or newer (on version 22: 22.12 or newer) and a browser with WebGL 2.

```bash
git clone https://github.com/fuad-dv/LOADSHEDDING-THE-LAST-1-.git
cd LOADSHEDDING-THE-LAST-1-
npm install
npm run dev
```

Then open <http://localhost:5173>.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server that reloads when you save |
| `npm run dev -- --host` | The same, and reachable from other devices |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serves the production build, to check it |

### Try it on your phone

1. Connect the phone and the computer to the same Wi-Fi.
2. Run `npm run dev -- --host`.
3. Open the "Network" address it prints, such as `http://192.168.0.102:5173`, on the phone.

If it doesn't load, the computer's firewall is probably blocking Node.js.
The phone's share menu only works on HTTPS, so here the Share button copies the link instead.

## Tech stack

| | Used for |
| --- | --- |
| **JavaScript** (ES modules) | The whole game, without a framework |
| **Three.js** on **WebGL 2** | The 3D room, lights, shadows and the student |
| **HTML5** and **CSS** | Menus, messages, keypad and the on-screen joystick |
| **Web Audio API** | Wind, mosquito buzz and the light switch, all made in code |
| **Vite** and **Node.js** | Development server and production build |

Three.js is the only library in the game itself.

## Under the hood

```
src/
  main.js          starts the game
  data/            all text, puzzles, hints, codes and links
  systems/         game state, puzzle rules, hints, inventory, ending, sound
  game/
    Game.js        main loop, connects everything
    world/         room, furniture, props, lights, mosquitoes
    entities/      the student
    systems/       input, touch, camera, collisions, aiming, resolution
    utils/         helpers for building and merging models
  ui/              menus, HUD, windows, joystick, result screen
  styles/          one CSS file
```

Two ideas hold it together:

- **Everything follows one game state.** Using an object changes a flag in `gameState.js`; the room and the screen react to it. "Play again" only has to reset the state.
- **Puzzles are data.** Names, items, rules and jokes are in `src/data/`, separate from the engine.

To stay smooth on phones, the small parts of each model are merged, shadows are only redrawn when something moves, and the resolution drops by itself on slow devices. Weak phones start with simpler graphics.

### Add your own joke object

1. In `src/data/puzzles.js`, add its name to `OBJECT_NAMES`, and its messages to `LOOK_MESSAGES`.
2. In `src/game/world/Bedroom.js`, place the model and wrap it: `this.#interactive(model, 'my-object')`.

That is enough for the highlight, click, tap and `E` key.
More detail, including the full solution and known traps, is in [HANDOFF.md](HANDOFF.md).

## Roadmap

- [x] **Version 1:** the bedroom
- [x] Put the game online: <https://loadshedding-the-last-1.vercel.app/>
- [ ] Loading screen and mute button
- [ ] **Version 2:** living room
- [ ] **Version 3:** kitchen and rooftop

## Feedback

Found a bug, or have a better joke? [Open an issue](https://github.com/fuad-dv/LOADSHEDDING-THE-LAST-1-/issues).
For a bug, please add your device, your browser and what you did just before it happened.

## Made by

**MD Fuad Hassan Shiraji**

[Facebook](https://www.facebook.com/fuadhasan.fuad.737) · [Instagram](https://www.instagram.com/fuadhasan423/) · [LinkedIn](https://www.linkedin.com/in/fuadhassan23/) · [GitHub](https://github.com/fuad-dv)

Enjoyed it? You can [support the project](https://www.supportkori.com/netherworldbd). It is optional, and the game stays free.

## Credits

- Fonts: Baloo Da 2 and Hind Siliguri, under the SIL Open Font License. The license texts are in `src/assets/fonts`.
- 3D engine: three.js, under the MIT License.
