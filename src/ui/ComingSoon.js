// Locked cards for the places of later versions. Only information: nothing to press.
import { COMING_SOON } from '../data/comingSoon.js';
import { element } from './dom.js';

const LOCK = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M7 10V7a5 5 0 0 1 10 0v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zm2.2 0h5.6V7a2.8 2.8 0 0 0-5.6 0zM12 14a1.6 1.6 0 0 0-.9 2.9V19h1.8v-2.1A1.6 1.6 0 0 0 12 14z"/></svg>';

export function createComingSoon() {
  const section = element(`
    <section class="soon">
      <h3><span lang="bn" data-bn></span> · <span data-en></span></h3>
      <ul class="soon__cards"></ul>
    </section>
  `);
  fill(section, COMING_SOON.heading);
  for (const place of COMING_SOON.places) {
    const card = element(`
      <li class="soon__card">
        ${LOCK}<span class="visually-hidden" data-locked></span>
        <strong><span lang="bn" data-bn></span> <span data-en></span></strong>
        <p><span lang="bn" data-bn></span> <span data-en></span></p>
      </li>
    `);
    card.querySelector('[data-locked]').textContent = COMING_SOON.locked;
    fill(card.querySelector('strong'), place);
    fill(card.querySelector('p'), place.teaser);
    section.lastElementChild.append(card);
  }
  return section;
}

function fill(target, { bangla, english }) {
  target.querySelector('[data-bn]').textContent = bangla;
  target.querySelector('[data-en]').textContent = english;
}
