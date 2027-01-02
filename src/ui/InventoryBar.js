// The row of item slots at the bottom of the screen. It redraws itself from the game state.
import { ITEMS, OBJECT_NAMES } from '../data/puzzles.js';
import { gameState, onItemsChange } from '../systems/gameState.js';
import { element } from './dom.js';
import { onPress } from './press.js';

const MIN_SLOTS = 4; // empty slots are shown up to this number; more items add more slots

export class InventoryBar {
  /** @param {{ onSelect: (id: string) => void }} handlers */
  constructor(root, { onSelect }) {
    this.onSelect = onSelect;
    this.element = element(`
      <div class="inventory">
        <span class="inventory__name" data-name role="status"></span>
        <div class="inventory__slots" data-slots role="group" aria-label="জিনিসপত্র / Items"></div>
        <span class="inventory__hint" data-hint hidden><kbd>1</kbd>–<kbd>9</kbd> Pick an item</span>
      </div>
    `);
    this.name = this.element.querySelector('[data-name]');
    this.slots = this.element.querySelector('[data-slots]');
    this.hint = this.element.querySelector('[data-hint]');
    root.append(this.element);

    this.mouseCaptured = false;
    this.stopListening = onItemsChange(() => this.#render());
    this.#render();
  }

  /** A captured mouse has no cursor to click the bar with, so point to the number keys. */
  setMouseCaptured(captured) {
    this.mouseCaptured = captured;
    this.#updateHint();
  }

  dispose() {
    this.stopListening();
    this.element.remove();
  }

  #render() {
    const { items, selectedItem } = gameState;
    const slots = items.map((id, index) => this.#createItem(id, index + 1, id === selectedItem));
    while (slots.length < MIN_SLOTS) slots.push(element('<span class="slot" aria-hidden="true"></span>'));
    this.slots.replaceChildren(...slots);
    this.name.textContent = selectedItem ? OBJECT_NAMES[selectedItem] : '';
    this.#updateHint();
  }

  // The button is rebuilt after each click, so it never keeps the keyboard focus and
  // Space or Enter cannot press it again by accident while walking around.
  #createItem(id, number, selected) {
    const button = element('<button type="button" class="slot"><img alt="" draggable="false"><span class="slot__number" aria-hidden="true"></span></button>');
    button.firstElementChild.src = ITEMS[id].icon;
    button.lastElementChild.textContent = number; // the key that selects it
    button.title = OBJECT_NAMES[id];
    button.setAttribute('aria-label', OBJECT_NAMES[id]);
    button.setAttribute('aria-pressed', String(selected));
    onPress(button, () => this.onSelect(id));
    return button;
  }

  #updateHint() {
    this.hint.hidden = !this.mouseCaptured || gameState.items.length === 0;
  }
}
