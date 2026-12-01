// ===== Áudio (Web Speech API) e Dica do dia =====
// speakBtn(texto)  -> HTML com botões 🔊 (normal) e 🐢 (devagar)
// renderSay(itens) -> lista de frases "EN | PT" com áudio
// renderTip()      -> sorteia uma dica de data/tips.json na Home

function escHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Voz: o usuário escolhe em ⚙️ (trilha). Sem escolha, prefere vozes neurais/naturais en-US
// (Edge: "Microsoft Aria/Jenny Online (Natural)"; Chrome: "Google US English"; Mac/iOS: Samantha).
const VOICE_KEY = "english-voice:v1";
function voicePrefs() {
  try { return JSON.parse(localStorage.getItem(VOICE_KEY)) || {}; } catch { return {}; }
}
function saveVoicePrefs(p) { try { localStorage.setItem(VOICE_KEY, JSON.stringify(p)); } catch { /* cheio */ } }
function enVoices() {
  if (!("speechSynthesis" in window)) return [];
  const score = (v) => (/natural|neural|online/i.test(v.name) ? 0 : /google|samantha|aria|jenny|guy|ava|allison/i.test(v.name) ? 1 : 2) + (v.lang === "en-US" ? 0 : 0.5);
  return window.speechSynthesis.getVoices().filter((v) => v.lang && v.lang.toLowerCase().startsWith("en")).sort((a, b) => score(a) - score(b));
}
function pickVoice(alt = 0) {
  const vs = enVoices();
  if (!vs.length) return null;
  const want = voicePrefs().name;
  const main = vs.find((v) => v.name === want) || vs[0];
  if (!alt) return main;
  // vozes diferentes para personagens das histórias (quando o aparelho tiver mais de uma)
  const others = vs.filter((v) => v !== main && v.lang === main.lang);
  return others.length ? others[(alt - 1) % others.length] : main;
}

function speak(text, rate = 1, opts = {}) {
  if (!("speechSynthesis" in window) || !text) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = Math.max(0.4, Math.min(1.6, (Number(rate) || 1) * (voicePrefs().rate || 1)));
  if (opts.pitch) u.pitch = opts.pitch;
  const v = pickVoice(opts.alt || 0);
  if (v) { u.voice = v; u.lang = v.lang; }
  if (opts.onend) u.onend = opts.onend;
  synth.speak(u);
}

function speakBtn(text) {
  if (!text) return "";
  const t = encodeURIComponent(text);
  return (
    `<button type="button" class="speak" data-say="${t}" title="Ouvir" aria-label="Ouvir">🔊</button>` +
    `<button type="button" class="speak slow" data-say="${t}" data-rate="0.65" title="Ouvir devagar" aria-label="Ouvir devagar">🐢</button>`
  );
}

// Pronúncia "como se lê em português", sílaba tônica em MAIÚSCULA.
// renderPron("UÓ-ter") -> span pequeno, cinza, entre aspas tipográficas.
function renderPron(syl) {
  if (!syl) return "";
  return ` <span class="pron" title="Pronúncia aproximada (não é IPA)">“${escHtml(syl)}”</span>`;
}

// items: ["I'm hungry. | Estou com fome.", ...] ou
//        ["I'm hungry. | Estou com fome. | AIM RÂN-gri", ...] (3º campo = pronúncia aproximada)
function renderSay(items) {
  return (
    '<ul class="say">' +
    items
      .map((raw) => {
        const [en, pt, syl] = String(raw).split("|").map((x) => x.trim());
        return `<li>${speakBtn(en)}<span class="en">${escHtml(en)}</span>` +
          renderPron(syl) +
          (pt ? `<span class="pt"> — ${escHtml(pt)}</span>` : "") + "</li>";
      })
      .join("") +
    "</ul>"
  );
}

// ---- Contrações (usado no ditado, na pronúncia e no modo de escrita) ----
const _CONTR = {
  "i'm": "i am", "you're": "you are", "he's": "he is", "she's": "she is", "it's": "it is", "we're": "we are", "they're": "they are",
  "i've": "i have", "you've": "you have", "we've": "we have", "they've": "they have",
  "i'll": "i will", "you'll": "you will", "he'll": "he will", "she'll": "she will", "we'll": "we will", "they'll": "they will",
  "i'd": "i would", "you'd": "you would", "he'd": "he would", "she'd": "she would", "we'd": "we would", "they'd": "they would",
  "don't": "do not", "doesn't": "does not", "didn't": "did not", "can't": "can not", "cannot": "can not", "won't": "will not",
  "isn't": "is not", "aren't": "are not", "wasn't": "was not", "weren't": "were not", "haven't": "have not", "hasn't": "has not",
  "hadn't": "had not", "wouldn't": "would not", "couldn't": "could not", "shouldn't": "should not", "mustn't": "must not",
  "let's": "let us", "that's": "that is", "what's": "what is", "there's": "there is", "here's": "here is", "who's": "who is",
  "dunno": "do not know", "gonna": "going to", "wanna": "want to", "gotta": "got to", "kinda": "kind of", "lemme": "let me", "gimme": "give me"
};
const _CONTR_REV = (() => {
  const r = {};
  Object.entries(_CONTR).forEach(([k, v]) => { if (!/^(cannot|gonna|wanna|gotta|kinda|lemme|gimme|can't)$/.test(k)) r[v] = k; });
  return r;
})();
const _CONTR_RE = new RegExp("(?<![a-z'])(" + Object.keys(_CONTR).map((k) => k.replace(/'/g, "'")).join("|") + ")(?![a-z'])", "gi");
const _CONTR_REV_RE = new RegExp("(?<![a-z'])(" + Object.keys(_CONTR_REV).sort((a, b) => b.length - a.length).join("|") + ")(?![a-z'])", "gi");
function expandContractions(s) {
  return String(s).replace(/[\u2018\u2019]/g, "'").replace(_CONTR_RE, (m) => _CONTR[m.toLowerCase()]);
}
function contractWords(s) {
  return String(s).replace(/[\u2018\u2019]/g, "'").replace(_CONTR_REV_RE, (m) => _CONTR_REV[m.toLowerCase()]);
}
// Clique em qualquer botão com data-say (captura: não vira o flashcard).
document.addEventListener(
  "click",
  (e) => {
    const b = e.target.closest && e.target.closest("[data-say]");
    if (!b) return;
    e.stopPropagation();
    e.preventDefault();
    speak(decodeURIComponent(b.dataset.say), b.dataset.rate || 1, { alt: Number(b.dataset.alt) || 0, pitch: Number(b.dataset.pitch) || 0 });
  },
  true
);

// Garante que a lista de vozes carregue (alguns navegadores carregam depois).
if ("speechSynthesis" in window) window.speechSynthesis.getVoices();

// ---- Dica do dia ----
let _tips = null;
async function renderTip(force) {
  const card = document.getElementById("tipCard");
  if (!card) return;
  if (!_tips) {
    try {
      const r = await fetch("data/daily-tips.json");
      _tips = r.ok ? await r.json() : [];
    } catch { _tips = []; }
  }
  if (!_tips.length) { card.style.display = "none"; return; }
  const t = _tips[Math.floor(Math.random() * _tips.length)];
  document.getElementById("tipText").innerHTML =
    (t.en ? `<span class="en">${escHtml(t.en)}</span>${renderPron(t.syl)} ${speakBtn(t.en)}<br>` : "") + t.pt;
  card.style.display = "flex";
}
const _tipBtn = document.getElementById("tipNext");
if (_tipBtn) _tipBtn.onclick = () => renderTip(true);

