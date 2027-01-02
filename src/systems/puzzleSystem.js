// Decides what happens when the player uses an object. All the details (codes, items,
// jokes) come from data/puzzles.js; this file only knows the rules.
import {
  CHARGING, CLOSE_UPS, DELAYED, ITEM_USES, ITEMS, LOCKS, LOOK_MESSAGES, MOVABLES, REMINDERS, WRONG_ITEM,
} from '../data/puzzles.js';
import { collectItem, gameState, getFlag, hasItem, selectItem, setBattery, setFlag } from './gameState.js';
import { pickUp, toggleSelected } from './inventory.js';

export class PuzzleSystem {
  /**
   * @param {object} handlers
   * @param {(message: { title: string, detail: string }) => void} handlers.showMessage
   * @param {(id: string) => void} handlers.openLock show the keypad of a locked object
   * @param {(id: string) => void} handlers.openCloseUp show the large picture of an object
   * @param {() => boolean} handlers.isMessageVisible
   * @param {(name: string) => void} handlers.playSound
   */
  constructor({ showMessage, openLock, openCloseUp, isMessageVisible, playSound }) {
    this.showMessage = showMessage;
    this.isMessageVisible = isMessageVisible;
    this.playSound = playSound;
    this.openLock = openLock;
    this.openCloseUp = openCloseUp;
    this.reset();
  }

  reset() {
    this.wrongCodes = 0;
    this.looks = {}; // object id -> how often the player looked at it
    this.delays = DELAYED.map((rule) => ({ rule, seconds: 0, done: false }));
    this.reminders = REMINDERS.map((rule) => ({ rule, seconds: 0, shown: 0 }));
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
    const messages = [look.flag && getFlag(look.flag) ? look.after : look.before].flat();
    this.looks[id] = (this.looks[id] ?? -1) + 1;
    this.showMessage(messages[this.looks[id] % messages.length]);
    return true;
  }

  /** The player tapped an item in the inventory bar. */
  tapHeldItem(id) {
    const held = gameState.selectedItem;
    // Works in both orders: power bank then phone, or phone then power bank.
    const use = held && (findUse(held, id) ?? findUse(id, held));
    // Once it is done, tapping goes back to plain selecting, or the two could never be swapped.
    if (use && !getFlag(use.flag)) {
      selectItem(null);
      this.#applyUse(use);
      return;
    }
    toggleSelected(id);
  }

  /** Call once per frame while playing. `delta` is in seconds. */
  update(delta) {
    this.#charge(delta);
    this.#runDelays(delta);
    this.#runReminders(delta);
  }

  /** False for objects that have only jokes (left), so that aiming can prefer their neighbours. */
  isUseful(id) {
    if (ITEMS[id]) return this.#canPickUp(id);
    const steps = [LOCKS[id], MOVABLES[id], CLOSE_UPS[id], ...ITEM_USES.filter((use) => use.target === id)];
    return steps.some((step) => step && !getFlag(step.flag));
  }

  /** Returns null when the code is right, otherwise the message to show on the keypad. */
  tryCode(id, code) {
    const lock = LOCKS[id];
    if (code !== gameState.codes[id]) return lock.wrong[this.wrongCodes++ % lock.wrong.length];
    setFlag(lock.flag);
    lock.gives.forEach(collectItem);
    this.showMessage(lock.opened);
    return null;
  }

  #charge(delta) {
    if (!getFlag(CHARGING.flag) || gameState.battery >= CHARGING.to) return;
    setBattery(Math.min(CHARGING.to, gameState.battery + CHARGING.percentPerSecond * delta));
  }

  #runDelays(delta) {
    for (const delay of this.delays) {
      const { when, after, flag, value, message } = delay.rule;
      if (delay.done || !getFlag(when)) continue;
      delay.seconds += delta;
      if (delay.seconds < after) continue;
      delay.done = true;
      setFlag(flag, value);
      this.showMessage(message);
    }
  }

  #runReminders(delta) {
    for (const reminder of this.reminders) {
      const { needs, until, first, every, messages } = reminder.rule;
      if ((needs && !getFlag(needs)) || getFlag(until)) continue;
      reminder.seconds += delta;
      // Wait for its turn instead of covering an answer the player is still reading.
      if (reminder.seconds < (reminder.shown ? every : first) || this.isMessageVisible()) continue;
      this.showMessage(messages[reminder.shown % messages.length]);
      reminder.shown++;
      reminder.seconds = 0;
    }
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
    const use = findUse(item, target);
    if (!use) {
      this.showMessage(WRONG_ITEM[item][target] ?? WRONG_ITEM[item].default);
      return;
    }
    if (getFlag(use.flag)) this.showMessage(use.again);
    else if (use.needs && !getFlag(use.needs)) this.showMessage(use.blocked);
    else this.#applyUse(use);
  }

  #applyUse({ flag, sound, message }) {
    setFlag(flag);
    if (sound) this.playSound(sound);
    this.showMessage(message);
  }
}

function findUse(item, target) {
  return ITEM_USES.find((entry) => entry.item === item && entry.target === target);
}
