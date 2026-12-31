// The single source of truth for progress: flags, phone battery and collected items.
// Change it only through the functions below, so that listeners hear about it.
// (Not to be confused with `State` in Game.js, which is menu / playing / paused.)
import { START_PROGRESS } from '../data/puzzles.js';

const listeners = new Set();

export const gameState = {
  flags: { ...START_PROGRESS.flags },
  battery: START_PROGRESS.battery, // percent, 0 to 100
  items: [], // ids of collected items, in the order they were picked up
};

export function getFlag(name) {
  checkFlag(name);
  return gameState.flags[name];
}

export function setFlag(name, value = true) {
  checkFlag(name);
  if (gameState.flags[name] === value) return; // nothing changed, so stay quiet
  gameState.flags[name] = value;
  for (const listener of listeners) listener(name, value);
}

/**
 * Calls `listener(name, value)` every time any flag changes.
 * @returns {() => void} call it to stop listening
 */
export function onFlagChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setBattery(percent) {
  gameState.battery = Math.min(100, Math.max(0, percent));
}

export function collectItem(id) {
  if (!hasItem(id)) gameState.items.push(id);
}

export function hasItem(id) {
  return gameState.items.includes(id);
}

/** Back to the start of a round. Listeners stay, and hear about each flag that goes back. */
export function resetGameState() {
  gameState.battery = START_PROGRESS.battery;
  gameState.items.length = 0;
  for (const [name, value] of Object.entries(START_PROGRESS.flags)) setFlag(name, value);
}

// A typo such as 'candelLit' should fail loudly, not silently create a new flag.
function checkFlag(name) {
  if (!Object.hasOwn(gameState.flags, name)) throw new Error(`Unknown flag: ${name}`);
}
