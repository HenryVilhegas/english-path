// Sessão de exercícios: lição, revisão da unidade, revisão espaçada, prática, teste de pular
// e revisão de palavras. Controla fila, corações, combo, correção, explicação do erro e XP.
import { $, $$, esc, announce } from "./dom.js";
import { showView, speak } from "./platform.js";
import { load, save, update, units, unitById, allSentences, lexicon } from "./store.js";
import { beep } from "./sound.js";
import { sentenceHtml } from "./wordpop.js";
import { exerciseHtml, bindExercise, typedAnswer, lockExercise } from "./exercise-view.js";
import { showEnd, showFail } from "./endscreen.js";
import { showTeach } from "./teach.js";
import { reportItem } from "./report.js";
import { PLAN, buildLesson, lessonPool, grade, makeExercise, suits, BUILD_TYPES } from "../core/exercises.js";
import { MAX_HEARTS, addXp, markJumped, recordMistake, clearMistake } from "../core/progress.js";
import { scheduleUnit, enterReview, REV_DAYS, dueUnits } from "../core/review.js";
import { recordSentence, weakest } from "../core/vocab.js";
import { lemmasOf } from "../core/lexicon.js";
import { diagnose } from "../core/diagnose.js";
import { pickSome, pickOne } from "../core/random.js";
import { SpeechRec } from "./platform.js";

const PRAISE = ["Mandou bem!", "Excelente!", "Perfeito!", "Isso aí!", "Muito bom!", "Arrasou!"];
const HEART_KINDS = ["lesson", "test"];
let S = null;                 // sessão atual
let goMap = () => {};         // definido pelo main (evita import circular com o mapa)
export const setMapOpener = (fn) => { goMap = fn; };
export const current = () => S;

const canSpeak = () => !!SpeechRec && Date.now() > (load().noSpeakUntil || 0);
const hearts = () => (S.kind === "jump" ? S.localHearts : HEART_KINDS.includes(S.kind) ? load().hearts : null);

/** Lição normal: mostra a mini-aula na primeira vez que entra na unidade. */
export const startLesson = (unit, n) => {
  if (n === 1 && !load().taught[unit.id] && unit.teach?.length) {
    showTeach(unit, () => startSession("lesson", unit, n), { onQuit: leave });
    return;
  }
  startSession("lesson", unit, n);
};

export const startSession = (kind, unit, n, { exs, note } = {}) => {
  const p = load();
  if (HEART_KINDS.includes(kind) && p.hearts <= 0) { document.body.classList.add("in-lesson"); showFail({ onPractice: startPractice, onBack: leave }); return; }
  const speakOk = canSpeak();
  const queue = exs || (kind === "lesson" ? buildLesson(unit, PLAN[n], lessonPool(unit, n), { canSpeak: speakOk })
    : buildLesson(unit, PLAN[kind === "review" ? "review" : "test"], unit.s, { canSpeak: speakOk }));
  S = { kind, unit, n, note, queue, idx: 0, done: 0, wrong: 0, combo: 0, maxCombo: 0, bonus: 0, start: Date.now(),
    requeued: new Set(), localHearts: kind === "jump" ? 3 : null };
  document.body.classList.add("in-lesson");
  showView("cl");
  render();
};

export const leave = () => { S = null; document.body.classList.remove("in-lesson"); goMap(); };
const quit = () => {
  if (S && S.done > 0 && !confirm("Sair? O progresso desta lição será perdido.")) return;
  leave();
};

