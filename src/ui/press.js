// Makes a button work while other fingers are on the screen. Phones may send no `click`
// for a second finger, so touch uses pointer events. Mouse and keyboard still use `click`.
const SLOP = 12; // pixels a finger may slide off the button and still count
const IGNORE_CLICK_MS = 500;

/** Calls `handler` once per press of `button`. */
export function onPress(button, handler) {
  let finger = null; // pointerId of the finger on this button
  let lastTouch = -Infinity;

  button.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') finger ??= event.pointerId;
  });
  button.addEventListener('pointercancel', (event) => {
    if (event.pointerId === finger) finger = null;
  });
  button.addEventListener('pointerup', (event) => {
    if (event.pointerId !== finger) return;
    finger = null;
    lastTouch = performance.now();
    if (isInside(button, event)) handler();
  });
  // Cancels the click that the browser makes out of a touch. If the press just opened a
  // window, that click would land on whatever is under the finger now.
  button.addEventListener('touchend', (event) => event.cancelable && event.preventDefault(), { passive: false });
  button.addEventListener('click', () => {
    if (performance.now() - lastTouch > IGNORE_CLICK_MS) handler(); // in case one still comes through
  });
}

function isInside(button, { clientX, clientY }) {
  const box = button.getBoundingClientRect();
  return clientX > box.left - SLOP && clientX < box.right + SLOP && clientY > box.top - SLOP && clientY < box.bottom + SLOP;
}
