// Turns a static HTML string into one element. Only ever pass literals written in
// this codebase; dynamic values go in through `textContent`.
export function element(html) {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  return template.content.firstElementChild;
}
