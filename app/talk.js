// ===== 💬 Conversar: conversas guiadas com correção automática =====
// O parceiro pergunta (com áudio), você responde escrevendo ou falando. A correção roda no
// próprio navegador, sem IA e sem internet: padrões de erro comuns de brasileiros (base: skill
// "English Coaching" do tw93/waza), checagem do que a resposta deveria ter (passado, futuro...)
// e respostas-modelo de nativo. No fim dá para copiar tudo e pedir correção completa ao Claude.
// Dados: data/talk.json. Progresso: campo "talks" em english-course:v1 (course.js).

const TK = { data: null, s: null };

// ---- Padrões de erro (texto livre) ----
const TALK_PATTERNS = [
  [/\bdiscuss(es|ed|ing)? about\b/i, "Preposição a mais", "discuss já inclui o 'sobre': we discussed the plan."],
  [/\bdepend(s|ed|ing)? of\b/i, "Preposição errada", "depend on, não depend of."],
  [/\bmarried with\b/i, "Preposição errada", "married to, não married with."],
  [/\bgood in\b(?! (the|a|an) )/i, "Preposição errada", "good at (bom em algo): good at math."],
  [/\b(I|you|we|they|he|she) (have|has) \d+ years\b/i, "Decalque do português", "Idade usa 'be': I'm 30 (years old)."],
  [/\bsince \d+ (years|months|days|weeks)\b/i, "for x since", "Período usa for: for 5 years. Since é para ponto de início: since 2020."],
  [/\b(didn't|did not|doesn't|don't|did you|did he|did she|did they) (went|saw|did|ate|came|took|made|had|was|were|liked|wanted|got|bought|said)\b/i, "Forma do verbo", "Depois de did/didn't/does/don't vem o verbo na forma base: I didn't go, did you see."],
  [/\bmore (better|worse|bigger|easier|cheaper|faster)\b/i, "Comparativo duplo", "better/cheaper já são comparativos: tire o more."],
  [/\bmore (easy|cheap|big|fast|small|hard|nice|young|old|good)\b/i, "Comparativo", "Adjetivo curto ganha -er: easier, cheaper, bigger, faster, better."],
  [/\bexplain (me|him|her|us|them)\b/i, "Preposição faltando", "explain TO me: Can you explain it to me?"],
  [/\bsay (me|him|her|us|them)\b/i, "Verbo errado", "Com pessoa, use tell: tell me."],
  [/\b(he|she|it) don't\b/i, "Concordância", "he/she/it doesn't."],
  [/\b(he|she|it) have\b(?! to)/i, "Concordância", "he/she/it has."],
  [/\bI('m| am) agree\b/i, "Verbo", "agree já é verbo: I agree."],
  [/\b(make|made|making) a question\b/i, "Collocation", "ask a question."],
  [/\bprefer \w+ than\b/i, "Preposição errada", "prefer A to B."],
  [/\bpeople (is|was|has)\b/i, "Concordância", "people é plural: people are/were/have."],
  [/\b(informations|advices|furnitures|equipments|softwares|feedbacks)\b/i, "Substantivo incontável", "information, advice, software, feedback não têm plural."],
  [/\bgo(es|ing)? to home\b|\bwent to home\b/i, "Preposição a mais", "go home (sem to)."],
  [/\b(in|on) home\b/i, "Preposição", "em casa = at home (ou só home: I stayed home)."],
  [/\bin the weekend\b/i, "Preposição", "EUA: on the weekend."],
  [/\bassist(ed|ing)? (a |the )?(movie|film|game|series|show|tv)\b/i, "Falso cognato", "assistir = watch. Assist = ajudar."],
  [/^(is|was) (raining|cold|hot|late|early|sunny|hard|easy|important|possible)\b/i, "Sujeito faltando", "Inglês precisa de sujeito: It's raining, It's late."],
  [/\bwant(s|ed)? that (you|he|she|they|we|I)\b/i, "Estrutura", "want + pessoa + to: I want you to come."],
  [/\b(don't|didn't|doesn't|can't|won't|never)\b[^.?!]*\bnothing\b/i, "Dupla negação", "Com negativa use anything: I didn't do anything."],
  [/\benter(ed)? in\b(?! (a|the) (contest|competition|relationship))/i, "Preposição a mais", "enter the room (sem in)."],
  [/\barrive(d|s)? to\b/i, "Preposição", "arrive in (cidade/país) ou arrive at (lugar)."],
  [/\bif [^,.?!]* will\b/i, "Tempo verbal", "Depois de if, use presente: If it rains, we'll stay."],
  [/\blook(ing)? forward to (?!(the|your|our|my|it|that|this|seeing|meeting|hearing|working|talking|it)\b)[a-z]+(?<!ing)\b/i, "Gerúndio", "look forward to + -ing: looking forward to seeing you."],
  [/\b(I|we|they) (live|work|study|know) [^.?!]*\b(for|since) (\d+|one|two|three|four|five|six|seven|eight|nine|ten|many|a few|several) (years?|months?|weeks?)\b/i, "Present perfect", "Algo que começou no passado e continua: I've lived here for 5 years."],
  [/\b(am|is|are|'m|'s|'re) \w+ing [^.?!]*\bsince\b/i, "Present perfect continuous", "Com since: I've been working here since 2020."],
  [/(^|[\s(])i([\s',.?!]|$)/, "Maiúscula", "O pronome I é sempre maiúsculo."],
];
const VOWEL_EXC = /^(hour|honest|honor|heir)/i, CONS_EXC = /^(uni|use|usu|one|once|eu|u\.s)/i;
function articleIssues(t) {
  const out = [];
  for (const m of t.matchAll(/\b(a|an) ([A-Za-z][\w-]*)/gi)) {
    const art = m[1].toLowerCase(), w = m[2];
    const vowel = (/^[aeiou]/i.test(w) && !CONS_EXC.test(w)) || VOWEL_EXC.test(w);
    if (art === "a" && vowel) out.push(["Artigo", `an antes de som de vogal: an ${w}.`]);
    if (art === "an" && !vowel) out.push(["Artigo", `a antes de som de consoante: a ${w}.`]);
  }
  return out;
}
// ---- O que a resposta deveria ter ----
const NEEDS = {
  past: [/\b(was|were|did|went|had|got|made|took|saw|came|ran|found|said|told|left|met|bought|began|felt|kept|lost|thought|spent|sent|built|caught|chose|wrote|drove|gave|knew|became|broke|heard|paid|sat|slept|won|\w{2,}ed)\b/i, "Use o passado (went, was, worked...)."],
  future: [/\b(will|'ll|going to|gonna|won't)\b|\b(am|'m|are|'re|is|'s) \w+ing\b/i, "Fale do futuro (will, going to ou I'm + -ing)."],
  perfect: [/\b(have|has|'ve|haven't|hasn't|'s)( (never|always|already|just|ever|not|been))? (been|done|gone|seen|had|made|got|gotten|met|felt|kept|left|lost|bought|thought|taught|found|heard|read|run|won|sat|slept|spent|told|sent|built|caught|known|taken|given|eaten|written|driven|\w{2,}ed)\b/i, "Use present perfect (I've been, I've worked, has been...)."],
  question: [/\?/, "Faça uma pergunta (termine com ?)."],
  polite: [/\b(please|could|would|may|i'd like|thanks|thank you|sorry|excuse me|i'm afraid|perhaps|might)\b/i, "Seja educado (please, could, would, I'd like, I'm afraid...)."],
  cond: [/\b(if|would|'d|wish|rather|should have|could have|prefer)\b/i, "Use condicional (if, would, I'd, I wish...)."],
  reason: [/\b(because|since|so|as|that's why|due to|cause|'cause|unless|as long as)\b/i, "Dê um motivo (because, since, so...)."],
  opinion: [/\b(i think|in my opinion|i believe|i feel|i guess|i'd say|to me|personally|i see your point|it depends|i agree|i disagree|i don't think|i'm not sure|honestly)\b/i, "Deixe clara sua opinião (I think, In my opinion, I see your point, but...)."],
  number: [/\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|hundred|noon|midnight|half|quarter)\b/i, "Inclua um número ou horário."],
};
function analyzeAnswer(text, turn) {
  const t = text.trim();
  const words = (t.match(/[A-Za-z']+/g) || []).length;
  const issues = [];
  TALK_PATTERNS.forEach(([rx, cat, fix]) => { if (rx.test(t)) issues.push([cat, fix]); });
  issues.push(...articleIssues(t));
  if (/[ãõçáéíóúâêô]/i.test(t)) issues.push(["Português no meio", "Tem palavra em português. Se não souber a palavra, descreva com outras (a thing for..., a kind of...)."]);
  const needs = (turn.need || []).map((n) => ({ ok: NEEDS[n][0].test(t), msg: NEEDS[n][1] }));
  if ((turn.need || []).includes("past")) {
    const m = t.match(/\b(I|we|he|she|they) (go|eat|watch|play|stay|have|see|do|visit|meet|work|study|take|make|get|buy|come|spend|read|travel)\b/i);
    const PAST = { go: "went", eat: "ate", watch: "watched", play: "played", stay: "stayed", have: "had", see: "saw", do: "did", visit: "visited", meet: "met", work: "worked", study: "studied", take: "took", make: "made", get: "got", buy: "bought", come: "came", spend: "spent", read: "read", travel: "traveled" };
    if (m) issues.push(["Tempo verbal", `A pergunta é sobre o passado: "${m[0]}" → "${m[1]} ${PAST[m[2].toLowerCase()]}".`]);
  }
  const short = words < 3;
  const tips = [];
  if (t && !/^[A-Z"]/.test(t)) tips.push("Comece a frase com letra maiúscula.");
  if (t && !/[.!?]$/.test(t)) tips.push("Termine com pontuação (. ! ?).");
  const ok = !short && !issues.length && needs.every((n) => n.ok);
  return { words, issues, needs, short, tips, ok };
}

// ---- Dados e progresso ----
async function tkLoad() {
  if (!TK.data) TK.data = (await (await fetch("data/talk.json")).json()).talks;
  if (typeof cLoadData === "function") await cLoadData();
  return TK.data;
}
const tkProg = () => { const p = cLoad(); p.talks = p.talks || {}; return p; };

async function openTalkList() {
  document.body.classList.remove("in-lesson");
  showView("talk");
  const box = document.getElementById("talkBody");
  box.innerHTML = "<p class='muted'>Carregando...</p>";
  try { await tkLoad(); } catch { box.innerHTML = "<p class='muted'>Não consegui carregar as conversas.</p>"; return; }
  const p = tkProg();
  const lv = ["A1", "A2", "B1", "B2", "C1"];
  box.innerHTML = `<h2>💬 Conversar</h2><p class="muted">Situações reais: o parceiro pergunta, você responde do seu jeito, escrevendo ou falando. A correção aponta erros comuns de brasileiros e mostra como um nativo diria.</p>` +
    lv.map((l) => {
      const list = TK.data.filter((c) => c.level === l);
      if (!list.length) return "";
      return `<h3 class="tk-lv">${l}</h3><div class="tk-grid">` + list.map((c) => {
        const u = C.byId && C.byId[c.unit];
        const rec = u && !unitComplete(p, u) ? `<small class="muted">Recomendado depois da Unidade ${u.n}</small>` : "";
        const d = p.talks[c.id];
        return `<button class="tk-card${d ? " done" : ""}" data-talk="${c.id}"><b>${escHtml(c.title)}</b><span>${escHtml(c.setting)}</span>${rec}` +
          (d ? `<em>✓ ${d.best}/${c.turns.length} respostas sem erro</em>` : "") + `</button>`;
      }).join("") + `</div>`;
    }).join("");
  box.querySelectorAll("[data-talk]").forEach((b) => (b.onclick = () => startTalk(b.dataset.talk)));
}

// ---- Conversa ----
function startTalk(id) {
  const c = TK.data.find((x) => x.id === id);
  TK.s = { c, i: 0, answers: [], fb: null, start: Date.now() };
  document.body.classList.add("in-lesson");
  showView("talk");
  renderTalk(true);
}
const tkBubble = (who, text, pt, me, i) =>
  `<div class="st-line ${me ? "c0 right me" : "c1"}"><span class="st-av">${me ? "🙂" : escHtml(who[0])}</span><div class="st-bubble"><small>${escHtml(who)}</small>` +
  `<span class="en">${escHtml(text)}</span>` + (me ? "" : `<button class="speak" data-say="${encodeURIComponent(text)}" data-alt="1" data-pitch="1.1" aria-label="Ouvir">🔊</button>`) +
  (pt ? `<span class="pt" hidden>${escHtml(pt)}</span>` : "") + `</div></div>`;
function renderTalk(speakNow) {
  const s = TK.s, c = s.c;
  if (s.i >= c.turns.length) { finishTalk(); return; }
  const turn = c.turns[s.i];
  let chat = "";
  s.answers.forEach((a, k) => { chat += tkBubble(c.partner, c.turns[k].q, c.turns[k].qpt) + tkBubble("Você", a.text, "", true); });
  chat += tkBubble(c.partner, turn.q, turn.qpt);
  const pct = Math.round((s.i / c.turns.length) * 100);
  const sr = window.SpeechRecognition || window.webkitSpeechRecognition;
  document.getElementById("talkBody").innerHTML =
    `<div class="cl-head"><button class="cl-x" id="tkQuit" aria-label="Sair">✕</button><div class="cl-bar"><div class="cl-bar-fill" style="width:${pct}%"></div></div><span class="cl-hearts practice">💬</span></div>` +
    `<div class="cl-card story"><h2 class="cl-title">${escHtml(c.title)}</h2><p class="st-cast">${escHtml(c.setting)} <span class="muted">— toque na fala para ver a tradução</span></p>` +
    `<div class="st-chat" id="tkChat">${chat}</div>` +
    `<div class="tk-input" id="tkInput"><textarea id="tkText" rows="3" placeholder="Responda em inglês..." autocomplete="off" spellcheck="false"></textarea>` +
    `<div class="tk-tools">${sr ? `<button class="btn small ghost" id="tkMic">🎤 Falar</button>` : ""}<button class="btn small ghost" id="tkHint">💡 Dica</button></div>` +
    `<div class="tk-hint" id="tkHintBox" hidden><p>${escHtml(turn.hint)}</p><p class="muted">Expressões úteis: ${c.vocab.map((v) => `<b>${escHtml(v)}</b>`).join(" · ")}</p></div></div>` +
    `<div id="tkFb"></div></div>` +
    `<div class="cl-foot" id="tkFoot"><button class="btn cl-check" id="tkSend" disabled>Responder</button></div>`;
  const chatEl = document.getElementById("tkChat");
  chatEl.querySelectorAll(".st-line").forEach((el) => (el.onclick = (e) => { if (e.target.closest("[data-say]")) return; const pt = el.querySelector(".pt"); if (pt) pt.hidden = !pt.hidden; }));
  chatEl.scrollTop = chatEl.scrollHeight;
  const ta = document.getElementById("tkText"), send = document.getElementById("tkSend");
  ta.oninput = () => (send.disabled = !ta.value.trim());
  ta.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (!send.disabled) send.click(); } };
  send.onclick = () => talkCheck(ta.value);
  document.getElementById("tkQuit").onclick = () => { if (!s.answers.length || confirm("Sair da conversa?")) { TK.s = null; openTalkList(); } };
  document.getElementById("tkHint").onclick = () => { const h = document.getElementById("tkHintBox"); h.hidden = !h.hidden; };
  const mic = document.getElementById("tkMic");
  if (mic) mic.onclick = () => talkListen(ta, mic, send);
  if (speakNow) setTimeout(() => speak(turn.q, 1, { alt: 1, pitch: 1.1 }), 200);
  setTimeout(() => ta.focus(), 60);
}
function talkListen(ta, mic, send) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const r = new SR();
  r.lang = "en-US"; r.interimResults = false; r.maxAlternatives = 1;
  mic.textContent = "🎙️ Ouvindo..."; mic.disabled = true;
  r.onresult = (e) => {
    let said = e.results[0][0].transcript.trim();
    said = said.charAt(0).toUpperCase() + said.slice(1);
    ta.value = (ta.value.trim() ? ta.value.trim() + " " : "") + said;
    send.disabled = !ta.value.trim();
  };
  r.onerror = () => { mic.textContent = "🎤 Falar"; mic.disabled = false; };
  r.onend = () => { mic.textContent = "🎤 Falar"; mic.disabled = false; };
  try { r.start(); } catch { r.onend(); }
}
function talkCheck(text) {
  const s = TK.s, turn = s.c.turns[s.i];
  const a = analyzeAnswer(text, turn);
  const fbBox = document.getElementById("tkFb");
  let html = `<div class="tk-fb ${a.ok ? "ok" : "no"}">`;
  if (a.short) html += `<p>✍️ Tente uma resposta completa, com pelo menos 3 palavras. Nativos raramente respondem só "yes".</p>`;
  if (a.ok) html += `<p><b>${rnd(PRAISE)}</b> Nenhum erro comum encontrado.</p>`;
  a.issues.forEach(([cat, fix]) => (html += `<p>⚠️ <b>${escHtml(cat)}:</b> ${escHtml(fix)}</p>`));
  a.needs.forEach((n) => (html += `<p>${n.ok ? "✅" : "🎯"} ${escHtml(n.msg)}</p>`));
  a.tips.forEach((t) => (html += `<p class="muted">✏️ ${escHtml(t)}</p>`));
  html += `<div class="tk-models"><b>Como um nativo poderia responder:</b>` + turn.models.map((m) => `<p>${speakBtn(m)}${escHtml(m)}</p>`).join("") + `</div>`;
  html += `<p class="muted small">A correção automática pega os erros mais comuns, não todos. No fim, você pode copiar a conversa e pedir uma correção completa ao Claude.</p></div>`;
  fbBox.innerHTML = html;
  document.getElementById("tkText").disabled = true;
  ["tkMic", "tkHint"].forEach((id) => { const b = document.getElementById(id); if (b) b.disabled = true; });
  const foot = document.getElementById("tkFoot");
  foot.innerHTML = `<div class="tk-btns"><button class="btn ghost" id="tkRetry">↩️ Reescrever</button><button class="btn cl-check ${a.ok ? "ok" : ""}" id="tkNext">Continuar</button></div>`;
  beep(a.ok ? "ok" : "bad");
  fbBox.scrollIntoView({ block: "start", behavior: "smooth" });
  document.getElementById("tkRetry").onclick = () => { renderTalk(false); const t = document.getElementById("tkText"); t.value = text; document.getElementById("tkSend").disabled = false; };
  document.getElementById("tkNext").onclick = () => { s.answers.push({ text: text.trim(), ok: a.ok, issues: a.issues.map((x) => x[0]) }); s.i++; renderTalk(true); };
  document.getElementById("tkNext").focus();
}
function talkPrompt(s) {
  const c = s.c;
  return `Sou brasileiro aprendendo inglês (nível ${c.level}). Corrija minhas respostas nesta conversa como um English coach: ` +
    `para cada erro mostre "original → correção (tipo do erro)", depois uma versão mais natural que um nativo americano diria, ` +
    `e no fim os 2 ou 3 padrões de erro que eu mais preciso treinar.\n\nCenário: ${c.title} — ${c.setting}\n\n` +
    c.turns.map((t, i) => `${c.partner}: ${t.q}\nEu: ${s.answers[i] ? s.answers[i].text : "-"}`).join("\n\n");
}
function finishTalk() {
  const s = TK.s, c = s.c;
  const good = s.answers.filter((a) => a.ok).length;
  const p = tkProg();
  const first = !p.talks[c.id];
  const xp = (first ? 10 : 5) + (good === c.turns.length ? 5 : 0);
  p.talks[c.id] = { best: Math.max(good, (p.talks[c.id] || {}).best || 0), at: dayStr() };
  const r = addXp(p, xp);
  cSave(p);
  beep("done");
  const prompt = talkPrompt(s);
  document.getElementById("talkBody").innerHTML =
    `<div class="end-hero">💬</div><h2>Conversa concluída!</h2>` +
    `<div class="end-stats"><div class="end-stat xp"><span>XP</span><b>+${xp}</b></div><div class="end-stat acc"><span>Sem erro</span><b>${good}/${c.turns.length}</b></div></div>` +
    (r.goalHit ? `<div class="end-goal">🎯 Meta diária de ${p.goal} XP batida!</div>` : "") +
    `<div class="tk-sum">` + c.turns.map((t, i) => { const a = s.answers[i]; return `<p><span class="muted">${escHtml(t.q)}</span><br>${a.ok ? "✅" : "⚠️"} ${escHtml(a.text)}${a.issues.length ? ` <small class="muted">(${a.issues.map(escHtml).join(", ")})</small>` : ""}</p>`; }).join("") + `</div>` +
    `<div class="tk-copy"><b>Quer uma correção completa?</b><p class="muted">Copie e cole numa conversa com o Claude.</p><textarea id="tkPrompt" rows="5" readonly>${escHtml(prompt)}</textarea>` +
    `<button class="btn" id="tkCopy">📋 Copiar para corrigir com o Claude</button></div>` +
    `<button class="btn ghost end-btn" id="tkAgain">🔁 Fazer de novo</button><button class="btn end-btn" id="tkBack">Outras conversas</button>`;
  TK.s = null;
  document.body.classList.remove("in-lesson");
  document.getElementById("tkCopy").onclick = async () => {
    const ta = document.getElementById("tkPrompt");
    try { await navigator.clipboard.writeText(prompt); } catch { ta.select(); document.execCommand("copy"); }
    document.getElementById("tkCopy").textContent = "✅ Copiado!";
  };
  document.getElementById("tkAgain").onclick = () => startTalk(c.id);
  document.getElementById("tkBack").onclick = openTalkList;
}

(function bindTalk() {
  const b = document.getElementById("cTalk");
  if (b) b.onclick = openTalkList;
  const back = document.getElementById("talkBack");
  if (back) back.onclick = () => { TK.s = null; openPath(); };
})();
