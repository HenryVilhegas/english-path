// 💬 Conversar: o parceiro pergunta (com áudio), você responde livre, escrevendo ou falando.
// Correção local (core/grammar.js), respostas-modelo e prompt pronto para correção completa com IA.
import { $, $$, esc } from "./dom.js";
import { showView, speak, speakBtn, SpeechRec } from "./platform.js";
import { load, save, loadTalks, unitById } from "./store.js";
import { beep } from "./sound.js";
import { sentenceHtml } from "./wordpop.js";
import { showEnd } from "./endscreen.js";
import { analyzeAnswer } from "../core/grammar.js";
import { addXp, unitComplete } from "../core/progress.js";
import { pickOne } from "../core/random.js";

let S = null, talks = [], onExit = () => {};
const LEVELS = ["A1", "A2", "B1", "B2", "C1"];

export const openTalkList = async (exit) => {
  if (exit) onExit = exit;
  document.body.classList.remove("in-lesson");
  showView("talk");
  const box = $("talkBody");
  try { talks = await loadTalks(); } catch { box.innerHTML = `<p class="muted">Não consegui carregar as conversas. Verifique a conexão e tente de novo.</p>`; return; }
  const p = load();
  box.innerHTML = `<h2>Conversar</h2>
    <p class="muted">Situações reais: o parceiro pergunta, você responde do seu jeito, escrevendo ou falando. A correção aponta erros comuns de brasileiros e mostra como um nativo diria.</p>` +
    LEVELS.map((lv) => {
      const list = talks.filter((c) => c.level === lv);
      return list.length ? `<h3 class="tk-lv"><span class="shield lv-${lv.toLowerCase()}">${lv}</span></h3><div class="tk-grid">` + list.map((c) => {
        const u = unitById(c.unit), d = p.talks[c.id];
        return `<button class="tk-card${d ? " done" : ""}" data-talk="${c.id}"><b>${esc(c.title)}</b><span>${esc(c.setting)}</span>` +
          (u && !unitComplete(p, u) ? `<small class="muted">Recomendado depois da Unidade ${u.n}</small>` : "") +
          (d ? `<em>${d.best}/${c.turns.length} respostas sem erro</em>` : "") + `</button>`;
      }).join("") + `</div>` : "";
    }).join("");
  $$("[data-talk]", box).forEach((b) => (b.onclick = () => startTalk(b.dataset.talk)));
};

export const startTalk = async (id, exit) => {
  if (exit) onExit = exit;
  talks = talks.length ? talks : await loadTalks();
  S = { c: talks.find((x) => x.id === id), i: 0, answers: [], start: Date.now() };
  document.body.classList.add("in-lesson");
  showView("talk");
  render(true);
};

const bubble = (who, text, pt, me, idx) => `<li class="st-line ${me ? "c3 right me" : "c0"}">
  <span class="st-av" aria-hidden="true">${me ? "Eu" : esc(who[0])}</span><div class="st-bubble"><span class="st-name">${esc(who)}</span>
  <span class="en" lang="en">${me ? esc(text) : sentenceHtml(text)}</span>
  ${me ? "" : `<button class="cl-play mini" data-say="${encodeURIComponent(text)}" data-alt="1" data-pitch="1.1" aria-label="Ouvir">🔊</button>
  <button class="st-tr" data-tr="${idx}" aria-expanded="false">Tradução</button><span class="pt" id="ttr${idx}" hidden>${esc(pt)}</span>`}</div></li>`;

