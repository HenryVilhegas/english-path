// ===== Curso estilo Duolingo =====
// Mapa em caminho com unidades (A1 → C1 + inglês de rua, phrasal verbs e pronúncia),
// lições com exercícios variados (montar frase, escutar e escrever, ligar pares, falar,
// completar, escolher), corações, XP, combo, meta diária, ofensiva, baú, revisão da unidade,
// teste para pular unidade e "Praticar" com os erros.
// Dados: data/course.json. Progresso: localStorage "english-course:v1" (só neste aparelho).
// Usa globals de outros scripts: showView, shuffle, speak, escHtml, expandContractions,
// LEVELS, selectLevel, openStudy (app.js / speak.js) e audDiff (audio.js).

const CK = "english-course:v1";
const C = { data: null, s: null, popover: null };
// PATH_LEVELS (usado pelo mobilenav.js) continua definido em path.js.
const MAX_HEARTS = 5;
const GOALS = [{ xp: 10, name: "Casual" }, { xp: 20, name: "Regular" }, { xp: 30, name: "Sério" }, { xp: 50, name: "Intenso" }];
const $c = (id) => document.getElementById(id);

// ---------- Estado salvo ----------
const dayStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function cLoad() {
  let p;
  try { p = JSON.parse(localStorage.getItem(CK)) || {}; } catch { p = {}; }
  p.done = p.done || {}; p.daily = p.daily || {}; p.mistakes = p.mistakes || {};
  if (p.hearts == null) p.hearts = MAX_HEARTS;
  if (!p.goal) p.goal = 20;
  if (p.sound == null) p.sound = true;
  p.xp = p.xp || 0; p.streak = p.streak || 0;
  return p;
}
function cSave(p) { try { localStorage.setItem(CK, JSON.stringify(p)); } catch { /* storage cheio */ } }
const todayXp = (p) => p.daily[dayStr()] || 0;
// Ofensiva quebrada se o último dia com lição não foi hoje nem ontem.
function streakNow(p) {
  if (!p.lastDay) return 0;
  const y = new Date(); y.setDate(y.getDate() - 1);
  return p.lastDay === dayStr() || p.lastDay === dayStr(y) ? p.streak : 0;
}

// Migra a trilha antiga (english-study:path): lições concluídas viram unidades concluídas.
function cMigrate(p) {
  if (p.migrated) return;
  p.migrated = true;
  let old = null;
  try { old = JSON.parse(localStorage.getItem("english-study:path")); } catch { /* nada */ }
  if (old && old.done && C.data) {
    Object.entries(old.done).forEach(([key, rec]) => {
      if (!rec || rec.pct < 80) return;
      const [mod, sec] = key.split("::");
      const u = C.data.units.find((x) => x.module === mod && x.section === sec);
      if (u) [1, 2, 3].forEach((n) => (p.done[`${u.id}:${n}`] = { acc: rec.pct }));
    });
    p.xp += old.xp || 0;
    if (old.lastDay) { p.lastDay = old.lastDay; p.streak = old.streak || 0; }
  }
  cSave(p);
}

async function cLoadData() {
  if (C.data) return C.data;
  const r = await fetch("data/course.json");
  C.data = await r.json();
  C.byId = {};
  C.data.units.forEach((u, i) => { u.n = i + 1; C.byId[u.id] = u; u.s.forEach((s) => (s.uid = u.id)); });
  return C.data;
}

// ---------- Ordem e desbloqueio ----------
// Nós obrigatórios: lições 1, 2 e 3 de cada unidade, em ordem. Baú e troféu são opcionais.
const isDone = (p, key) => !!p.done[key];
function unitComplete(p, u) { return [1, 2, 3].every((n) => isDone(p, `${u.id}:${n}`)); }
function nextLessonKey(p) {
  for (const u of C.data.units) for (const n of [1, 2, 3]) if (!isDone(p, `${u.id}:${n}`)) return `${u.id}:${n}`;
  return null;
}
function lessonUnlocked(p, uid, n) {
  for (const u of C.data.units) {
    for (const m of [1, 2, 3]) {
      if (u.id === uid && m === n) return true;
      if (!isDone(p, `${u.id}:${m}`)) return false;
    }
  }
  return true;
}

// ---------- Sons (gerados na hora, sem arquivos) ----------
let _ac = null;
function beep(kind) {
  const p = cLoad();
  if (!p.sound) return;
  try {
    _ac = _ac || new (window.AudioContext || window.webkitAudioContext)();
    const notes = kind === "ok" ? [[660, 0], [880, 0.09]] : kind === "done" ? [[523, 0], [659, 0.1], [784, 0.2], [1046, 0.3]] : [[220, 0], [180, 0.12]];
    notes.forEach(([f, t]) => {
      const o = _ac.createOscillator(), g = _ac.createGain();
      o.type = kind === "bad" ? "square" : "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, _ac.currentTime + t);
      g.gain.exponentialRampToValueAtTime(kind === "bad" ? 0.05 : 0.12, _ac.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, _ac.currentTime + t + 0.18);
      o.connect(g); g.connect(_ac.destination);
      o.start(_ac.currentTime + t); o.stop(_ac.currentTime + t + 0.2);
    });
  } catch { /* sem áudio */ }
}

