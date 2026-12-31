// Decides what happens when the player uses an object. All the details (codes, items,
// jokes) come from data/puzzles.js; this file only knows the rules.
import { CLOSE_UPS, ITEM_USES, ITEMS, LOCKS, LOOK_MESSAGES, MOVABLES, WRONG_ITEM } from '../data/puzzles.js';
import { collectItem, gameState, getFlag, hasItem, setFlag } from './gameState.js';
import { pickUp } from './inventory.js';

export class PuzzleSystem {
  /**
   * @param {object} handlers
   * @param {(message: { title: string, detail: string }) => void} handlers.showMessage
   * @param {(id: string) => void} handlers.openLock show the keypad of a locked object
   * @param {(id: string) => void} handlers.openCloseUp show the large picture of an object
   */
  constructor({ showMessage, openLock, openCloseUp }) {
    this.showMessage = showMessage;
    this.openLock = openLock;
    this.openCloseUp = openCloseUp;
    this.reset();
  }

  reset() {
    this.wrongCodes = 0;
  }

  /** The player tapped `id` or pressed E next to it. Returns false if no rule applies. */
  use(id) {
    if (this.#canPickUp(id)) {
      this.#take(id);
      return true;
    }

    const lock = LOCKS[id];
    if (lock && !getFlag(lock.flag)) {
      this.openLock(id);
      return true;
    }
    // Before the selected item: a player still holding the matchbox can move things too.
    const movable = MOVABLES[id];
    if (movable && !getFlag(movable.flag)) {
      this.#move(movable);
      return true;
    }
    if (gameState.selectedItem) {
      this.#useItem(gameState.selectedItem, id);
      return true;
    }
    if (CLOSE_UPS[id]) {
      this.openCloseUp(id);
      return true;
    }
    const look = LOOK_MESSAGES[id];
    if (!look) return false;
    this.showMessage(look.flag && getFlag(look.flag) ? look.after : look.before);
    return true;
  }

  /** False once an object has nothing left but jokes, so the E key can prefer its neighbours. */
  isUseful(id) {
    if (ITEMS[id]) return this.#canPickUp(id);
    const step = LOCKS[id] ?? MOVABLES[id];
    return !step || !getFlag(step.flag);
  }

  /** Returns null when the code is right, otherwise the message to show on the keypad. */
  tryCode(id, code) {
    const lock = LOCKS[id];
    if (code !== lock.code) return lock.wrong[this.wrongCodes++ % lock.wrong.length];
    setFlag(lock.flag);
    lock.gives.forEach(collectItem);
    this.showMessage(lock.opened);
    return null;
  }

  #canPickUp(id) {
    const item = ITEMS[id];
    return Boolean(item) && !hasItem(id) && (!item.needs || getFlag(item.needs));
  }

  #take(id) {
    const { flag, message } = ITEMS[id];
    pickUp(id);
    if (flag) setFlag(flag);
    if (message) this.showMessage(message);
  }

  #move({ needs, blocked, flag, message }) {
    if (needs && !getFlag(needs)) {
      this.showMessage(blocked);
      return;
    }
    setFlag(flag);
    this.showMessage(message);
  }

  #useItem(item, target) {
    const use = ITEM_USES.find((entry) => entry.item === item && entry.target === target);
    if (!use) {
      this.showMessage(WRONG_ITEM[item][target] ?? WRONG_ITEM[item].default);
      return;
    }
    const alreadyDone = getFlag(use.flag);
    setFlag(use.flag);
    this.showMessage(alreadyDone ? use.again : use.message);
  }
}
