// The rules for picking up and selecting items. The data itself (which items the player
// holds, which one is selected) lives in gameState; drawing it is up to ui/InventoryBar.js.
import { ITEMS } from '../data/puzzles.js';
import { collectItem, gameState, hasItem, selectItem } from './gameState.js';

/** Puts an object from the room into the inventory. Returns false if it cannot be carried. */
export function pickUp(id) {
  if (!Object.hasOwn(ITEMS, id) || hasItem(id)) return false;
  collectItem(id);
  return true;
}

/** Selects a held item. Doing it again puts the item away, so nothing is selected. */
export function toggleSelected(id) {
  selectItem(gameState.selectedItem === id ? null : id);
}