// ---------- Texto: tokens e normalização ----------
const tilesOf = (s) => String(s).replace(/[.,!?;:"“”]/g, "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
function norm(s) {
  let t = String(s).toLowerCase().replace(/[‘’`´]/g, "'");
  if (typeof expandContractions === "function") t = expandContractions(t);
  return t.replace(/[^a-z0-9à-ú' ]+/g, " ").replace(/\s+/g, " ").trim();
}
function lev(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
// Compara resposta digitada: exata (normalizada) ou com pequeno erro de digitação.
function checkTyped(input, answers) {
  const got = norm(input);
  if (!got) return { ok: false };
  for (const a of answers) if (norm(a) === got) return { ok: true };
  for (const a of answers) {
    const want = norm(a);
    const tol = want.length > 30 ? 2 : want.length > 8 ? 1 : 0;
    if (tol && lev(want, got) <= tol) return { ok: true, typo: a };
  }
  return { ok: false };
}
const pick = (arr, n) => shuffle(arr).slice(0, n);
const rnd = (arr) => arr[Math.floor(Math.random() * arr.length)];

// ---------- Geração de exercícios ----------
// Cada exercício: { t: tipo, s: frase, ... }. Tipos: choosePt, buildPt, buildEn, listenBuild,
// listenType, fill, pairs, speak, mcq.
const canSpeak = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition) && Date.now() > (cLoad().noSpeakUntil || 0);
function distractorTiles(answerTiles, pool, n, lang) {
  const have = new Set(answerTiles.map((t) => t.toLowerCase()));
  const cands = [];
  pool.forEach((s) => tilesOf(lang === "pt" ? s.pt : s.en).forEach((t) => { if (!have.has(t.toLowerCase())) cands.push(t); }));
  const uniq = [...new Map(cands.map((t) => [t.toLowerCase(), t])).values()];
  return pick(uniq, n);
}
function mkEx(t, s, pool, unit) {
  const others = pool.filter((x) => x !== s);
  if (t === "choosePt") return { t, s, opts: shuffle([s.pt, ...pick([...new Set(others.map((x) => x.pt))].filter((x) => x !== s.pt), 2)]) };
  if (t === "buildPt" || t === "buildEn" || t === "listenBuild") {
    const lang = t === "buildPt" ? "pt" : "en";
    const ans = tilesOf(lang === "pt" ? s.pt : s.en);
    const extra = distractorTiles(ans, others, ans.length > 7 ? 4 : 3, lang);
    return { t, s, ans, bank: shuffle([...ans, ...extra]) };
  }
  if (t === "fill") {
    const ks = [...new Set(pool.filter((x) => x.k && x.k.toLowerCase() !== s.k.toLowerCase()).map((x) => x.k))];
    return { t, s, opts: shuffle([s.k, ...pick(ks, 2)]) };
  }
  if (t === "pairs") return { t, pairs: pick(unit.pairs, Math.min(5, unit.pairs.length)) };
  if (t === "mcq") return { t, q: s };
  return { t, s };
}
// Plano de tipos por lição: 1 = reconhecer, 2 = construir, 3 = produzir (escutar, escrever, falar).
const PLAN = {
  1: ["pairs", "choosePt", "fill", "buildPt", "choosePt", "buildEn", "fill", "buildPt", "mcq", "buildEn"],
  2: ["pairs", "fill", "buildEn", "listenBuild", "buildPt", "mcq", "buildEn", "speak", "listenBuild", "fill"],
  3: ["buildEn", "listenType", "speak", "fill", "listenBuild", "buildEn", "mcq", "listenType", "speak", "buildEn"],
  test: ["buildEn", "listenType", "fill", "speak", "buildEn", "listenBuild", "mcq", "listenType", "buildEn", "fill", "speak", "buildEn"],
};
function suits(t, s) {
  if (!s) return false;
  const nEn = tilesOf(s.en).length, nPt = tilesOf(s.pt).length;
  if (t === "fill") return !!s.k;
  if (t === "buildPt") return nPt <= 9;
  if (t === "buildEn" || t === "listenBuild") return nEn <= 12;
  if (t === "listenType") return nEn <= 10;
  if (t === "speak") return nEn >= 2 && nEn <= 10;
  return true;
}
function buildLesson(unit, plan, sentencePool) {
  const pool = sentencePool || unit.s;
  const exs = [];
  const used = new Map();
  plan.forEach((t) => {
    if (t === "speak" && !canSpeak()) t = "listenType";
    if (t === "mcq") {
      if (unit.mcq && unit.mcq.length) { exs.push(mkEx("mcq", rnd(unit.mcq), pool, unit)); return; }
      t = "fill";
    }
    if (t === "pairs") {
      if (unit.pairs && unit.pairs.length >= 3) { exs.push(mkEx("pairs", null, pool, unit)); return; }
      t = "choosePt";
    }
    // escolhe a frase menos usada que serve para esse tipo
    const cands = shuffle(pool.filter((s) => suits(t, s))).sort((a, b) => (used.get(a) || 0) - (used.get(b) || 0));
    const s = cands[0] || pool[0];
    used.set(s, (used.get(s) || 0) + 1);
    exs.push(mkEx(suits(t, s) ? t : "choosePt", s, unit.s, unit));
  });
  return exs;
}
function lessonPool(unit, n) {
  // Lição 1: frases novas (do autor) + metade das extras; 2: todas; 3: todas, priorizando as com dica.
  const core = unit.s.filter((s) => !/-x\d+$/.test(s.id));
  const extra = unit.s.filter((s) => /-x\d+$/.test(s.id));
  if (n === 1) return core.slice(0, 5).concat(extra.slice(0, 3));
  if (n === 2) return core.slice(3).concat(extra.slice(2, 8));
  return unit.s;
}

// ---------- Sessão (lição em andamento) ----------
function startSession(kind, unit, n, opts = {}) {
  const p = cLoad();
  if ((kind === "lesson" || kind === "test") && p.hearts <= 0) { showNoHearts(); return; }
  let exs;
  if (kind === "practice") exs = opts.exs;
  else if (kind === "jump") exs = buildLesson(unit, PLAN.test, unit.s);
  else if (kind === "test") exs = buildLesson(unit, PLAN.test, unit.s);
  else exs = buildLesson(unit, PLAN[n], lessonPool(unit, n));
  C.s = {
    kind, unit, n, queue: exs, idx: 0, done: 0, wrong: 0, combo: 0, maxCombo: 0, bonus: 0,
    start: Date.now(), requeued: new Set(), localHearts: kind === "jump" ? 3 : null, answered: false,
  };
  document.body.classList.add("in-lesson");
  showView("cl");
  renderEx();
}
function sessionHearts() {
  const s = C.s;
  if (s.kind === "practice") return null;
  if (s.kind === "jump") return s.localHearts;
  return cLoad().hearts;
}
function quitSession(confirmFirst = true) {
  if (confirmFirst && C.s && C.s.done > 0 && !confirm("Sair da lição? O progresso desta lição será perdido.")) return;
  C.s = null;
  document.body.classList.remove("in-lesson");
  openPath();
}

function headerHtml() {
  const s = C.s;
  const total = s.done + (s.queue.length - s.idx);
  const pct = total ? Math.round((s.done / total) * 100) : 0;
  const h = sessionHearts();
  return `<div id="clTop"><div class="cl-head"><button class="cl-x" id="clQuit" aria-label="Sair">✕</button>` +
    `<div class="cl-bar"><div class="cl-bar-fill" style="width:${pct}%"></div></div>` +
    (h != null ? `<span class="cl-hearts">❤️ ${h}</span>` : `<span class="cl-hearts practice">🏋️</span>`) + `</div>` +
    (s.combo >= 3 ? `<div class="cl-combo">🔥 ${s.combo} seguidas!</div>` : "") + `</div>`;
}
const enLine = (s, big) => `<div class="cl-en${big ? " big" : ""}">${speakBtn(s.en)}<span>${escHtml(s.en)}</span></div>`;
const title = (t) => `<h2 class="cl-title">${t}</h2>`;

function renderEx() {
  const s = C.s;
  if (s.idx >= s.queue.length) { finishSession(); return; }
  const ex = s.queue[s.idx];
  s.answered = false; s.sel = []; s.choice = null; s.spoken = null; s.pairMisses = 0;
  const box = $c("clBody");
  let html = headerHtml() + `<div class="cl-card">`;
  if (ex.t === "choosePt") html += title("O que significa?") + enLine(ex.s, true) + optsHtml(ex.opts);
  else if (ex.t === "buildPt") html += title("Traduza esta frase") + enLine(ex.s, true) + buildHtml(ex);
  else if (ex.t === "buildEn") html += title("Escreva em inglês") + `<div class="cl-pt">${escHtml(ex.s.pt)}</div>` + buildHtml(ex);
  else if (ex.t === "listenBuild") html += title("Toque o que você ouvir") + listenBtns(ex.s) + buildHtml(ex);
  else if (ex.t === "listenType") html += title("Digite o que você ouvir") + listenBtns(ex.s) +
    `<textarea id="clType" class="cl-type" rows="2" placeholder="Digite em inglês" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>`;
  else if (ex.t === "fill") {
    const parts = ex.s.en.split(ex.s.k);
    html += title("Complete a frase") + `<div class="cl-en big"><span>${escHtml(parts[0])}<span class="cl-gap">____</span>${escHtml(parts.slice(1).join(ex.s.k))}</span></div>` +
      `<div class="cl-pt small">${escHtml(ex.s.pt)}</div>` + optsHtml(ex.opts);
  } else if (ex.t === "pairs") html += title("Ligue os pares") + pairsHtml(ex);
  else if (ex.t === "speak") html += title("Fale esta frase") + enLine(ex.s, true) +
    `<button class="cl-mic" id="clMic">🎤 Toque para falar</button><div id="clHeard" class="cl-heard"></div>` +
    `<button class="link-btn" id="clNoSpeak">Não posso falar agora</button>`;
  else if (ex.t === "mcq") html += title("Escolha a resposta certa") + `<div class="cl-q">${ex.q.q}</div>` + optsHtml(ex.q.o);
  html += `</div><div class="cl-foot" id="clFoot"><button class="btn cl-check" id="clCheck" disabled>Verificar</button></div>`;
  box.innerHTML = html;
  bindEx(ex);
  if (["choosePt", "buildPt", "listenBuild", "listenType"].includes(ex.t)) setTimeout(() => speak(ex.s.en, 1), 250);
}
const optsHtml = (opts) => `<div class="cl-opts">` + opts.map((o, i) => `<button class="cl-opt" data-i="${i}"><span class="cl-key">${i + 1}</span>${o}</button>`).join("") + `</div>`;
const listenBtns = (s) => `<div class="cl-listen"><button class="cl-play" data-say="${encodeURIComponent(s.en)}">🔊</button><button class="cl-play slow" data-say="${encodeURIComponent(s.en)}" data-rate="0.6">🐢</button></div>`;
function buildHtml(ex) {
  return `<div class="cl-answer" id="clAnswer"></div><div class="cl-bank" id="clBank">` +
    ex.bank.map((w, i) => `<button class="cl-tile" data-i="${i}">${escHtml(w)}</button>`).join("") + `</div>`;
}
function pairsHtml(ex) {
  const left = shuffle(ex.pairs.map((p, i) => ({ t: p[0], i }))), right = shuffle(ex.pairs.map((p, i) => ({ t: p[1], i })));
  return `<div class="cl-pairs"><div class="cl-col">` + left.map((x) => `<button class="cl-pair" data-side="l" data-i="${x.i}">${escHtml(x.t)}</button>`).join("") +
    `</div><div class="cl-col">` + right.map((x) => `<button class="cl-pair" data-side="r" data-i="${x.i}">${escHtml(x.t)}</button>`).join("") + `</div></div>`;
}

function bindEx(ex) {
  const s = C.s;
  $c("clQuit").onclick = () => quitSession(true);
  const check = $c("clCheck");
  check.onclick = () => (s.answered ? next() : evaluate());
  if (ex.t === "choosePt" || ex.t === "fill" || ex.t === "mcq") {
    document.querySelectorAll(".cl-opt").forEach((b) => (b.onclick = () => {
      if (s.answered) return;
      document.querySelectorAll(".cl-opt").forEach((x) => x.classList.remove("sel"));
      b.classList.add("sel"); s.choice = Number(b.dataset.i); check.disabled = false;
    }));
  }
  if (ex.t === "buildPt" || ex.t === "buildEn" || ex.t === "listenBuild") {
    const ansBox = $c("clAnswer"), bank = $c("clBank");
    const redraw = () => {
      ansBox.innerHTML = s.sel.map((i) => `<button class="cl-tile in" data-i="${i}">${escHtml(ex.bank[i])}</button>`).join("");
      bank.querySelectorAll(".cl-tile").forEach((b) => b.classList.toggle("used", s.sel.includes(Number(b.dataset.i))));
      ansBox.querySelectorAll(".cl-tile").forEach((b) => (b.onclick = () => { if (s.answered) return; s.sel = s.sel.filter((x) => x !== Number(b.dataset.i)); redraw(); }));
      check.disabled = !s.sel.length;
    };
    bank.querySelectorAll(".cl-tile").forEach((b) => (b.onclick = () => {
      const i = Number(b.dataset.i);
      if (s.answered || s.sel.includes(i)) return;
      s.sel.push(i); redraw();
      if (ex.t !== "buildPt") speak(ex.bank[i], 1);
    }));
    redraw();
  }
  if (ex.t === "listenType") {
    const ta = $c("clType");
    ta.oninput = () => (check.disabled = !ta.value.trim());
    ta.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); if (!check.disabled) check.click(); } };
    setTimeout(() => ta.focus(), 50);
  }
  if (ex.t === "pairs") bindPairs(ex);
  if (ex.t === "speak") bindSpeak(ex);
}

function bindPairs(ex) {
  const s = C.s;
  let selL = null, selR = null, matched = 0, misses = 0;
  const btns = document.querySelectorAll(".cl-pair");
  const tryMatch = () => {
    if (!selL || !selR) return;
    const ok = selL.dataset.i === selR.dataset.i;
    const a = selL, b = selR;
    selL = selR = null;
    if (ok) {
      [a, b].forEach((x) => { x.classList.remove("sel"); x.classList.add("matched"); x.disabled = true; });
      matched++; beep("ok");
      if (matched === ex.pairs.length) { s.pairMisses = misses; evaluate(true); }
    } else {
      misses++; beep("bad");
      [a, b].forEach((x) => { x.classList.remove("sel"); x.classList.add("miss"); setTimeout(() => x.classList.remove("miss"), 450); });
    }
  };
  btns.forEach((b) => (b.onclick = () => {
    if (b.disabled) return;
    if (b.dataset.side === "l") { if (selL) selL.classList.remove("sel"); selL = b; }
    else { if (selR) selR.classList.remove("sel"); selR = b; }
    b.classList.add("sel");
    if (b.dataset.side === "l") speak(b.textContent, 1);
    tryMatch();
  }));
  $c("clCheck").textContent = "Ligue todos os pares";
}

function bindSpeak(ex) {
  const s = C.s;
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const mic = $c("clMic"), heard = $c("clHeard"), check = $c("clCheck");
  $c("clNoSpeak").onclick = () => {
    const p = cLoad(); p.noSpeakUntil = Date.now() + 60 * 60 * 1000; cSave(p);
    // troca os exercícios de fala restantes por "escutar e escrever"
    s.queue.forEach((q, i) => { if (i >= s.idx && q.t === "speak") q.t = "listenType"; });
    renderEx();
  };
  if (!Rec) { heard.textContent = "Seu navegador não tem reconhecimento de voz. Use Chrome ou Edge, ou toque em 'Não posso falar agora'."; mic.disabled = true; return; }
  mic.onclick = () => {
    if (s.answered) return;
    const rec = new Rec();
    rec.lang = "en-US"; rec.interimResults = false; rec.maxAlternatives = 3;
    mic.classList.add("on"); mic.textContent = "🎙️ Ouvindo...";
    rec.onresult = (e) => {
      const alts = [...e.results[0]].map((r) => r.transcript);
      let best = { score: 0 }, said = alts[0];
      alts.forEach((a) => { const d = typeof audDiff === "function" ? audDiff(ex.s.en, a) : { score: norm(a) === norm(ex.s.en) ? 1 : 0 }; if (d.score > best.score) { best = d; said = a; } });
      s.spoken = { said, score: best.score, diff: best };
      heard.innerHTML = `Você disse: <b>${escHtml(said)}</b>` + (best.e && typeof audDiffHtml === "function" ? `<div class="cl-diff">${audDiffHtml(best)}</div>` : "");
      check.disabled = false;
    };
    rec.onerror = () => { heard.textContent = "Não consegui ouvir. Verifique o microfone e tente de novo."; };
    rec.onend = () => { mic.classList.remove("on"); mic.textContent = "🎤 Falar de novo"; };
    try { rec.start(); } catch { /* já ouvindo */ }
  };
}

// ---------- Correção ----------
function evaluate(fromPairs) {
  const s = C.s, ex = s.queue[s.idx];
  let ok = false, correctText = "", typo = null, extra = "";
  if (ex.t === "choosePt") { ok = ex.opts[s.choice] === ex.s.pt; correctText = ex.s.pt; }
  else if (ex.t === "fill") { ok = ex.opts[s.choice] === ex.s.k; correctText = ex.s.en; }
  else if (ex.t === "mcq") { ok = s.choice === ex.q.a; correctText = ex.q.o[ex.q.a]; extra = ex.q.e || ""; }
  else if (ex.t === "buildPt" || ex.t === "buildEn" || ex.t === "listenBuild") {
    const got = s.sel.map((i) => ex.bank[i]).join(" ");
    const target = ex.t === "buildPt" ? [ex.s.pt, ...(ex.s.ptalt || [])] : [ex.s.en, ...(ex.s.alt || [])];
    ok = target.some((t) => norm(t) === norm(got));
    correctText = ex.t === "buildPt" ? ex.s.pt : ex.s.en;
  } else if (ex.t === "listenType") {
    const r = checkTyped($c("clType").value, [ex.s.en, ...(ex.s.alt || [])]);
    ok = r.ok; typo = r.typo; correctText = ex.s.en;
  } else if (ex.t === "speak") {
    ok = s.spoken && s.spoken.score >= 0.75; correctText = ex.s.en;
  } else if (ex.t === "pairs") { ok = true; }
  s.answered = true;
  const sid = ex.s && ex.s.id;
  const p = cLoad();
  if (ok) {
    s.done++; s.combo++; s.maxCombo = Math.max(s.maxCombo, s.combo);
    if (s.combo > 0 && s.combo % 5 === 0) s.bonus += 2;
    if (sid && s.kind === "practice" && p.mistakes[sid]) { p.mistakes[sid]--; if (p.mistakes[sid] <= 0) delete p.mistakes[sid]; cSave(p); }
    beep("ok");
  } else {
    s.wrong++; s.combo = 0;
    if (sid) { p.mistakes[sid] = (p.mistakes[sid] || 0) + 1; }
    if (s.kind === "lesson" || s.kind === "test") p.hearts = Math.max(0, p.hearts - 1);
    if (s.kind === "jump") s.localHearts--;
    cSave(p);
    // repete o exercício no fim da lição (uma vez), como no Duolingo
    if (!s.requeued.has(s.idx)) { s.requeued.add(s.queue.length); s.queue.push(regen(ex)); }
    beep("bad");
  }
  disableInputs(ex, ok);
  showFeedback(ok, ex, correctText, typo, extra, fromPairs);
}
function regen(ex) {
  if (!ex.s) return ex;
  const unit = C.byId[ex.s.uid] || C.s.unit;
  return mkEx(ex.t, ex.s, unit.s, unit);
}
function disableInputs(ex, ok) {
  document.querySelectorAll(".cl-opt").forEach((b) => {
    b.disabled = true;
    const i = Number(b.dataset.i);
    const right = ex.t === "mcq" ? i === ex.q.a : ex.t === "fill" ? ex.opts[i] === ex.s.k : ex.opts && ex.opts[i] === ex.s.pt;
    if (right) b.classList.add("right");
    else if (b.classList.contains("sel")) b.classList.add("wrong");
  });
  document.querySelectorAll(".cl-tile").forEach((b) => (b.disabled = true));
  const ta = $c("clType"); if (ta) ta.disabled = true;
  const mic = $c("clMic"); if (mic) mic.disabled = true;
  if (ex.t === "fill" && ok) document.querySelectorAll(".cl-gap").forEach((g) => (g.textContent = ex.s.k));
}
const PRAISE = ["Mandou bem!", "Excelente!", "Perfeito!", "Isso aí!", "Muito bom!", "Arrasou!"];
function showFeedback(ok, ex, correctText, typo, extra, fromPairs) {
  const s = C.s;
  const foot = $c("clFoot");
  const tip = ex.s && ex.s.tip;
  const pron = ex.s ? speakBtn(ex.s.en) : "";
  let html = `<div class="cl-fb ${ok ? "ok" : "no"}"><div class="cl-fb-text">`;
  if (ok) {
    html += `<b>${fromPairs ? (s.pairMisses ? "Pronto!" : "Perfeito!") : rnd(PRAISE)}</b>`;
    if (typo) html += `<p>Atenção ao erro de digitação: <span class="cl-ans">${escHtml(typo)}</span></p>`;
    if (ex.t === "buildPt" && ex.s) html += `<p class="cl-sub">${pron}${escHtml(ex.s.en)}</p>`;
    if (ex.t === "speak" && s.spoken) html += `<p>Pronúncia: ${Math.round(s.spoken.score * 100)}% das palavras reconhecidas.</p>`;
  } else {
    html += `<b>Resposta correta:</b><p class="cl-ans">${ex.t === "buildPt" || ex.t === "choosePt" ? "" : pron}${escHtml(correctText)}</p>`;
    if (ex.s && (ex.t === "buildEn" || ex.t === "listenBuild" || ex.t === "listenType" || ex.t === "fill")) html += `<p class="cl-sub">${escHtml(ex.s.pt)}</p>`;
    if (ex.t === "speak") html += `<p>Tente de novo no fim da lição. Dica: ouça com 🐢 e imite o ritmo.</p>`;
  }
  if (extra) html += `<p class="cl-tip">${extra}</p>`;
  if (tip) html += `<p class="cl-tip">💡 ${escHtml(tip)}</p>`;
  const out = !ok && sessionHearts() === 0;
  html += `</div><button class="btn cl-check ${ok ? "ok" : "no"}" id="clCheck">${out ? "Ver resultado" : "Continuar"}</button></div>`;
  foot.innerHTML = html;
  const btn = $c("clCheck");
  btn.onclick = next;
  btn.focus();
  // atualiza a barra/corações do topo
  const top = $c("clTop");
  if (top) { top.outerHTML = headerHtml(); $c("clQuit").onclick = () => quitSession(true); }
}
function next() {
  const s = C.s;
  if (!s) return;
  if (sessionHearts() === 0) { failSession(); return; }
  s.idx++;
  renderEx();
}

// ---------- Fim da sessão ----------
function addXp(p, xp) {
  p.xp += xp;
  const d = dayStr();
  const before = p.daily[d] || 0;
  p.daily[d] = before + xp;
  Object.keys(p.daily).sort().slice(0, -60).forEach((k) => delete p.daily[k]);
  let streakUp = false;
  if (p.lastDay !== d) {
    const y = new Date(); y.setDate(y.getDate() - 1);
    p.streak = p.lastDay === dayStr(y) ? p.streak + 1 : 1;
    p.lastDay = d; streakUp = true;
  }
  return { streakUp, goalHit: before < p.goal && p.daily[d] >= p.goal };
}
function finishSession() {
  const s = C.s, p = cLoad();
  const secs = Math.round((Date.now() - s.start) / 1000);
  const answers = s.done + s.wrong;
  const acc = answers ? Math.round((s.done / answers) * 100) : 100;
  let xp = 0, msg = "Lição concluída!";
  if (s.kind === "lesson") {
    const key = `${s.unit.id}:${s.n}`;
    const first = !p.done[key];
    xp = first ? 10 : 5;
    if (!s.wrong) xp += 5;
    p.done[key] = { acc: Math.max(acc, (p.done[key] || {}).acc || 0) };
    if (s.n === 3 && first) msg = `Unidade ${s.unit.n} concluída! 🎉`;
  } else if (s.kind === "test") {
    xp = 15 + (s.wrong ? 0 : 5);
    p.done[`${s.unit.id}:test`] = { acc };
    msg = "Revisão da unidade concluída! 🏆";
  } else if (s.kind === "practice") {
    xp = 8; p.hearts = MAX_HEARTS; msg = "Prática concluída! Corações recarregados ❤️";
  } else if (s.kind === "jump") {
    xp = 20;
    const target = s.unit.n;
    C.data.units.forEach((u) => { if (u.n < target) [1, 2, 3].forEach((m) => { if (!p.done[`${u.id}:${m}`]) p.done[`${u.id}:${m}`] = { acc: 0, jumped: true }; }); });
    msg = `Você pulou para a Unidade ${target}! ⏩`;
  }
  xp += s.bonus;
  const r = addXp(p, xp);
  cSave(p);
  beep("done");
  const mm = Math.floor(secs / 60), ss = String(secs % 60).padStart(2, "0");
  $c("clEndBody").innerHTML =
    `<div class="end-hero">${s.kind === "practice" ? "🏋️" : s.kind === "jump" ? "⏩" : s.kind === "test" ? "🏆" : "🎉"}</div><h2>${msg}</h2>` +
    `<div class="end-stats"><div class="end-stat xp"><span>XP</span><b>+${xp}</b></div>` +
    `<div class="end-stat acc"><span>Precisão</span><b>${acc}%</b></div>` +
    `<div class="end-stat time"><span>Tempo</span><b>${mm}:${ss}</b></div></div>` +
    (s.maxCombo >= 5 ? `<p class="end-note">🔥 Maior sequência: ${s.maxCombo} acertos seguidos</p>` : "") +
    (r.streakUp ? `<div class="end-streak"><span class="flame">🔥</span><b>${p.streak} dia${p.streak > 1 ? "s" : ""} de ofensiva!</b><p>Volte amanhã para não perder.</p></div>` : "") +
    (r.goalHit ? `<div class="end-goal">🎯 Meta diária de ${p.goal} XP batida!</div>` : "") +
    `<button class="btn end-btn" id="clEndBtn">Continuar</button>`;
  C.s = null;
  showView("clend");
  $c("clEndBtn").onclick = () => { document.body.classList.remove("in-lesson"); openPath(); };
}
function failSession() {
  const s = C.s;
  const isJump = s.kind === "jump";
  C.s = null;
  $c("clEndBody").innerHTML = `<div class="end-hero">💔</div><h2>${isJump ? "Não foi dessa vez" : "Seus corações acabaram"}</h2>` +
    `<p class="muted">${isJump ? "Para pular, é preciso terminar o teste com pelo menos 1 coração. Faça as lições normalmente: você aprende mais assim." : "Faça uma Prática rápida com seus erros para recarregar os corações. Ela não gasta corações."}</p>` +
    (isJump ? "" : `<button class="btn end-btn" id="clPracticeBtn">🏋️ Praticar e recarregar</button>`) +
    `<button class="btn ghost end-btn" id="clEndBtn">Voltar ao mapa</button>`;
  showView("clend");
  $c("clEndBtn").onclick = () => { document.body.classList.remove("in-lesson"); openPath(); };
  const pb = $c("clPracticeBtn"); if (pb) pb.onclick = startPractice;
}
function showNoHearts() {
  document.body.classList.add("in-lesson");
  C.s = { kind: "lesson" };
  failSession();
}

// ---------- Praticar (revisão dos erros) ----------
function startPractice() {
  const p = cLoad();
  const all = C.data.units.flatMap((u) => u.s);
  const byId = new Map(all.map((s) => [s.id, s]));
  let pool = Object.entries(p.mistakes).sort((a, b) => b[1] - a[1]).map(([id]) => byId.get(id)).filter(Boolean).slice(0, 12);
  let note = "com seus erros";
  if (pool.length < 4) {
    const doneUnits = C.data.units.filter((u) => isDone(p, `${u.id}:1`));
    const src = (doneUnits.length ? doneUnits : C.data.units.slice(0, 1)).flatMap((u) => u.s);
    pool = pool.concat(pick(src.filter((s) => !pool.includes(s)), 8 - pool.length));
    note = pool.length ? "com o que você já estudou" : note;
  }
  const types = ["buildEn", "listenType", "fill", "speak", "listenBuild", "buildEn", "fill", "listenType"];
  const exs = pool.slice(0, 8).map((s, i) => {
    const unit = C.byId[s.uid];
    let t = types[i % types.length];
    if (t === "speak" && !canSpeak()) t = "buildEn";
    if (!suits(t, s)) t = suits("buildEn", s) ? "buildEn" : "choosePt";
    return mkEx(t, s, unit.s, unit);
  });
  if (!exs.length) { alert("Ainda não há o que praticar. Faça a primeira lição!"); return; }
  document.body.classList.add("in-lesson");
  startSession("practice", C.data.units[0], 0, { exs });
  C.s.note = note;
}

// ---------- Mapa ----------
const OFFS = [0, 52, 78, 52, 0, -52, -78, -52];
async function openPath() {
  showView("path");
  document.body.classList.remove("in-lesson");
  const box = $c("courseMap");
  if (!C.data) box.innerHTML = "<p class='muted'>Carregando trilha...</p>";
  try { await cLoadData(); } catch { box.innerHTML = "<p class='muted'>Não consegui carregar o curso. Abra pelo iniciar.bat ou pelo site.</p>"; return; }
  const p = cLoad();
  cMigrate(p);
  renderStats(p);
  const nextKey = nextLessonKey(p);
  let html = "", k = 0, totalDone = 0;
  C.data.units.forEach((u) => {
    const complete = unitComplete(p, u);
    const firstLocked = !lessonUnlocked(p, u.id, 1);
    html += `<section class="unit" id="unit-${u.id}"><div class="unit-banner" style="--uc:${u.color}">` +
      `<div><span class="unit-kicker">Unidade ${u.n} · ${u.level}</span><h3>${u.title}</h3><p>${u.intro}</p></div>` +
      `<div class="unit-btns"><button class="unit-guide" data-guide="${u.id}">📖 Guia</button>` +
      (firstLocked ? `<button class="unit-jump" data-jump="${u.id}">⏩ Pular para cá</button>` : "") + `</div></div><div class="unit-path">`;
    const nodes = [{ key: `${u.id}:1`, n: 1 }, { key: `${u.id}:2`, n: 2 }, { key: `${u.id}:chest`, n: "chest" }, { key: `${u.id}:3`, n: 3 }, { key: `${u.id}:test`, n: "test" }];
    nodes.forEach((nd) => {
      const off = OFFS[k++ % OFFS.length];
      let cls = "locked", icon = "🔒", label = "";
      if (nd.n === "chest") {
        const open = isDone(p, nd.key), avail = isDone(p, `${u.id}:2`);
        cls = open ? "chest done" : avail ? "chest avail" : "chest locked"; icon = open ? "📭" : "🎁";
      } else if (nd.n === "test") {
        const d = isDone(p, nd.key);
        cls = d ? "trophy done" : complete ? "trophy avail" : "trophy locked"; icon = "🏆";
      } else {
        const d = isDone(p, nd.key);
        if (d) totalDone++;
        const unlocked = lessonUnlocked(p, u.id, nd.n);
        cls = d ? "done" : unlocked ? "current" : "locked";
        icon = d ? "✓" : unlocked ? "★" : "🔒";
        if (nd.key === nextKey) label = `<span class="node-bubble">COMEÇAR</span>`;
      }
      html += `<div class="node-wrap" style="transform:translateX(${off}px)">${label}` +
        `<button class="node ${cls}" style="--uc:${u.color}" data-node="${nd.key}" aria-label="${nd.n === "chest" ? "Baú" : nd.n === "test" ? "Revisão da unidade" : "Lição " + nd.n}">${icon}</button></div>`;
    });
    html += `</div></section>`;
  });
  box.innerHTML = html;
  const total = C.data.units.length * 3;
  $c("courseProgress").textContent = `${totalDone}/${total} lições · ${C.data.units.filter((u) => unitComplete(p, u)).length}/${C.data.units.length} unidades`;
  box.querySelectorAll("[data-node]").forEach((b) => (b.onclick = (e) => nodeClick(b.dataset.node, b, e)));
  box.querySelectorAll("[data-guide]").forEach((b) => (b.onclick = () => openGuide(b.dataset.guide)));
  box.querySelectorAll("[data-jump]").forEach((b) => (b.onclick = () => {
    const u = C.byId[b.dataset.jump];
    if (confirm(`Teste para pular para a Unidade ${u.n} (${u.title}): ${PLAN.test.length} exercícios, 3 corações. Se passar, as unidades anteriores ficam concluídas. Começar?`)) startSession("jump", u, 0);
  }));
  // rola até a lição atual
  if (nextKey) {
    const cur = box.querySelector(`[data-node="${nextKey}"]`);
    if (cur && !C.scrolled) {
      C.scrolled = true;
      setTimeout(() => { if (cur.getBoundingClientRect().top > window.innerHeight * 0.75) cur.scrollIntoView({ block: "center" }); }, 60);
    }
  }
}
function renderStats(p) {
  const st = streakNow(p), tx = todayXp(p);
  const set = (id, v) => { const el = $c(id); if (el) el.textContent = v; };
  set("cHearts", `❤️ ${p.hearts}`);
  set("cStreak", `🔥 ${st}`);
  set("cXp", `⭐ ${p.xp}`);
  set("cGoal", `🎯 ${Math.min(tx, p.goal)}/${p.goal}`);
  set("pathXpTop", `⭐ ${p.xp} XP`);
  set("pathStreakTop", `🔥 ${st}`);
  const ring = $c("cGoalBar"); if (ring) ring.style.width = `${Math.min(100, Math.round((tx / p.goal) * 100))}%`;
  const g = $c("cGoal"); if (g) g.classList.toggle("hit", tx >= p.goal);
  const sb = $c("cSound"); if (sb) sb.textContent = p.sound ? "🔊" : "🔇";
  const mc = Object.keys(p.mistakes).length;
  const pr = $c("cPractice"); if (pr) pr.textContent = mc ? `🏋️ Praticar erros (${mc})` : "🏋️ Praticar";
}
function nodeClick(key, el) {
  const p = cLoad();
  const [uid, n] = key.split(":");
  const u = C.byId[uid];
  closePop();
  if (n === "chest") {
    if (isDone(p, key)) return pop(el, "Baú já aberto", "Você já pegou esse bônus.");
    if (!isDone(p, `${uid}:2`)) return pop(el, "Baú trancado", "Conclua a lição 2 para abrir.");
    const xp = 10 + Math.floor(Math.random() * 11);
    p.done[key] = { xp };
    addXp(p, xp); cSave(p); beep("done");
    pop(el, "🎁 Baú aberto!", `+${xp} XP de bônus.`);
    setTimeout(openPath, 1200);
    return;
  }
  if (n === "test") {
    if (!unitComplete(p, u)) return pop(el, "Revisão da unidade", "Conclua as 3 lições para liberar.");
    return pop(el, "🏆 Revisão da unidade", "12 exercícios mais difíceis, misturando tudo da unidade.", "Começar +15 XP", () => startSession("test", u, "test"));
  }
  const num = Number(n);
  if (!lessonUnlocked(p, uid, num)) return pop(el, `Lição ${num} de 3`, "Conclua as lições anteriores para liberar.");
  const done = isDone(p, key);
  const desc = { 1: "Reconhecer: significado, pares e montar frases.", 2: "Construir: montar frases, escutar e completar.", 3: "Produzir: escutar e escrever, falar e traduzir." }[num];
  pop(el, `${u.title} · Lição ${num} de 3`, desc, done ? "Refazer +5 XP" : "Começar +10 XP", () => startSession("lesson", u, num));
}
function pop(anchor, h, p, btn, fn) {
  closePop();
  const d = document.createElement("div");
  d.className = "node-pop";
  d.innerHTML = `<b>${h}</b><p>${p}</p>` + (btn ? `<button class="btn">${btn}</button>` : "");
  anchor.parentElement.appendChild(d);
  anchor.parentElement.classList.add("has-pop");
  if (anchor.getBoundingClientRect().bottom > window.innerHeight - 230) d.classList.add("up");
  C.popover = d;
  if (btn) d.querySelector("button").onclick = (e) => { e.stopPropagation(); closePop(); fn(); };
  setTimeout(() => document.addEventListener("click", closePopOutside), 0);
}
function closePopOutside(e) {
  if (!C.popover) { document.removeEventListener("click", closePopOutside); return; }
  if (!C.popover.contains(e.target) && !e.target.closest("[data-node]")) closePop();
}
function closePop() {
  document.removeEventListener("click", closePopOutside);
  if (C.popover) { if (C.popover.parentElement) C.popover.parentElement.classList.remove("has-pop"); C.popover.remove(); C.popover = null; }
}

// ---------- Guia da unidade ----------
async function openGuide(uid) {
  const u = C.byId[uid];
  showView("guide");
  const box = $c("guideBody");
  let study = "";
  try {
    const r = await fetch(`data/${u.module}-study.json`);
    const sec = r.ok ? (await r.json()).sections.find((x) => x.title === u.section) : null;
    if (sec) sec.blocks.forEach((b) => {
      if (b.h) study += `<h3>${b.h}</h3>`;
      if (b.p) study += `<p>${b.p}</p>`;
      if (b.list) study += "<ul>" + b.list.map((i) => `<li>${i}</li>`).join("") + "</ul>";
    });
  } catch { /* sem resumo */ }
  const core = u.s.filter((s) => !/-x\d+$/.test(s.id));
  box.innerHTML = `<div class="unit-banner" style="--uc:${u.color}"><div><span class="unit-kicker">Unidade ${u.n} · ${u.level}</span><h3>${u.title}</h3><p>${u.intro}</p></div></div>` +
    (u.tips.length ? `<div class="guide-tips">${u.tips.map((t) => `<p>💡 ${t}</p>`).join("")}</div>` : "") +
    `<h3>Frases-chave</h3><ul class="guide-list">` + core.map((s) =>
      `<li>${speakBtn(s.en)}<div><span class="en">${escHtml(s.en)}</span><span class="pt">${escHtml(s.pt)}</span>${s.tip ? `<small>💡 ${escHtml(s.tip)}</small>` : ""}</div></li>`).join("") + `</ul>` +
    `<h3>Vocabulário</h3><div class="guide-pairs">${u.pairs.map((p) => `<span><b>${escHtml(p[0])}</b> ${escHtml(p[1])}</span>`).join("")}</div>` +
    (study ? `<h3>Resumo da gramática</h3><div class="guide-study">${study}</div>` : "") +
    `<button class="btn ghost" id="guideFull">📚 Ver o material completo do módulo</button>`;
  $c("guideFull").onclick = async () => { await selectLevel(u.module); openStudy("deep"); };
}

// ---------- Eventos ----------
function bindCourse() {
  $c("cPractice").onclick = () => { cLoadData().then(startPractice); };
  $c("cGoal").onclick = () => {
    const p = cLoad();
    const opts = GOALS.map((g) => `${g.xp} XP (${g.name})`).join(", ");
    const v = prompt(`Meta diária de XP. Opções: ${opts}. Digite o número:`, String(p.goal));
    const n = Number(v);
    if (GOALS.some((g) => g.xp === n)) { p.goal = n; cSave(p); renderStats(p); }
  };
  $c("cSound").onclick = () => { const p = cLoad(); p.sound = !p.sound; cSave(p); renderStats(p); };
  $c("guideBack").onclick = () => openPath();
  document.addEventListener("keydown", (e) => {
    if (!document.getElementById("view-cl").classList.contains("active") || !C.s) return;
    const tag = e.target && e.target.tagName;
    if (tag === "TEXTAREA" || tag === "INPUT" || (tag === "BUTTON" && e.key === "Enter")) return;
    const check = $c("clCheck");
    if (e.key === "Enter") { if (check && !check.disabled) { e.preventDefault(); check.click(); } return; }
    if (/^[1-9]$/.test(e.key)) { const o = document.querySelectorAll(".cl-opt")[Number(e.key) - 1]; if (o && !o.disabled) o.click(); }
  });
}
bindCourse();
