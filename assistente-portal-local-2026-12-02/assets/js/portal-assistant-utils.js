// Utilitários exclusivos do pacote: não substituem utils.js do portal.
const portalRoot = new URL("../../", import.meta.url);
export const url = (path) => new URL(path, portalRoot).href;
export const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};
