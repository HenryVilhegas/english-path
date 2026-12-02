// Caderno de vocabulário: palavras vistas nas lições, com status, busca, filtro e revisão.
import { $, $$, esc } from "./dom.js";
import { showView, speak } from "./platform.js";
import { load, loadLexicon } from "./store.js";
import { lookup, posLabel } from "../core/lexicon.js";
import { statusOf, summary, STATUS } from "../core/vocab.js";
import { startWordReview } from "./session.js";

let filter = "all", query = "";

export const openWordbook = async () => {
  showView("words");
  const lex = await loadLexicon(), p = load(), sm = summary(p.words);
  const rows = Object.entries(p.words).map(([l, w]) => ({ l, w, e: lookup(lex, l), st: statusOf(w) })).filter((r) => r.e)
    .sort((a, b) => a.l.localeCompare(b.l));
  $("wordsBody").innerHTML = `<h2>Caderno de vocabulário</h2>
    <p class="muted">Toda palavra que aparece nas frases que você responde entra aqui. Ela vira <b>dominada</b> depois de 4 acertos com 80% de precisão.</p>
    <div class="wb-sum" role="group" aria-label="Filtrar por status">
      ${[["all", "Todas", sm.total], [STATUS.NEW, "Novas", sm[STATUS.NEW]], [STATUS.LEARNING, "Aprendendo", sm[STATUS.LEARNING]], [STATUS.KNOWN, "Dominadas", sm[STATUS.KNOWN]]]
        .map(([k, label, n]) => `<button class="wb-chip${filter === k ? " on" : ""}" data-f="${k}" aria-pressed="${filter === k}">${label} <b>${n}</b></button>`).join("")}
    </div>
    <div class="wb-tools"><label class="sr-only" for="wbSearch">Buscar palavra</label>
      <input id="wbSearch" type="search" placeholder="Buscar em inglês ou português" value="${esc(query)}" autocomplete="off">
      <button class="btn primary small" id="wbReview"${sm.total ? "" : " disabled"}>Revisar palavras fracas</button></div>
    ${rows.length ? `<ul class="wb-list" id="wbList">${rows.map((r) => `<li data-st="${r.st}" data-q="${esc((r.l + " " + r.e.pt).toLowerCase())}">
        <button class="wb-word" data-w="${esc(r.l)}" lang="en">${esc(r.l)}</button>
        <span class="wb-pt">${esc(r.e.pt)}</span>
        <span class="wb-meta"><span class="wb-st st-${r.st}">${r.st}</span><small>${esc(posLabel(r.e.pos))} · ${r.w.ok} acerto${r.w.ok === 1 ? "" : "s"}, ${r.w.miss} erro${r.w.miss === 1 ? "" : "s"}</small></span>
        <button class="cl-play mini" data-sayw="${esc(r.l)}" aria-label="Ouvir ${esc(r.l)}">🔊</button></li>`).join("")}</ul>`
      : `<p class="empty">Seu caderno está vazio. Faça a primeira lição da trilha e as palavras aparecem aqui.</p>`}`;
  const apply = () => $$("#wbList li").forEach((li) => {
    li.hidden = (filter !== "all" && li.dataset.st !== filter) || (query && !li.dataset.q.includes(query));
  });
  $$("[data-f]").forEach((b) => (b.onclick = () => { filter = b.dataset.f; openWordbook(); }));
  $("wbSearch").oninput = (e) => { query = e.target.value.trim().toLowerCase(); apply(); };
  $$("[data-sayw]").forEach((b) => (b.onclick = () => speak(b.dataset.sayw, 0.9)));
  $("wbReview").onclick = () => startWordReview();
  apply();
};
