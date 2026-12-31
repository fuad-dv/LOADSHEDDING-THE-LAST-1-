// Is the player using a finger or a mouse? Decided by the last press, because some phones
// describe themselves wrongly in media queries and some laptops have both.
// CSS can use the `touch` class on <html>.
let touch = window.matchMedia('(pointer: coarse)').matches;

function setTouch(value) {
  touch = value;
  document.documentElement.classList.toggle('touch', touch);
}

setTouch(touch);
// `capture` makes this run before any other listener, so they all see the new value.
window.addEventListener('pointerdown', (event) => setTouch(event.pointerType === 'touch'), { capture: true });

export function isTouch() {
  return touch;
}
