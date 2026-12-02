// Histórias: diálogo linha a linha com áudio (voz/tom por personagem), tradução ao tocar
// e perguntas de compreensão no meio. Não gasta corações.
import { $, $$, esc } from "./dom.js";
import { showView, speak } from "./platform.js";
import { load, save } from "./store.js";
import { beep } from "./sound.js";
import { sentenceHtml } from "./wordpop.js";
import { showEnd } from "./endscreen.js";
import { reportItem } from "./report.js";
import { addXp } from "../core/progress.js";
import { pickOne } from "../core/random.js";

const PITCH = [1, 1.18, 0.88, 1.08];
const PRAISE = ["Isso aí!", "Boa leitura!", "Exato!", "Mandou bem!"];
let S = null, onExit = () => {};

export const startStory = (unit, exit) => {
  onExit = exit;
  const st = unit.story, steps = [];
  st.lines.forEach((_, i) => { steps.push({ line: i }); st.qs.forEach((q, qi) => q.after === i && steps.push({ q: qi })); });
  S = { unit, st, steps, i: 1, done: 0, wrong: 0, start: Date.now(), cast: Object.keys(st.cast) };
  document.body.classList.add("in-lesson");
  showView("cl");
  render();
};

const lineHtml = (l, idx) => {
  const ci = Math.max(0, S.cast.indexOf(l.who)), name = S.st.cast[l.who] || l.who;
  return `<li class="st-line c${ci % 4}${ci % 2 ? " right" : ""}">
    <span class="st-av" aria-hidden="true">${esc(name[0])}</span>
    <div class="st-bubble"><span class="st-name">${esc(name)}</span>
      <span class="en" lang="en">${sentenceHtml(l.en)}</span>
      <button class="cl-play mini" data-say="${encodeURIComponent(l.en)}" data-alt="${ci}" data-pitch="${PITCH[ci % 4]}" aria-label="Ouvir ${esc(name)}">🔊</button>
      <button class="st-tr" data-tr="${idx}" aria-expanded="false">Tradução</button>
      <span class="pt" id="tr${idx}" hidden>${esc(l.pt)}</span></div></li>`;
};

const render = () => {
  const { st, steps } = S, total = steps.length;
  if (S.i > total) { finish(); return; }
  const step = steps[S.i - 1], isQ = step.q != null;
  const shown = steps.slice(0, S.i).filter((x) => x.line != null).map((x) => x.line);
  $("clBody").innerHTML = `
    <div class="cl-head"><button class="cl-x" id="stQuit" aria-label="Sair">✕</button>
      <div class="cl-bar" role="progressbar" aria-label="Progresso da história" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${S.i}"><div class="cl-bar-fill" style="width:${Math.round((S.i / total) * 100)}%"></div></div>
      <button class="cl-flag" id="clFlag" aria-label="Reportar problema">🚩</button></div>
    <article class="cl-card story"><h2 class="cl-title">${esc(st.title)}</h2>
      <p class="st-cast">${Object.values(st.cast).map(esc).join(", ")}</p>
      <ol class="st-chat" id="stChat" aria-live="polite">${shown.map((i) => lineHtml(st.lines[i], i)).join("")}</ol>
      ${isQ ? `<div class="st-q"><p><b>${esc(st.qs[step.q].q)}</b></p><div class="cl-opts" role="radiogroup">${st.qs[step.q].o.map((o, i) =>
        `<button class="cl-opt" role="radio" aria-checked="false" data-i="${i}"><span class="cl-key" aria-hidden="true">${i + 1}</span><span>${esc(o)}</span></button>`).join("")}</div></div>` : ""}
    </article>
    <div class="cl-foot" id="clFoot"><button class="btn primary cl-check" id="clCheck"${isQ ? " disabled" : ""}>${isQ ? "Verificar" : S.i >= total ? "Concluir" : "Continuar"}</button></div>`;
  $("stQuit").onclick = () => { if (!S.done || confirm("Sair da história?")) exit(); };
  $("clFlag").onclick = () => {
    const item = isQ ? { id: `${S.unit.id}/story-q${step.q}`, en: st.qs[step.q].q, t: "story-q" }
      : { id: `${S.unit.id}/story-${step.line}`, en: st.lines[step.line].en, pt: st.lines[step.line].pt, t: "story" };
    reportItem(item, $("clFlag"));
  };
  $$(".st-tr").forEach((b) => (b.onclick = () => {
    const pt = $(`tr${b.dataset.tr}`); pt.hidden = !pt.hidden; b.setAttribute("aria-expanded", String(!pt.hidden));
  }));
  const chat = $("stChat"), last = chat.lastElementChild;
  if (last && !isQ) {
    last.classList.add("new"); last.scrollIntoView({ block: "nearest" });
    const l = st.lines[step.line], ci = Math.max(0, S.cast.indexOf(l.who));
    setTimeout(() => speak(l.en, 1, { alt: ci, pitch: PITCH[ci % 4] }), 150);
  }
  const check = $("clCheck");
  if (isQ) {
    $$(".st-q")[0].scrollIntoView({ block: "center" });
    let choice = null;
    $$(".cl-opt").forEach((b) => (b.onclick = () => {
      $$(".cl-opt").forEach((x) => { x.classList.remove("sel"); x.setAttribute("aria-checked", "false"); });
      b.classList.add("sel"); b.setAttribute("aria-checked", "true"); choice = Number(b.dataset.i); check.disabled = false;
    }));
    check.onclick = () => answer(st.qs[step.q], choice);
  } else check.onclick = () => { S.i++; render(); };
  check.focus();
};

const answer = (q, choice) => {
  const ok = choice === q.a;
  ok ? (S.done++, beep("ok")) : (S.wrong++, beep("bad"));
  $$(".cl-opt").forEach((b) => {
    b.disabled = true; const i = Number(b.dataset.i);
    if (i === q.a) b.classList.add("right"); else if (b.classList.contains("sel")) b.classList.add("wrong");
  });
  $("clFoot").innerHTML = `<div class="cl-fb ${ok ? "ok" : "no"}" role="status"><div class="cl-fb-text">
    <b>${ok ? pickOne(PRAISE) : "Resposta certa: " + esc(q.o[q.a])}</b>${q.e ? `<p class="cl-tip">💡 ${esc(q.e)}</p>` : ""}</div>
    <button class="btn cl-check ${ok ? "ok" : "no"}" id="clCheck">Continuar</button></div>`;
  $("clCheck").onclick = () => { S.i++; render(); };
  $("clCheck").focus();
};

const exit = () => { S = null; document.body.classList.remove("in-lesson"); onExit(); };
const finish = () => {
  const p = load(), key = `${S.unit.id}:story`, answers = S.done + S.wrong;
  const acc = answers ? Math.round((S.done / answers) * 100) : 100;
  const xp = (p.done[key] ? 5 : 10) + (S.wrong ? 0 : 5);
  p.done[key] = { acc };
  const r = addXp(p, xp);
  save(p);
  const title = S.st.title, secs = Math.round((Date.now() - S.start) / 1000);
  S = null;
  showEnd({ hero: "📖", title: `História concluída: ${title}`, xp, acc, secs, streak: p.streak, goal: p.goal, ...r, primary: ["Continuar", exit] });
};
