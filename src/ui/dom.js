// Turns a static HTML string into one element. Only ever pass literals written in
// this codebase; dynamic values go in through `textContent`.
export function element(html) {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  return template.content.firstElementChild;
}

// "Bangla · English", with the Bangla part marked for screen readers.
export function fill(target, { bangla, english }) {
  const part = document.createElement('span');
  part.lang = 'bn';
  part.textContent = bangla;
  target.replaceChildren(part, ` · ${english}`);
}

export function openInNewTab(link, url) {
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer'; // the other site learns nothing about this page
}
