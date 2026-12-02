// Tela de fim (lição, história, conversa...) e de falha (sem corações).
import { $, esc } from "./dom.js";
import { showView } from "./platform.js";
import { beep } from "./sound.js";

/** opts: { hero, title, xp, acc, secs, maxCombo, streak, streakUp, goal, goalHit, extraHtml, primary: [label, fn], secondary: [label, fn] } */
export const showEnd = (o) => {
  const mm = Math.floor((o.secs || 0) / 60), ss = String((o.secs || 0) % 60).padStart(2, "0");
  $("clEndBody").innerHTML = `<div class="end">
    <div class="end-hero" aria-hidden="true">${o.hero}</div><h2 tabindex="-1" id="endTitle">${esc(o.title)}</h2>
    <dl class="end-stats">
      <div class="end-stat xp"><dt>XP</dt><dd>+${o.xp}</dd></div>
      ${o.acc != null ? `<div class="end-stat acc"><dt>Precisão</dt><dd>${o.acc}%</dd></div>` : ""}
      ${o.secs != null ? `<div class="end-stat time"><dt>Tempo</dt><dd>${mm}:${ss}</dd></div>` : ""}
    </dl>
    ${o.maxCombo >= 5 ? `<p class="end-note">Maior sequência: ${o.maxCombo} acertos seguidos</p>` : ""}
    ${o.streakUp ? `<div class="end-streak"><b>${o.streak} dia${o.streak > 1 ? "s" : ""} seguidos</b><p>Volte amanhã para não perder a ofensiva.</p></div>` : ""}
    ${o.goalHit ? `<div class="end-goal">Meta diária de ${o.goal} XP batida.</div>` : ""}
    ${o.extraHtml || ""}
    <div class="end-actions">
      ${o.secondary ? `<button class="btn ghost" id="endSecondary">${esc(o.secondary[0])}</button>` : ""}
      <button class="btn primary" id="endPrimary">${esc(o.primary[0])}</button>
    </div></div>`;
  showView("clend");
  beep("done");
  $("endPrimary").onclick = o.primary[1];
  if (o.secondary) $("endSecondary").onclick = o.secondary[1];
  $("endTitle").focus();
};

export const showFail = ({ jump, onPractice, onBack }) => {
  $("clEndBody").innerHTML = `<div class="end">
    <div class="end-hero" aria-hidden="true">💔</div><h2 tabindex="-1" id="endTitle">${jump ? "Não foi dessa vez" : "Seus corações acabaram"}</h2>
    <p class="muted">${jump ? "Para pular, é preciso terminar o teste com pelo menos 1 coração. Fazendo as lições você aprende mais." : "Uma Prática rápida com seus erros recarrega os corações. Ela não gasta corações."}</p>
    <div class="end-actions">
      <button class="btn ghost" id="endSecondary">Voltar ao mapa</button>
      ${jump ? "" : `<button class="btn primary" id="endPrimary">Praticar e recarregar</button>`}
    </div></div>`;
  showView("clend");
  $("endSecondary").onclick = onBack;
  if (!jump) $("endPrimary").onclick = onPractice;
  $("endTitle").focus();
};
