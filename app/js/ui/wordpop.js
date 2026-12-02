// "Toque na palavra": cada palavra de uma frase em inglês vira um botão que abre o verbete
// (significado, classe, pronúncia IPA e aproximada, relação com o lema e armadilha para brasileiro).
import { tokenize, lookup, posLabel } from "../core/lexicon.js";
import { lexicon, update } from "./store.js";
import { esc, $ } from "./dom.js";
import { speak } from "./platform.js";

/** HTML de uma frase com palavras tocáveis. Sem dicionário carregado, devolve texto puro. */
export const sentenceHtml = (text) => {
  const lex = lexicon();
  if (!lex) return esc(text);
  return tokenize(lex, text).map((t) => (t.key && lookup(lex, t.key)
    ? `<span class="w" role="button" tabindex="0" data-w="${esc(t.key)}">${esc(t.text)}</span>`
    : esc(t.text))).join("");
};

let lastTrigger = null;
const pop = () => $("wordPop");

const entryHtml = (e, shown) => `
  <div class="wp-head">
    <span class="wp-word" lang="en">${esc(shown || e.form)}</span>
    <button class="wp-say" data-wp-say="${esc(e.form)}" aria-label="Ouvir ${esc(e.form)}">🔊</button>
    <button class="wp-close" data-wp-close aria-label="Fechar">✕</button>
  </div>
  ${e.ipa ? `<p class="wp-pron"><span class="ipa" lang="en" title="Pronúncia no alfabeto fonético">${esc(e.ipa)}</span>${e.say ? ` <span class="wp-say-pt" title="Aproximação para quem fala português; maiúsculas = sílaba forte">diga: ${esc(e.say)}</span>` : ""}</p>` : ""}
  <p class="wp-pos">${esc(posLabel(e.pos))}${e.rel ? ` · <b>${esc(e.rel)}</b>` : ""}</p>
  <p class="wp-pt">${esc(e.pt)}</p>
  ${e.note ? `<p class="wp-note">💡 ${esc(e.note)}</p>` : ""}
  ${e.rel ? `<button class="wp-lemma" data-wp-open="${esc(e.lemma)}">Ver "${esc(e.lemma)}"</button>` : ""}`;

const place = (box, anchor) => {
  if (!anchor || window.matchMedia("(max-width: 640px)").matches) { box.classList.add("sheet"); box.style.cssText = ""; return; }
  box.classList.remove("sheet");
  const r = anchor.getBoundingClientRect(), w = Math.min(340, window.innerWidth - 24);
  const left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 12));
  const below = r.bottom + 8, fitsBelow = below + 260 < window.innerHeight;
  box.style.cssText = `left:${left}px;width:${w}px;` + (fitsBelow ? `top:${below}px` : `bottom:${window.innerHeight - r.top + 8}px`);
};

export const openWord = (key, anchor) => {
  const lex = lexicon(), e = lex && lookup(lex, key);
  if (!e) return;
  const box = pop();
  const shown = anchor?.dataset?.w === key ? anchor.textContent.trim() : "";
  box.innerHTML = entryHtml(e, /^[A-Za-z]/.test(shown) ? shown.replace(/[.,!?]+$/, "") : "");
  box.hidden = false;
  place(box, anchor);
  lastTrigger = anchor || lastTrigger;
  update((p) => { const w = (p.words[e.lemma] ??= { seen: 0, ok: 0, miss: 0 }); w.looked = (w.looked || 0) + 1; });
  box.querySelector(".wp-say").focus();
};
export const closeWord = () => {
  const box = pop();
  if (!box || box.hidden) return;
  box.hidden = true;
  lastTrigger?.focus?.();
};

/** Liga os eventos uma vez (delegação no documento inteiro). */
export const initWordPop = () => {
  document.addEventListener("click", (e) => {
    const w = e.target.closest?.("[data-w]");
    if (w) { e.preventDefault(); e.stopPropagation(); openWord(w.dataset.w, w); return; }
    const box = pop();
    if (!box || box.hidden) return;
    const say = e.target.closest("[data-wp-say]"), open = e.target.closest("[data-wp-open]");
    if (say) { speak(say.dataset.wpSay, 0.85); return; }
    if (open) { openWord(open.dataset.wpOpen, lastTrigger); return; }
    if (e.target.closest("[data-wp-close]") || !box.contains(e.target)) closeWord();
  }, true);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeWord();
    const w = e.target.closest?.("[data-w]");
    if (w && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openWord(w.dataset.w, w); }
  });
};
