// Sharing: the phone's own share menu where there is one, otherwise copy the link.
import { isTouch } from './touchMode.js';

/**
 * @param {{ title: string, text: string, url: string }} content
 * @param {HTMLElement} container where the helper field may be placed
 * @returns {Promise<'shared' | 'cancelled' | 'copied' | 'failed'>}
 */
export async function share(content, container) {
  // Browsers only offer this menu on https (and localhost), not on http://192.168...
  if (isTouch() && navigator.share) {
    try {
      await navigator.share(content);
      return 'shared';
    } catch (error) {
      if (error.name === 'AbortError') return 'cancelled'; // the player closed the menu
    }
  }
  return (await copy(content.url, container)) ? 'copied' : 'failed';
}

async function copy(text, container) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // The clipboard also needs https. This older way works everywhere: select and copy.
    const field = document.createElement('textarea');
    field.value = text;
    field.readOnly = true; // keeps the phone keyboard closed
    field.className = 'visually-hidden';
    container.append(field);
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    return copied;
  }
}
