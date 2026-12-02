// Mapa da trilha ("Interstate"): cada unidade é uma saída com placa verde; as paradas são
// mini-aula, lições, baú, história e revisão. Clicar numa parada abre os detalhes logo abaixo.
import { $, $$, esc } from "./dom.js";
import { showView } from "./platform.js";
import { load, save, update, units, unitById, loadCourse } from "./store.js";
import { beep } from "./sound.js";
import { isDone, unitComplete, nextLessonKey, lessonUnlocked, addXp, streakNow, todayXp, GOALS } from "../core/progress.js";
import { isDue, dueUnits } from "../core/review.js";
import { summary } from "../core/vocab.js";
import { startLesson, startSession, startPractice } from "./session.js";
import { showTeach } from "./teach.js";
import { startStory } from "./story.js";
import { openGuide } from "./guide.js";

const STOP_INFO = {
  teach: ["Mini-aula", "A regra e as expressões da unidade, com exemplos."],
  1: ["Lição 1", "Reconhecer: significado, pares e montar frases."],
  2: ["Lição 2", "Construir: montar frases, escutar e completar."],
  chest: ["Baú", "XP de bônus."],
  story: ["História", "Diálogo com áudio e perguntas de compreensão. Não gasta corações."],
  3: ["Lição 3", "Produzir: escutar e escrever, falar e traduzir."],
  test: ["Revisão da unidade", "12 exercícios mais difíceis, misturando tudo da unidade."],
};
let scrolled = false;

export const openPath = async () => {
  showView("path");
  document.body.classList.remove("in-lesson");
  const box = $("courseMap");
  if (!units().length) box.innerHTML = `<p class="muted">Carregando a trilha...</p>`;
  try { await loadCourse(); } catch { box.innerHTML = `<p class="muted">Não consegui carregar o curso. Abra pelo iniciar.bat ou pelo site publicado.</p>`; return; }
  const p = load();
  renderHud(p);
  const nextKey = nextLessonKey(p, units());
  box.innerHTML = units().map((u) => unitHtml(p, u, nextKey)).join("");
  const done = units().reduce((n, u) => n + [1, 2, 3].filter((k) => isDone(p, `${u.id}:${k}`)).length, 0);
  $("courseProgress").textContent = `${done} de ${units().length * 3} lições · ${units().filter((u) => unitComplete(p, u)).length} de ${units().length} unidades`;
  $$("[data-stop]", box).forEach((b) => (b.onclick = () => toggleStop(b)));
  $$("[data-guide]", box).forEach((b) => (b.onclick = () => openGuide(b.dataset.guide)));
  $$("[data-review]", box).forEach((b) => (b.onclick = () => startSession("review", unitById(b.dataset.review), "review")));
  $$("[data-jump]", box).forEach((b) => (b.onclick = () => {
    const u = unitById(b.dataset.jump);
    if (confirm(`Teste para pular para a Unidade ${u.n} (${u.title}): 12 exercícios e 3 corações. Se passar, as unidades anteriores ficam concluídas. Começar?`)) startSession("jump", u, 0);
  }));
  if (nextKey && !scrolled) {
    scrolled = true;
    const cur = box.querySelector(`[data-stop="${nextKey}"]`);
    setTimeout(() => cur && cur.getBoundingClientRect().top > innerHeight * 0.7 && cur.scrollIntoView({ block: "center" }), 60);
  }
};

const stopState = (p, u, key, kind, nextKey) => {
  if (kind === "teach") return p.taught[u.id] ? "done" : "open";
  if (kind === "chest") return isDone(p, key) ? "done" : isDone(p, `${u.id}:2`) ? "open" : "locked";
  if (kind === "story") return isDone(p, key) ? "done" : isDone(p, `${u.id}:2`) ? "open" : "locked";
  if (kind === "test") return isDone(p, key) && !isDue(p, u.id) ? "done" : unitComplete(p, u) ? "open" : "locked";
  if (isDone(p, key)) return "done";
  return key === nextKey ? "current" : lessonUnlocked(p, units(), u.id, Number(kind)) ? "open" : "locked";
};
const ICON = { done: "✓", locked: "", open: "", current: "" };

const unitHtml = (p, u, nextKey) => {
  const lv = u.level.toLowerCase(), complete = unitComplete(p, u), due = complete && isDue(p, u.id);
  const firstLocked = !lessonUnlocked(p, units(), u.id, 1);
  const kinds = ["teach", 1, 2, "chest", ...(u.story ? ["story"] : []), 3, "test"];
  return `<section class="exit${due ? " due" : ""}${complete ? " complete" : ""}" id="unit-${u.id}" aria-labelledby="t-${u.id}">
    <header class="exit-sign">
      <span class="exit-tab">Saída ${u.n}</span>
      <p class="sign-route"><span class="shield lv-${lv}">${u.level}</span>${due ? `<span class="sign-due">revisão pendente</span>` : ""}</p>
      <h3 id="t-${u.id}">${esc(u.title)}</h3>
      <p class="sign-intro">${esc(u.intro)}</p>
      <div class="sign-actions">
        <button class="sign-btn" data-guide="${u.id}">Guia da unidade</button>
        ${due ? `<button class="sign-btn strong" data-review="${u.id}">Revisar agora</button>` : ""}
        ${firstLocked ? `<button class="sign-btn" data-jump="${u.id}">Já sei, pular para cá</button>` : ""}
      </div>
    </header>
    <ol class="stops">${kinds.map((k) => {
      const key = `${u.id}:${k}`, st = stopState(p, u, key, k, nextKey), [name, desc] = STOP_INFO[k];
      const label = k === "story" ? `${name}: ${u.story.title}` : name;
      return `<li class="stop ${st} k-${k}">
        <button class="stop-btn" data-stop="${key}" aria-expanded="false" aria-controls="d-${key.replace(":", "-")}">
          <span class="stop-dot" aria-hidden="true">${ICON[st]}</span>
          <span class="stop-text"><b>${esc(label)}</b><small>${st === "locked" ? "Bloqueada" : st === "done" ? "Feita" : st === "current" ? "Próxima parada" : esc(desc)}</small></span>
        </button>
        <div class="stop-detail" id="d-${key.replace(":", "-")}" hidden></div></li>`;
    }).join("")}</ol></section>`;
};