const render = (speakNow) => {
  const { c } = S;
  if (S.i >= c.turns.length) { finish(); return; }
  const turn = c.turns[S.i];
  const chat = S.answers.map((a, k) => bubble(c.partner, c.turns[k].q, c.turns[k].qpt, false, k) + bubble("Você", a.text, "", true)).join("") + bubble(c.partner, turn.q, turn.qpt, false, S.i);
  $("talkBody").innerHTML = `
    <div class="cl-head"><button class="cl-x" id="tkQuit" aria-label="Sair">✕</button>
      <div class="cl-bar" role="progressbar" aria-label="Progresso da conversa" aria-valuemin="0" aria-valuemax="${c.turns.length}" aria-valuenow="${S.i}"><div class="cl-bar-fill" style="width:${Math.round((S.i / c.turns.length) * 100)}%"></div></div></div>
    <article class="cl-card story"><h2 class="cl-title">${esc(c.title)}</h2><p class="st-cast">${esc(c.setting)}</p>
      <ol class="st-chat" id="tkChat">${chat}</ol>
      <label class="sr-only" for="tkText">Sua resposta em inglês</label>
      <textarea id="tkText" class="tk-text" rows="3" lang="en" placeholder="Responda em inglês..." autocomplete="off" spellcheck="false"></textarea>
      <div class="tk-tools">${SpeechRec ? `<button class="btn ghost small" id="tkMic">🎤 Falar</button>` : ""}<button class="btn ghost small" id="tkHint" aria-expanded="false">💡 Dica</button></div>
      <div class="tk-hint" id="tkHintBox" hidden><p>${esc(turn.hint)}</p><p class="muted">Expressões úteis: ${c.vocab.map((v) => `<b lang="en">${esc(v)}</b>`).join(", ")}</p></div>
      <div id="tkFb" aria-live="polite"></div></article>
    <div class="cl-foot" id="tkFoot"><button class="btn primary cl-check" id="tkSend" disabled>Responder</button></div>`;
  const ta = $("tkText"), send = $("tkSend");
  $("tkChat").scrollTop = $("tkChat").scrollHeight;
  $$(".st-tr").forEach((b) => (b.onclick = () => { const pt = $(`ttr${b.dataset.tr}`); pt.hidden = !pt.hidden; b.setAttribute("aria-expanded", String(!pt.hidden)); }));
  ta.oninput = () => (send.disabled = !ta.value.trim());
  ta.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (!send.disabled) send.click(); } };
  send.onclick = () => check(ta.value);
  $("tkQuit").onclick = () => { if (!S.answers.length || confirm("Sair da conversa?")) { S = null; openTalkList(); } };
  $("tkHint").onclick = (e) => { const h = $("tkHintBox"); h.hidden = !h.hidden; e.currentTarget.setAttribute("aria-expanded", String(!h.hidden)); };
  if ($("tkMic")) $("tkMic").onclick = () => listen(ta, $("tkMic"), send);
  if (speakNow) setTimeout(() => speak(turn.q, 1, { alt: 1, pitch: 1.1 }), 200);
  setTimeout(() => ta.focus(), 60);
};

const listen = (ta, mic, send) => {
  const r = new SpeechRec();
  r.lang = "en-US"; r.interimResults = false;
  mic.textContent = "🎙️ Ouvindo..."; mic.disabled = true;
  r.onresult = (e) => {
    const said = e.results[0][0].transcript.trim();
    ta.value = (ta.value.trim() ? ta.value.trim() + " " : "") + said.charAt(0).toUpperCase() + said.slice(1);
    send.disabled = !ta.value.trim();
  };
  r.onend = r.onerror = () => { mic.textContent = "🎤 Falar"; mic.disabled = false; };
  try { r.start(); } catch { r.onend(); }
};

