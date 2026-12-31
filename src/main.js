// Entry point: boot the game and nothing else.
import './styles/main.css';
import { Game } from './game/Game.js';

// First of all, so that it can also show errors while the game loads.
if (import.meta.env.DEV) (await import('./ui/touchDebug.js')).showTouchDebug();

const canvas = document.querySelector('#scene');
const uiRoot = document.querySelector('#ui');

// The phone and poster textures draw text on a canvas, so their font must be ready.
// The sample text makes the browser load both the Bangla and the Latin file.
await document.fonts.load('800 40px "Baloo Da 2"', 'পরীক্ষা Exam').catch(() => {});

try {
  const game = new Game({ canvas, uiRoot });
  game.start();

  // Debugging handles for the browser console, dev server only.
  if (import.meta.env.DEV) {
    window.__game = game;
    window.__state = await import('./systems/gameState.js');
  }

  // Release GPU memory and listeners when Vite hot-reloads the page modules.
  if (import.meta.hot) {
    import.meta.hot.accept();
    import.meta.hot.dispose(() => game.dispose());
  }
} catch (error) {
  console.error(error);
  const message = document.createElement('p');
  message.className = 'fatal';
  message.textContent =
    'গেম চালু করা গেল না। The game could not start. Check that WebGL (hardware acceleration) is enabled in your browser.';
  uiRoot.replaceChildren(message);
}
