// Utilitários de DOM. Todo texto vindo de dados passa por esc() antes de virar HTML.
export const $ = (id) => document.getElementById(id);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Liga cliques por atributo data-*: onData(root, "guide", (value, el) => ...) */
export const onData = (root, attr, fn) => $$(`[data-${attr}]`, root).forEach((el) => {
  el.addEventListener("click", (e) => fn(el.dataset[attr.replace(/-([a-z])/g, (_, c) => c.toUpperCase())], el, e));
});
export const announce = (msg) => { const r = $("srLive"); if (r) { r.textContent = ""; requestAnimationFrame(() => (r.textContent = msg)); } };
