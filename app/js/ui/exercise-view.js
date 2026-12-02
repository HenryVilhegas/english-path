// Renderiza um exercício e liga a interação. Não decide se está certo: só coleta a resposta
// e avisa a sessão (onReady habilita "Verificar"; onPairsDone conclui o exercício de pares).
import { esc, $, $$ } from "./dom.js";
import { speak, SpeechRec, audDiff, audDiffHtml } from "./platform.js";
import { sentenceHtml } from "./wordpop.js";
import { shuffle } from "../core/random.js";
import { norm } from "../core/text.js";

const TITLES = {
  choosePt: "O que significa?", buildPt: "Traduza esta frase", buildEn: "Escreva em inglês", listenBuild: "Toque o que você ouvir",
  listenType: "Digite o que você ouvir", fill: "Complete a frase", pairs: "Ligue os pares", speak: "Fale esta frase", mcq: "Escolha a resposta certa",
};
const playBtns = (s) => `<div class="cl-listen">
  <button class="cl-play" data-say="${encodeURIComponent(s.en)}" aria-label="Ouvir de novo">🔊</button>
  <button class="cl-play slow" data-say="${encodeURIComponent(s.en)}" data-rate="0.6" aria-label="Ouvir devagar">🐢</button></div>`;
const enLine = (s) => `<div class="cl-en big" lang="en"><button class="cl-play mini" data-say="${encodeURIComponent(s.en)}" aria-label="Ouvir">🔊</button><span>${sentenceHtml(s.en)}</span></div>`;
const options = (opts, lang) => `<div class="cl-opts" role="radiogroup">` + opts.map((o, i) =>
  `<button class="cl-opt" role="radio" aria-checked="false" data-i="${i}"${lang ? ` lang="${lang}"` : ""}><span class="cl-key" aria-hidden="true">${i + 1}</span><span>${esc(o)}</span></button>`).join("") + `</div>`;
const bank = (ex) => `<div class="cl-answer" id="clAnswer" aria-label="Sua resposta" aria-live="polite"></div>
  <div class="cl-bank" id="clBank">${ex.bank.map((w, i) => `<button class="cl-tile" data-i="${i}"${ex.t === "buildPt" ? "" : ' lang="en"'}>${esc(w)}</button>`).join("")}</div>`;

export const exerciseHtml = (ex) => {
  let body = "";
  if (ex.t === "choosePt") body = enLine(ex.s) + options(ex.opts);
  else if (ex.t === "buildPt") body = enLine(ex.s) + bank(ex);
  else if (ex.t === "buildEn") body = `<p class="cl-pt">${esc(ex.s.pt)}</p>` + bank(ex);
  else if (ex.t === "listenBuild") body = playBtns(ex.s) + bank(ex);
  else if (ex.t === "listenType") body = playBtns(ex.s) + `<label class="sr-only" for="clType">Digite em inglês o que ouviu</label>
    <textarea id="clType" class="cl-type" rows="2" lang="en" placeholder="Digite em inglês" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>`;
  else if (ex.t === "fill") {
    const [a, ...rest] = ex.s.en.split(ex.s.k);
    body = `<p class="cl-en big" lang="en">${esc(a)}<span class="cl-gap" aria-label="lacuna">____</span>${esc(rest.join(ex.s.k))}</p>
      <p class="cl-pt small">${esc(ex.s.pt)}</p>` + options(ex.opts, "en");
  } else if (ex.t === "pairs") {
    const col = (side, idx) => shuffle(ex.pairs.map((p, i) => ({ t: p[idx], i }))).map((x) =>
      `<button class="cl-pair" data-side="${side}" data-i="${x.i}"${side === "l" ? ' lang="en"' : ""}>${esc(x.t)}</button>`).join("");
    body = `<div class="cl-pairs"><div class="cl-col">${col("l", 0)}</div><div class="cl-col">${col("r", 1)}</div></div>`;
  } else if (ex.t === "speak") body = enLine(ex.s) + `<button class="cl-mic" id="clMic">🎤 Toque para falar</button>
      <div id="clHeard" class="cl-heard" aria-live="polite"></div><button class="link-btn" id="clNoSpeak">Não posso falar agora</button>`;
  else if (ex.t === "mcq") body = `<div class="cl-q">${ex.q.q}</div>` + options(ex.q.o);
  return `<h2 class="cl-title" tabindex="-1">${TITLES[ex.t]}</h2>` + body;
};

/**
 * Liga a interação. state guarda a resposta em andamento (sel, choice, spoken).
 * hooks: { onReady(bool), onPairsDone(misses), onSkipSpeak() }
 */