const check = (text) => {
  const turn = S.c.turns[S.i], a = analyzeAnswer(text, turn);
  let html = `<div class="tk-fb ${a.ok ? "ok" : "no"}">`;
  if (a.short) html += `<p>Tente uma resposta completa, com pelo menos 3 palavras. Nativos raramente respondem só "yes".</p>`;
  if (a.ok) html += `<p><b>${pickOne(["Perfeito!", "Mandou bem!", "Isso aí!"])}</b> Nenhum erro comum encontrado.</p>`;
  a.issues.forEach(([cat, fix]) => (html += `<p>⚠️ <b>${esc(cat)}:</b> ${esc(fix)}</p>`));
  a.needs.forEach((n) => (html += `<p>${n.ok ? "✅" : "🎯"} ${esc(n.msg)}</p>`));
  a.tips.forEach((t) => (html += `<p class="muted">${esc(t)}</p>`));
  html += `<div class="tk-models"><b>Como um nativo poderia responder:</b>` + turn.models.map((m) => `<p>${speakBtn(m)}<span lang="en">${sentenceHtml(m)}</span></p>`).join("") + `</div>
    <p class="muted small">A correção automática pega os erros mais comuns, não todos. No fim, você pode copiar a conversa e pedir uma correção completa.</p></div>`;
  $("tkFb").innerHTML = html;
  $("tkText").disabled = true;
  ["tkMic", "tkHint"].forEach((id) => { const b = $(id); if (b) b.disabled = true; });
  $("tkFoot").innerHTML = `<button class="btn ghost" id="tkRetry">Reescrever</button><button class="btn primary cl-check" id="tkNext">Continuar</button>`;
  beep(a.ok ? "ok" : "bad");
  $("tkFb").scrollIntoView({ block: "start", behavior: "smooth" });
  $("tkRetry").onclick = () => { render(false); $("tkText").value = text; $("tkSend").disabled = false; };
  $("tkNext").onclick = () => { S.answers.push({ text: text.trim(), ok: a.ok, issues: a.issues.map((x) => x[0]) }); S.i++; render(true); };
  $("tkNext").focus();
};

const promptFor = (s) => `Sou brasileiro aprendendo inglês (nível ${s.c.level}). Corrija minhas respostas nesta conversa como um English coach: ` +
  `para cada erro mostre "original → correção (tipo do erro)", depois uma versão mais natural que um nativo americano diria, ` +
  `e no fim os 2 ou 3 padrões de erro que eu mais preciso treinar.\n\nCenário: ${s.c.title} — ${s.c.setting}\n\n` +
  s.c.turns.map((t, i) => `${s.c.partner}: ${t.q}\nEu: ${s.answers[i]?.text || "-"}`).join("\n\n");

const finish = () => {
  const s = S, { c } = s, good = s.answers.filter((a) => a.ok).length, p = load();
  const xp = (p.talks[c.id] ? 5 : 10) + (good === c.turns.length ? 5 : 0);
  p.talks[c.id] = { best: Math.max(good, p.talks[c.id]?.best || 0), at: new Date().toISOString().slice(0, 10) };
  const r = addXp(p, xp);
  save(p);
  const text = promptFor(s);
  S = null;
  showEnd({
    hero: "💬", title: "Conversa concluída!", xp, acc: Math.round((good / c.turns.length) * 100), streak: p.streak, goal: p.goal, ...r,
    extraHtml: `<ol class="tk-sum">${c.turns.map((t, i) => `<li><span class="muted" lang="en">${esc(t.q)}</span><br>${s.answers[i].ok ? "✅" : "⚠️"} <span lang="en">${esc(s.answers[i].text)}</span>` +
      (s.answers[i].issues.length ? ` <small class="muted">(${s.answers[i].issues.map(esc).join(", ")})</small>` : "") + `</li>`).join("")}</ol>
      <div class="tk-copy"><p><b>Quer uma correção completa?</b> Copie e cole numa conversa com uma IA (ex.: Claude).</p>
      <label class="sr-only" for="tkPrompt">Texto para copiar</label><textarea id="tkPrompt" rows="5" readonly>${esc(text)}</textarea>
      <button class="btn" id="tkCopy">Copiar conversa</button></div>`,
    secondary: ["Fazer de novo", () => startTalk(c.id)],
    primary: ["Outras conversas", () => openTalkList()],
  });
  $("tkCopy").onclick = async () => {
    try { await navigator.clipboard.writeText(text); } catch { $("tkPrompt").select(); document.execCommand("copy"); }
    $("tkCopy").textContent = "Copiado!";
  };
};