const headerHtml = () => {
  const total = S.done + (S.queue.length - S.idx), pct = total ? Math.round((S.done / total) * 100) : 0, h = hearts();
  const icon = { practice: "🏋️", review: "🔁", words: "📒" }[S.kind] || "";
  return `<div id="clTop"><div class="cl-head">
    <button class="cl-x" id="clQuit" aria-label="Sair da lição">✕</button>
    <div class="cl-bar" role="progressbar" aria-label="Progresso" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><div class="cl-bar-fill" style="width:${pct}%"></div></div>
    ${h != null ? `<span class="cl-hearts" aria-label="${h} corações">❤️ ${h}</span>` : `<span class="cl-hearts practice" aria-hidden="true">${icon}</span>`}
    <button class="cl-flag" id="clFlag" title="Reportar problema nesta frase" aria-label="Reportar problema">🚩</button></div>
    ${S.combo >= 3 ? `<p class="cl-combo">${S.combo} seguidas!</p>` : ""}</div>`;
};
const bindTop = () => {
  $("clQuit").onclick = quit;
  $("clFlag").onclick = () => {
    const ex = S.queue[S.idx];
    if (!ex) return;
    const item = ex.s ? { id: ex.s.id, en: ex.s.en, pt: ex.s.pt, t: ex.t } : ex.q ? { id: `${S.unit?.id}/mcq`, en: ex.q.q, t: "mcq" }
      : { id: `${S.unit?.id}/pairs`, en: ex.pairs.map((x) => x.join(" = ")).join("; "), t: "pairs" };
    reportItem(item, $("clFlag"));
  };
};

const render = () => {
  if (S.idx >= S.queue.length) { finish(); return; }
  const ex = S.queue[S.idx];
  Object.assign(S, { answered: false, sel: [], choice: null, spoken: null, pairMisses: 0 });
  $("clBody").innerHTML = headerHtml() + `<div class="cl-card">${exerciseHtml(ex)}</div>
    <div class="cl-foot" id="clFoot"><button class="btn primary cl-check" id="clCheck" disabled>Verificar</button></div>`;
  bindTop();
  const check = $("clCheck");
  check.onclick = () => (S.answered ? next() : evaluate());
  bindExercise(ex, S, {
    onReady: (ok) => { check.disabled = !ok; },
    onEnter: () => { if (!check.disabled) check.click(); },
    onPairsDone: () => evaluate(),
    onSkipSpeak: () => {
      update((p) => { p.noSpeakUntil = Date.now() + 60 * 60 * 1000; });
      S.queue.forEach((q, i) => { if (i >= S.idx && q.t === "speak") q.t = "listenType"; });
      render();
    },
  });
};

const evaluate = () => {
  const ex = S.queue[S.idx];
  let r;
  if (ex.t === "pairs") r = { ok: true, correct: "" };
  else if (ex.t === "speak") r = { ok: (S.spoken?.score || 0) >= 0.75, correct: ex.s.en };
  else if (ex.t === "listenType") r = grade(ex, typedAnswer());
  else r = grade(ex, BUILD_TYPES.includes(ex.t) ? S.sel : S.choice);
  S.answered = true;
  const p = load();
  const sid = ex.s?.id;
  if (r.ok) {
    S.done++; S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (S.combo % 5 === 0) S.bonus += 2;
    if (["practice", "words"].includes(S.kind)) clearMistake(p, sid);
    beep("ok");
  } else {
    S.wrong++; S.combo = 0;
    recordMistake(p, sid);
    if (HEART_KINDS.includes(S.kind)) p.hearts = Math.max(0, p.hearts - 1);
    if (S.kind === "jump") S.localHearts--;
    if (!S.requeued.has(S.idx)) { S.requeued.add(S.queue.length); S.queue.push(regen(ex)); }
    beep("bad");
  }
  const lex = lexicon();
  if (ex.s && lex && ex.t !== "pairs") recordSentence(p.words, lemmasOf(lex, ex.s.en), r.ok);
  save(p);
  lockExercise(ex, r.ok);
  feedback(ex, r);
};
const regen = (ex) => (ex.s ? makeExercise(ex.t, ex.s, (unitById(ex.s.uid) || S.unit).s, unitById(ex.s.uid) || S.unit) : ex);

const whyHtml = (ex, r) => {
  if (r.ok || !r.given) return "";
  const lang = ex.t === "buildPt" ? "pt" : "en";
  const found = diagnose(r.correct, r.given, { lex: lexicon(), lang });
  if (!found.length) return "";
  return `<ul class="cl-why" aria-label="Por que está errado">${found.map((f) => `<li><b>${esc(f.kind)}:</b> ${esc(f.msg)}</li>`).join("")}</ul>`;
};

