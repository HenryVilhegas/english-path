// Mini-aula: 2 a 4 cartões que ensinam a regra/expressão da unidade antes da lição 1.
import { $, esc } from "./dom.js";
import { showView } from "./platform.js";
import { sentenceHtml } from "./wordpop.js";
import { update } from "./store.js";

export const teachCardHtml = (c) => `
  <h3 class="tc-title">${esc(c.t)}</h3>
  <p class="tc-body">${c.p}</p>
  <ul class="tc-ex">${c.ex.map(([en, pt]) => `<li><button class="cl-play mini" data-say="${encodeURIComponent(en)}" aria-label="Ouvir">🔊</button>
    <span><span class="en" lang="en">${sentenceHtml(en)}</span><span class="pt">${esc(pt)}</span></span></li>`).join("")}</ul>
  ${c.vs ? `<p class="tc-vs"><span class="no" lang="en"><s>${esc(c.vs[0])}</s></span><span class="yes" lang="en">${esc(c.vs[1])}</span></p>` : ""}`;

/** Mostra os cartões um a um; no fim chama onDone(). */
export const showTeach = (unit, onDone, { onQuit } = {}) => {
  const cards = unit.teach || [];
  if (!cards.length) { onDone(); return; }
  let i = 0;
  document.body.classList.add("in-lesson");
  const render = () => {
    const c = cards[i];
    $("clBody").innerHTML = `
      <div class="cl-head"><button class="cl-x" id="tcQuit" aria-label="Sair">✕</button>
        <div class="cl-bar" role="progressbar" aria-label="Progresso da mini-aula" aria-valuemin="0" aria-valuemax="${cards.length}" aria-valuenow="${i + 1}"><div class="cl-bar-fill" style="width:${Math.round(((i + 1) / cards.length) * 100)}%"></div></div>
        <span class="cl-step">${i + 1}/${cards.length}</span></div>
      <article class="cl-card teach" aria-labelledby="tcT">
        <p class="tc-kicker">Antes de praticar · ${esc(unit.title)}</p>
        <div id="tcT">${teachCardHtml(c)}</div>
        <p class="muted small">Toque em qualquer palavra em inglês para ver o significado.</p>
      </article>
      <div class="cl-foot"><button class="btn ghost" id="tcSkip">Pular</button><button class="btn primary cl-check" id="tcNext">${i < cards.length - 1 ? "Próximo" : "Começar a lição"}</button></div>`;
    $("tcQuit").onclick = () => (onQuit ? onQuit() : onDone());
    $("tcSkip").onclick = finish;
    $("tcNext").onclick = () => (i < cards.length - 1 ? (i++, render()) : finish());
    $("tcNext").focus();
  };
  const finish = () => { update((p) => { p.taught[unit.id] = true; }); onDone(); };
  showView("cl");
  render();
};
