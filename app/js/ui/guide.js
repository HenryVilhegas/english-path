// Guia da unidade: mini-aula, dicas, frases-chave (palavras tocáveis), vocabulário, história e gramática.
import { $, esc } from "./dom.js";
import { showView, openModuleStudy } from "./platform.js";
import { unitById, loadTalks } from "./store.js";
import { sentenceHtml } from "./wordpop.js";
import { teachCardHtml } from "./teach.js";
import { coreSentences } from "../core/exercises.js";
import { startTalk } from "./talk.js";

let backTo = () => {};
export const setGuideBack = (fn) => { backTo = fn; };

const studySummary = async (u) => {
  try {
    const r = await fetch(`data/${u.module}-study.json`);
    const sec = r.ok ? (await r.json()).sections.find((x) => x.title === u.section) : null;
    return sec ? sec.blocks.map((b) => (b.h ? `<h4>${b.h}</h4>` : "") + (b.p ? `<p>${b.p}</p>` : "") + (b.list ? `<ul>${b.list.map((i) => `<li>${i}</li>`).join("")}</ul>` : "")).join("") : "";
  } catch { return ""; }
};

export const openGuide = async (uid) => {
  const u = unitById(uid);
  showView("guide");
  const lv = u.level.toLowerCase();
  $("guideBody").innerHTML = `
    <header class="exit-sign solo"><span class="exit-tab">Saída ${u.n}</span>
      <p class="sign-route"><span class="shield lv-${lv}">${u.level}</span></p><h2>${esc(u.title)}</h2><p class="sign-intro">${esc(u.intro)}</p></header>
    <p class="muted small">Toque em qualquer palavra em inglês para ver significado, pronúncia e armadilhas.</p>
    <section class="g-sec"><h3>Mini-aula</h3>${(u.teach || []).map((c) => `<div class="teach-card">${teachCardHtml(c)}</div>`).join("")}</section>
    ${u.tips.length ? `<section class="g-sec"><h3>Dicas de nativo</h3><ul class="g-tips">${u.tips.map((t) => `<li>${t}</li>`).join("")}</ul></section>` : ""}
    <section class="g-sec"><h3>Frases-chave</h3><ul class="g-list">${coreSentences(u).map((s) => `<li>
      <button class="cl-play mini" data-say="${encodeURIComponent(s.en)}" aria-label="Ouvir">🔊</button>
      <div><span class="en" lang="en">${sentenceHtml(s.en)}</span><span class="pt">${esc(s.pt)}</span>${s.tip ? `<small>💡 ${esc(s.tip)}</small>` : ""}</div></li>`).join("")}</ul></section>
    <section class="g-sec"><h3>Vocabulário</h3><dl class="g-pairs">${u.pairs.map(([en, pt]) => `<div><dt lang="en">${sentenceHtml(en)}</dt><dd>${esc(pt)}</dd></div>`).join("")}</dl></section>
    ${u.story ? `<section class="g-sec"><h3>História: ${esc(u.story.title)}</h3><div class="g-story">${u.story.lines.map((l) =>
      `<p><button class="cl-play mini" data-say="${encodeURIComponent(l.en)}" aria-label="Ouvir">🔊</button><b>${esc(u.story.cast[l.who] || l.who)}:</b> <span lang="en">${sentenceHtml(l.en)}</span> <span class="pt">${esc(l.pt)}</span></p>`).join("")}</div></section>` : ""}
    <section class="g-sec" id="guideStudy"></section>
    <div class="g-actions"><button class="btn ghost" id="guideTalk" hidden></button><button class="btn ghost" id="guideFull">Material completo do módulo</button></div>`;
  $("guideFull").onclick = () => openModuleStudy(u.module);
  const study = await studySummary(u);
  if (study) $("guideStudy").innerHTML = `<h3>Resumo da gramática</h3><div class="g-study">${study}</div>`;
  loadTalks().then((ts) => {
    const t = ts.find((x) => x.unit === u.id), b = $("guideTalk");
    if (t && b) { b.hidden = false; b.textContent = `Praticar conversa: ${t.title}`; b.onclick = () => startTalk(t.id, backTo); }
  }).catch(() => {});
};
