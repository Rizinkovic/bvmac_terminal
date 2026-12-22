// Updates only what changed on screen, so the page does not flicker and clicks are never lost.
export function render(element, html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  patchChildren(element, template.content);
}

function patchChildren(current, next) {
  const oldNodes = [...current.childNodes];
  const newNodes = [...next.childNodes];
  newNodes.forEach((newNode, i) => {
    const oldNode = oldNodes[i];
    if (!oldNode) current.appendChild(newNode);
    else if (oldNode.nodeName !== newNode.nodeName) current.replaceChild(newNode, oldNode);
    else patchNode(oldNode, newNode);
  });
  oldNodes.slice(newNodes.length).forEach((node) => node.remove());
}

function patchNode(current, next) {
  if (current.nodeType !== Node.ELEMENT_NODE) {
    if (current.nodeValue !== next.nodeValue) current.nodeValue = next.nodeValue;
    return;
  }
  for (const { name } of [...current.attributes]) if (!next.hasAttribute(name)) current.removeAttribute(name);
  for (const { name, value } of next.attributes) {
    if (current.getAttribute(name) !== value) current.setAttribute(name, value);
  }
  patchChildren(current, next);
}

export const $ = (selector, root = document) => root.querySelector(selector);
export const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