export const bindExercise = (ex, state, hooks) => {
  if (["choosePt", "fill", "mcq"].includes(ex.t)) {
    $$(".cl-opt").forEach((b) => (b.onclick = () => {
      if (state.answered) return;
      $$(".cl-opt").forEach((x) => { x.classList.remove("sel"); x.setAttribute("aria-checked", "false"); });
      b.classList.add("sel"); b.setAttribute("aria-checked", "true");
      state.choice = Number(b.dataset.i); hooks.onReady(true);
    }));
  }
  if (ex.bank) bindBank(ex, state, hooks);
  if (ex.t === "listenType") {
    const ta = $("clType");
    ta.oninput = () => hooks.onReady(!!ta.value.trim());
    ta.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); hooks.onEnter(); } };
    setTimeout(() => ta.focus(), 50);
  }
  if (ex.t === "pairs") bindPairs(ex, state, hooks);
  if (ex.t === "speak") bindSpeak(ex, state, hooks);
  if (["choosePt", "buildPt", "listenBuild", "listenType"].includes(ex.t)) setTimeout(() => speak(ex.s.en, 1), 250);
};
export const typedAnswer = () => $("clType")?.value || "";

const bindBank = (ex, state, hooks) => {
  const ans = $("clAnswer"), bankEl = $("clBank");
  const redraw = () => {
    ans.innerHTML = state.sel.map((i) => `<button class="cl-tile in" data-i="${i}"${ex.t === "buildPt" ? "" : ' lang="en"'}>${esc(ex.bank[i])}</button>`).join("");
    $$(".cl-tile", bankEl).forEach((b) => {
      const used = state.sel.includes(Number(b.dataset.i));
      b.classList.toggle("used", used); b.setAttribute("aria-disabled", used ? "true" : "false");
    });
    $$(".cl-tile", ans).forEach((b) => (b.onclick = () => { if (state.answered) return; state.sel = state.sel.filter((x) => x !== Number(b.dataset.i)); redraw(); }));
    hooks.onReady(state.sel.length > 0);
  };
  $$(".cl-tile", bankEl).forEach((b) => (b.onclick = () => {
    const i = Number(b.dataset.i);
    if (state.answered || state.sel.includes(i)) return;
    state.sel.push(i); redraw();
    if (ex.t !== "buildPt") speak(ex.bank[i], 1);
  }));
  redraw();
};

const bindPairs = (ex, state, hooks) => {
  let pick = null, matched = 0;
  state.pairMisses = 0;
  $$(".cl-pair").forEach((b) => (b.onclick = () => {
    if (b.classList.contains("ok")) return;
    if (b.dataset.side === "l") speak(b.textContent, 1);
    if (!pick || pick.dataset.side === b.dataset.side) {
      pick?.classList.remove("sel"); pick = b; b.classList.add("sel"); return;
    }
    if (pick.dataset.i === b.dataset.i) {
      [pick, b].forEach((x) => { x.classList.remove("sel"); x.classList.add("ok"); x.disabled = true; });
      if (++matched === ex.pairs.length) hooks.onPairsDone(state.pairMisses);
    } else {
      state.pairMisses++;
      [pick, b].forEach((x) => { x.classList.add("miss"); setTimeout(() => x.classList.remove("miss", "sel"), 450); });
    }
    pick = null;
  }));
};

const bindSpeak = (ex, state, hooks) => {
  const mic = $("clMic"), heard = $("clHeard");
  $("clNoSpeak").onclick = hooks.onSkipSpeak;
  if (!SpeechRec) { heard.textContent = "Seu navegador não tem reconhecimento de voz. Use Chrome ou Edge, ou toque em 'Não posso falar agora'."; mic.disabled = true; return; }
  mic.onclick = () => {
    if (state.answered) return;
    const rec = new SpeechRec();
    rec.lang = "en-US"; rec.interimResults = false; rec.maxAlternatives = 3;
    mic.classList.add("on"); mic.textContent = "🎙️ Ouvindo...";
    rec.onresult = (e) => {
      const alts = [...e.results[0]].map((r) => r.transcript);
      let best = { score: 0 }, said = alts[0];
      alts.forEach((a) => { const d = audDiff(ex.s.en, a) || { score: norm(a) === norm(ex.s.en) ? 1 : 0 }; if (d.score > best.score) { best = d; said = a; } });
      state.spoken = { said, score: best.score };
      heard.innerHTML = `Você disse: <b lang="en">${esc(said)}</b>` + (best.e ? `<div class="cl-diff">${audDiffHtml(best)}</div>` : "");
      hooks.onReady(true);
    };
    rec.onerror = () => { heard.textContent = "Não consegui ouvir. Verifique o microfone e tente de novo."; };
    rec.onend = () => { mic.classList.remove("on"); mic.textContent = "🎤 Falar de novo"; };
    try { rec.start(); } catch { /* já está ouvindo */ }
  };
};

/** Marca certo/errado nas opções e trava a interação depois de verificar. */
export const lockExercise = (ex, ok) => {
  $$(".cl-opt").forEach((b) => {
    b.disabled = true;
    const i = Number(b.dataset.i);
    const right = ex.t === "mcq" ? i === ex.q.a : ex.t === "fill" ? ex.opts[i] === ex.s.k : ex.opts?.[i] === ex.s.pt;
    if (right) b.classList.add("right"); else if (b.classList.contains("sel")) b.classList.add("wrong");
  });
  $$(".cl-tile").forEach((b) => (b.disabled = true));
  ["clType", "clMic"].forEach((id) => { const el = $(id); if (el) el.disabled = true; });
  if (ex.t === "fill" && ok) $$(".cl-gap").forEach((g) => (g.textContent = ex.s.k));
};