const feedback = (ex, r) => {
  const tip = ex.s?.tip, h = hearts();
  const sayBtn = ex.s ? `<button class="cl-play mini" data-say="${encodeURIComponent(ex.s.en)}" aria-label="Ouvir">🔊</button>` : "";
  let body;
  if (r.ok) {
    body = `<b>${ex.t === "pairs" && S.pairMisses ? "Pronto!" : pickOne(PRAISE)}</b>`;
    if (r.typo) body += `<p>Atenção à escrita: <span class="cl-ans" lang="en">${esc(r.typo)}</span></p>`;
    if (ex.t === "buildPt") body += `<p class="cl-sub cl-ans" lang="en">${sayBtn}<span>${sentenceHtml(ex.s.en)}</span></p>`;
    if (ex.t === "speak") body += `<p>Pronúncia: ${Math.round(S.spoken.score * 100)}% das palavras reconhecidas.</p>`;
  } else {
    const showEn = ["buildEn", "listenBuild", "listenType", "fill", "speak"].includes(ex.t);
    body = `<b>Resposta certa:</b><p class="cl-ans"${showEn ? ' lang="en"' : ""}>${showEn ? `${sayBtn}<span>${sentenceHtml(r.correct)}</span>` : esc(r.correct)}</p>`;
    if (ex.s && showEn) body += `<p class="cl-sub">${esc(ex.s.pt)}</p>`;
    if (ex.t === "choosePt") body += `<p class="cl-sub">Toque nas palavras da frase acima para ver o significado de cada uma.</p>`;
    if (ex.t === "fill") body += `<p class="cl-sub">A lacuna pede <b lang="en">${esc(ex.s.k)}</b>.</p>`;
    body += whyHtml(ex, r);
    if (ex.t === "speak") body += `<p>Ela volta no fim da lição. Ouça com 🐢 e imite o ritmo.</p>`;
  }
  if (ex.t === "mcq" && ex.q.e) body += `<p class="cl-tip">${esc(ex.q.e)}</p>`;
  if (tip) body += `<p class="cl-tip">💡 ${esc(tip)}</p>`;
  const out = !r.ok && h === 0;
  $("clFoot").innerHTML = `<div class="cl-fb ${r.ok ? "ok" : "no"}" role="status"><div class="cl-fb-text">${body}</div>
    <button class="btn cl-check ${r.ok ? "ok" : "no"}" id="clCheck">${out ? "Ver resultado" : "Continuar"}</button></div>`;
  announce(r.ok ? "Correto" : `Incorreto. Resposta certa: ${r.correct}`);
  $("clCheck").onclick = next;
  $("clCheck").focus();
  $("clTop").outerHTML = headerHtml(); bindTop();
};

const next = () => {
  if (!S) return;
  if (hearts() === 0) { const jump = S.kind === "jump"; S = null; showFail({ jump, onPractice: startPractice, onBack: leave }); return; }
  S.idx++;
  render();
  $$(".cl-card .cl-title")[0]?.focus();
};