const toggleStop = (btn) => {
  const detail = btn.nextElementSibling, open = btn.getAttribute("aria-expanded") === "true";
  $$(".stop-btn[aria-expanded=true]").forEach((b) => { b.setAttribute("aria-expanded", "false"); b.nextElementSibling.hidden = true; });
  if (open) return;
  const [uid, k] = btn.dataset.stop.split(":"), u = unitById(uid), p = load();
  const [msg, action, label] = stopAction(p, u, k);
  detail.innerHTML = `<p>${msg}</p>` + (action ? `<button class="btn primary small">${esc(label)}</button>` : "");
  if (action) detail.querySelector("button").onclick = action;
  detail.hidden = false;
  btn.setAttribute("aria-expanded", "true");
};

const stopAction = (p, u, k) => {
  const key = `${u.id}:${k}`;
  if (k === "teach") return [`${u.teach.length} cartões curtos: ${u.teach.map((c) => esc(c.t)).join("; ")}.`, () => showTeach(u, () => openPath(), { onQuit: openPath }), "Abrir mini-aula"];
  if (k === "chest") {
    if (isDone(p, key)) return ["Você já pegou esse bônus.", null];
    if (!isDone(p, `${u.id}:2`)) return ["Conclua a lição 2 para abrir.", null];
    return ["Um bônus de 10 a 20 XP.", () => {
      const xp = 10 + Math.floor(Math.random() * 11);
      update((q) => { q.done[key] = { xp }; addXp(q, xp); });
      beep("done"); alert(`+${xp} XP de bônus!`); openPath();
    }, "Abrir o baú"];
  }
  if (k === "story") {
    if (!isDone(p, `${u.id}:2`)) return ["Conclua a lição 2 para liberar.", null];
    return [`Um diálogo curto com áudio e ${u.story.qs.length} perguntas. Toque nas palavras para ver o significado.`, () => startStory(u, openPath), isDone(p, key) ? "Ler de novo (+5 XP)" : "Ler (+10 XP)"];
  }
  if (k === "test") {
    if (!unitComplete(p, u)) return ["Conclua as 3 lições para liberar.", null];
    if (isDue(p, u.id)) return ["Faz um tempo que você estudou esta unidade. Revise para não esquecer: 8 exercícios, sem corações.", () => startSession("review", u, "review"), "Revisar (+10 XP)"];
    return [STOP_INFO.test[1], () => startSession("test", u, "test"), "Começar (+15 XP)"];
  }
  const n = Number(k);
  if (!lessonUnlocked(p, units(), u.id, n)) return ["Conclua as lições anteriores para liberar.", null];
  const first = n === 1 && !p.taught[u.id];
  return [STOP_INFO[n][1] + (first ? " Antes, uma mini-aula rápida." : ""), () => startLesson(u, n), isDone(p, key) ? "Refazer (+5 XP)" : "Começar (+10 XP)"];
};

export const renderHud = (p = load()) => {
  const tx = todayXp(p), set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
  set("cHearts", `❤️ ${p.hearts}`); $("cHearts").setAttribute("aria-label", `${p.hearts} corações`);
  set("cStreak", `🔥 ${streakNow(p)}`); $("cStreak").setAttribute("aria-label", `Ofensiva de ${streakNow(p)} dias`);
  set("cXp", `${p.xp} XP`);
  set("cGoal", `Meta ${Math.min(tx, p.goal)}/${p.goal}`);
  $("cGoalBar").style.width = `${Math.min(100, Math.round((tx / p.goal) * 100))}%`;
  $("cGoal").classList.toggle("hit", tx >= p.goal);
  set("cSound", p.sound ? "🔊" : "🔇"); $("cSound").setAttribute("aria-pressed", String(p.sound));
  const mc = Object.keys(p.mistakes).length;
  set("cPractice", mc ? `Praticar erros (${mc})` : "Praticar");
  const due = units().length ? dueUnits(p, units()) : [];
  $("cReview").hidden = !due.length; set("cReview", `Revisar (${due.length})`);
  const sm = summary(p.words);
  set("cWords", sm.total ? `Caderno (${sm.total})` : "Caderno");
  set("pathXpTop", `${p.xp} XP`); set("pathStreakTop", `🔥 ${streakNow(p)}`);
};

export const bindHud = ({ openSettings, openTalks, openWordbook }) => {
  $("cPractice").onclick = () => loadCourse().then(startPractice);
  $("cReview").onclick = () => { const d = dueUnits(load(), units()); if (d.length) startSession("review", d[0], "review"); };
  $("cTalk").onclick = openTalks;
  $("cWords").onclick = openWordbook;
  $("cSettings").onclick = openSettings;
  $("cSound").onclick = () => { update((p) => { p.sound = !p.sound; }); renderHud(); };
  $("cGoal").onclick = () => {
    const p = load(), v = Number(prompt(`Meta diária de XP: ${GOALS.map((g) => `${g.xp} (${g.name})`).join(", ")}. Digite o número:`, String(p.goal)));
    if (GOALS.some((g) => g.xp === v)) { p.goal = v; save(p); renderHud(p); }
  };
};
