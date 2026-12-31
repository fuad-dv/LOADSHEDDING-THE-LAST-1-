// Dev server only: one line that shows whether touches reach the game, and any error.
const EVENTS = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchend', 'touchcancel'];

export function showTouchDebug() {
  const line = document.createElement('div');
  line.className = 'touch-debug';
  document.body.append(line);

  let last = 'no touch yet';
  let error = '';
  let frames = 0;
  for (const type of EVENTS) {
    window.addEventListener(
      type,
      (event) => {
        if (event.pointerType === 'mouse') return;
        const point = event.changedTouches?.[0] ?? event;
        const target = event.target.id || event.target.className || event.target.tagName;
        last = `${type} #${event.pointerId ?? point.identifier} ${Math.round(point.clientX)},${Math.round(point.clientY)} on ${target}`;
      },
      { capture: true, passive: true },
    );
  }
  window.addEventListener('error', (event) => (error = event.message));
  window.addEventListener('unhandledrejection', (event) => (error = String(event.reason)));

  const count = () => {
    frames++;
    requestAnimationFrame(count);
  };
  count();
  setInterval(() => {
    const locked = document.pointerLockElement ? ' LOCKED' : '';
    line.textContent = `${last} | ${window.__game?.state ?? 'loading'}${locked} ${frames * 4}fps ${error}`;
    frames = 0;
  }, 250);
}