const finish = () => {
  const s = S, p = load();
  const secs = Math.round((Date.now() - s.start) / 1000), answers = s.done + s.wrong;
  const acc = answers ? Math.round((s.done / answers) * 100) : 100;
  let xp = 0, title = "Lição concluída!", hero = "🎉";
  if (s.kind === "lesson") {
    const key = `${s.unit.id}:${s.n}`, first = !p.done[key];
    xp = (first ? 10 : 5) + (s.wrong ? 0 : 5);
    p.done[key] = { acc: Math.max(acc, p.done[key]?.acc || 0) };
    if (s.n === 3 && first) { title = `Unidade ${s.unit.n} concluída!`; enterReview(p, s.unit.id); }
  } else if (s.kind === "test") {
    xp = 15 + (s.wrong ? 0 : 5); hero = "🏆"; p.done[`${s.unit.id}:test`] = { acc }; scheduleUnit(p, s.unit.id, acc);
    title = "Revisão da unidade concluída!";
  } else if (s.kind === "review") {
    xp = 10 + (s.wrong ? 0 : 5); hero = "🔁";
    const r = scheduleUnit(p, s.unit.id, acc);
    title = acc >= 80 ? `Unidade revisada. Próxima revisão em ${REV_DAYS[r.box]} dias.` : "Revisão feita. Ela volta amanhã para fixar melhor.";
  } else if (s.kind === "practice" || s.kind === "words") {
    xp = 8; p.hearts = MAX_HEARTS; hero = s.kind === "words" ? "📒" : "🏋️";
    title = s.kind === "words" ? "Palavras revisadas. Corações recarregados." : "Prática concluída. Corações recarregados.";
  } else if (s.kind === "jump") {
    xp = 20; hero = "⏩"; markJumped(p, units(), s.unit); title = `Você pulou para a Unidade ${s.unit.n}!`;
  }
  xp += s.bonus;
  const r = addXp(p, xp);
  save(p);
  S = null;
  showEnd({ hero, title, xp, acc, secs, maxCombo: s.maxCombo, streak: p.streak, goal: p.goal, ...r, primary: ["Continuar", leave] });
};

// ---------- Práticas ----------
const PRACTICE_TYPES = ["buildEn", "listenType", "fill", "speak", "listenBuild", "buildEn", "fill", "listenType"];
const exercisesFor = (pool) => pool.slice(0, 8).map((s, i) => {
  const unit = unitById(s.uid);
  let t = PRACTICE_TYPES[i % PRACTICE_TYPES.length];
  if (t === "speak" && !canSpeak()) t = "buildEn";
  if (!suits(t, s)) t = suits("buildEn", s) ? "buildEn" : "choosePt";
  return makeExercise(t, s, unit.s, unit);
});

/** Prática: primeiro os erros; se forem poucos, completa com unidades a revisar ou já estudadas. */
export const startPractice = () => {
  const p = load(), byId = new Map(allSentences().map((s) => [s.id, s]));
  let pool = Object.entries(p.mistakes).sort((a, b) => b[1] - a[1]).map(([id]) => byId.get(id)).filter(Boolean).slice(0, 12);
  if (pool.length < 4) {
    const due = dueUnits(p, units());
    const src = (due.length ? due : units().filter((u) => p.done[`${u.id}:1`])).flatMap((u) => u.s);
    pool = pool.concat(pickSome((src.length ? src : units()[0].s).filter((s) => !pool.includes(s)), 8 - pool.length));
  }
  startSession("practice", units()[0], 0, { exs: exercisesFor(pool) });
};

/** Revisão de palavras: frases com as palavras mais fracas do caderno. */
export const startWordReview = (lemmas) => {
  const lex = lexicon(), p = load();
  const targets = new Set(lemmas?.length ? lemmas : weakest(p.words, 30));
  const pool = allSentences().filter((s) => p.done[`${s.uid}:1`] && lemmasOf(lex, s.en).some((l) => targets.has(l)));
  if (pool.length < 3) { alert("Ainda não há palavras suficientes para revisar. Faça algumas lições primeiro."); return; }
  startSession("words", units()[0], 0, { exs: exercisesFor(pickSome(pool, 8)) });
};

/** Atalhos de teclado dentro da lição: Enter verifica/continua, 1-9 escolhe opção. */
export const initSessionKeys = () => document.addEventListener("keydown", (e) => {
  if (!$("view-cl").classList.contains("active")) return;
  const tag = e.target?.tagName;
  if (tag === "TEXTAREA" || tag === "INPUT" || (tag === "BUTTON" && e.key === "Enter")) return;
  if (e.target?.closest?.("[data-w]") || !$("wordPop").hidden) return;
  const check = $("clCheck");
  if (e.key === "Enter") { if (check && !check.disabled) { e.preventDefault(); check.click(); } return; }
  if (/^[1-9]$/.test(e.key)) { const o = $$(".cl-opt")[Number(e.key) - 1]; if (o && !o.disabled) o.click(); }
});
export { speak };
