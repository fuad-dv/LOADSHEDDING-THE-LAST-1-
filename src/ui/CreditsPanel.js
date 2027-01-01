// "Made by", social links and the support link. Used by the main menu and the result screen.
import { CREDITS, SOCIAL_LINKS, SUPPORT } from '../data/links.js';
import { element } from './dom.js';

// Logos as inline SVG: nothing to download, and they take the colour of the text.
const ICONS = {
  facebook: '<path d="M14 8.5V6.8c0-.8.5-1 .9-1H17V2.1L14.1 2C10.9 2 10 4.4 10 6v2.5H7.5V12H10v10h4V12h2.8l.5-3.5z"/>',
  instagram: '<g fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/></g><circle cx="17.2" cy="6.8" r="1.3"/>',
  linkedin: '<circle cx="5" cy="5" r="2.2"/><path d="M3.1 9h3.8v12H3.1zM9.3 9h3.6v1.7c.6-1.1 1.9-2 3.7-2 3.7 0 4.4 2.4 4.4 5.6V21h-3.8v-5.9c0-1.5 0-3.2-2-3.2s-2.2 1.5-2.2 3.1v6H9.3z"/>',
  github: '<path transform="scale(1.5)" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/>',
  heart: '<path d="M12 21S3 15.2 3 8.9C3 5.9 5.3 4 7.7 4c1.8 0 3.4 1 4.3 2.6C12.9 5 14.5 4 16.3 4 18.7 4 21 5.9 21 8.9 21 15.2 12 21 12 21z"/>',
};

const svg = (id) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICONS[id]}</svg>`;

/** @param {{ bangla: string, english: string }} [intro] an extra line at the top */
export function createCreditsPanel(intro) {
  const panel = element(`
    <div class="credits">
      <p class="credits__intro" data-intro></p>
      <p class="credits__by"><span data-by></span> <strong data-name></strong></p>
      <div class="credits__social" data-social></div>
      <a class="button credits__support" data-support>${svg('heart')}<span data-support-text></span></a>
      <p class="credits__note" data-note></p>
    </div>
  `);
  const find = (name) => panel.querySelector(`[data-${name}]`);

  find('intro').hidden = !intro;
  if (intro) fill(find('intro'), intro);
  fill(find('by'), CREDITS.madeBy);
  find('name').textContent = CREDITS.developerName;
  for (const { id, label, url } of SOCIAL_LINKS) {
    const link = element(`<a class="credits__icon">${svg(id)}<span class="credits__label" aria-hidden="true"></span></a>`);
    link.setAttribute('aria-label', `${label} ${CREDITS.newTab}`);
    link.lastElementChild.textContent = label;
    openInNewTab(link, url);
    find('social').append(link);
  }
  fill(find('support-text'), SUPPORT);
  openInNewTab(find('support'), SUPPORT.url);
  fill(find('note'), SUPPORT.note);
  return panel;
}

// "Bangla · English", with the Bangla part marked for screen readers.
function fill(target, { bangla, english }) {
  const part = document.createElement('span');
  part.lang = 'bn';
  part.textContent = bangla;
  target.replaceChildren(part, ` · ${english}`);
}

function openInNewTab(link, url) {
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer'; // the other site learns nothing about this page
}
