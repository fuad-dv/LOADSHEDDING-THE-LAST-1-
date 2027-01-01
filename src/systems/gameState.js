// The single source of truth for progress: flags, phone battery and collected items.
// Change it only through the functions below, so that listeners hear about it.
// (Not to be confused with `State` in Game.js, which is menu / playing / paused.)
import { LOCKS, START_PROGRESS } from '../data/puzzles.js';

const listeners = new Set();
const itemListeners = new Set();
const batteryListeners = new Set();

export const gameState = {
  codes: newCodes(), // lock id -> code, different in every round
  flags: { ...START_PROGRESS.flags },
  battery: START_PROGRESS.battery, // percent, 0 to 100
  items: [], // ids of collected items, in the order they were picked up
  selectedItem: null, // id of the item in the player's hand, or null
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
  const battery = Math.min(100, Math.max(0, percent));
  if (battery === gameState.battery) return;
  gameState.battery = battery;
  for (const listener of batteryListeners) listener(battery);
}

/**
 * Calls `listener(percent)` every time the battery changes.
 * @returns {() => void} call it to stop listening
 */
export function onBatteryChange(listener) {
  batteryListeners.add(listener);
  return () => batteryListeners.delete(listener);
}

export function collectItem(id) {
  if (hasItem(id)) return;
  gameState.items.push(id);
  notifyItems();
}

/** Pass null to select nothing. */
export function selectItem(id) {
  if (id !== null && !hasItem(id)) throw new Error(`Item not collected: ${id}`);
  if (gameState.selectedItem === id) return;
  gameState.selectedItem = id;
  notifyItems();
}

/**
 * Calls `listener()` every time the collected items or the selected item change.
 * @returns {() => void} call it to stop listening
 */
export function onItemsChange(listener) {
  itemListeners.add(listener);
  return () => itemListeners.delete(listener);
}

export function hasItem(id) {
  return gameState.items.includes(id);
}

/** Back to the start of a round. Listeners stay, and hear about whatever goes back. */
export function resetGameState() {
  gameState.codes = newCodes();
  setBattery(START_PROGRESS.battery);
  gameState.items.length = 0;
  gameState.selectedItem = null;
  notifyItems();
  for (const [name, value] of Object.entries(START_PROGRESS.flags)) setFlag(name, value);
}

function newCodes() {
  return Object.fromEntries(Object.entries(LOCKS).map(([id, lock]) => [id, randomCode(lock)]));
}

// Never starts with 0, so that it also looks like a room number.
function randomCode({ digits, notThese }) {
  const smallest = 10 ** (digits - 1);
  let code;
  do code = String(smallest + Math.floor(Math.random() * smallest * 9));
  while (notThese.includes(code));
  return code;
}

function notifyItems() {
  for (const listener of itemListeners) listener();
}

// A typo such as 'candelLit' should fail loudly, not silently create a new flag.
function checkFlag(name) {
  if (!Object.hasOwn(gameState.flags, name)) throw new Error(`Unknown flag: ${name}`);
}
