// Création d'éléments et mise à jour de l'écran sans perdre le focus ni le défilement.

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el[key] = value;
    else if (key === 'value') el.value = value;
    else if (key === 'checked') {
      el.checked = true;
      el.setAttribute('checked', '');
    } else if (key === 'class') el.className = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat(Infinity)) {
    if (child === undefined || child === null || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

const HANDLERS = ['onclick', 'oninput', 'onchange', 'onsubmit'];

function morph(from, to) {
  if (from.nodeName !== to.nodeName || from.dataset?.key !== to.dataset?.key) {
    from.replaceWith(to);
    return;
  }
  if (from.nodeType === Node.TEXT_NODE) {
    if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue;
    return;
  }
  const keepOpen = from.nodeName === 'DETAILS';
  for (const { name } of [...from.attributes]) {
    if (!to.hasAttribute(name) && !(keepOpen && name === 'open')) from.removeAttribute(name);
  }
  for (const { name, value } of [...to.attributes]) {
    if (from.getAttribute(name) !== value) from.setAttribute(name, value);
  }
  for (const handler of HANDLERS) from[handler] = to[handler];

  const isField = ['INPUT', 'TEXTAREA', 'SELECT'].includes(from.nodeName);
  if (from.nodeName !== 'TEXTAREA') {
    const current = [...from.childNodes];
    const next = [...to.childNodes];
    next.forEach((child, i) => (current[i] ? morph(current[i], child) : from.append(child)));
    current.slice(next.length).forEach((child) => child.remove());
  }
  if (isField) {
    if (document.activeElement !== from && from.value !== to.value) from.value = to.value;
    if (from.nodeName === 'INPUT') from.checked = to.checked;
  }
}

let currentKey = null;
let settling = null;

// Un nouvel écran ignore les appuis un court instant : le bouton suivant apparaît
// souvent au même endroit, et un double appui sauterait une étape.
function settle() {
  document.body.classList.add('settling');
  clearTimeout(settling);
  settling = setTimeout(() => document.body.classList.remove('settling'), 350);
}

export function mount(root, screen, onEnter) {
  const key = screen.dataset.key;
  const effect = screen.dataset.fx;
  if (!root.firstElementChild) root.append(screen);
  else morph(root.firstElementChild, screen);
  if (key !== currentKey) {
    currentKey = key;
    window.scrollTo(0, 0);
    settle();
    onEnter?.(effect);
  }
}

export const store = {
  get(key, area = 'localStorage') {
    try {
      return JSON.parse(window[area].getItem(key));
    } catch {
      return null;
    }
  },
  set(key, value, area = 'localStorage') {
    try {
      if (value === null) window[area].removeItem(key);
      else window[area].setItem(key, JSON.stringify(value));
    } catch {
      /* stockage indisponible : la partie continue en mémoire */
    }
  },
};
