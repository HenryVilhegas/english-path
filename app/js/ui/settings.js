// Ajustes: voz em inglês e velocidade, agenda de revisões e frases reportadas.
import { $, esc } from "./dom.js";
import { showView, speak, voicePrefs, saveVoicePrefs, enVoices } from "./platform.js";
import { load, update, units } from "./store.js";
import { isDue } from "../core/review.js";
import { dayStr } from "../core/dates.js";

export const openSettings = () => {
  showView("csettings");
  const p = load(), vp = voicePrefs(), vs = enVoices(), rate = vp.rate || 1;
  const rv = units().filter((u) => p.rev[u.id]).sort((a, b) => (p.rev[a.id].due < p.rev[b.id].due ? -1 : 1));
  $("csBody").innerHTML = `<h2>Ajustes</h2>
    <section class="cs-card"><h3>Voz em inglês</h3>
      ${vs.length ? `<label for="csVoice">Voz</label><select id="csVoice">${vs.map((v) => `<option value="${esc(v.name)}"${v.name === (vp.name || vs[0].name) ? " selected" : ""}>${esc(v.name)} (${v.lang})${/natural|neural|online/i.test(v.name) ? " · neural" : ""}</option>`).join("")}</select>`
        : `<p class="muted">Nenhuma voz em inglês encontrada neste navegador.</p>`}
      <label class="cs-rate" for="csRate">Velocidade <input type="range" id="csRate" min="0.7" max="1.3" step="0.05" value="${rate}"> <output id="csRateV">${rate.toFixed(2)}x</output></label>
      <button class="btn small" id="csTest">Testar voz</button>
      <p class="muted small">As vozes "neural" soam humanas. No Microsoft Edge, as "Online (Natural)" são as melhores; no Chrome, "Google US English"; no iPhone/Mac, baixe "Samantha (Enhanced)" em Ajustes › Acessibilidade › Conteúdo Falado › Vozes.</p></section>
    <section class="cs-card"><h3>Revisões programadas</h3>
      ${rv.length ? `<ul class="cs-rev">${rv.map((u) => `<li><span>${esc(u.title)}</span><b class="${isDue(p, u.id) ? "due" : ""}">${isDue(p, u.id) ? "hoje" : p.rev[u.id].due.split("-").reverse().join("/")}</b></li>`).join("")}</ul>`
        : `<p class="muted">Conclua uma unidade para ela entrar na revisão espaçada (3, 7, 14, 30 e 60 dias).</p>`}</section>
    <section class="cs-card"><h3>Frases reportadas (${p.reports.length})</h3>
      ${p.reports.length ? `<ul class="cs-rep">${p.reports.slice().reverse().map((r) => `<li><code>${esc(r.id)}</code> <span lang="en">${esc(r.en)}</span>${r.note ? `<br><i>${esc(r.note)}</i>` : ""}</li>`).join("")}</ul>
        <button class="btn small" id="csExport">Baixar lista (.txt)</button> <button class="btn small ghost" id="csClear">Limpar</button>`
        : `<p class="muted">Achou uma tradução estranha ou uma frase que não soa natural? Toque em 🚩 durante a lição. A lista fica aqui para exportar.</p>`}</section>`;
  const sel = $("csVoice");
  if (sel) sel.onchange = () => { saveVoicePrefs({ ...voicePrefs(), name: sel.value }); speak("Hi! This is how I sound.", 1); };
  const rg = $("csRate");
  rg.oninput = () => ($("csRateV").textContent = `${Number(rg.value).toFixed(2)}x`);
  rg.onchange = () => saveVoicePrefs({ ...voicePrefs(), rate: Number(rg.value) });
  $("csTest").onclick = () => speak("I'm gonna grab a coffee. Do you want anything?", 1);
  if ($("csExport")) $("csExport").onclick = () => {
    const txt = p.reports.map((r) => `[${r.at}] ${r.id} (${r.t})\nEN: ${r.en}${r.pt ? `\nPT: ${r.pt}` : ""}\nNota: ${r.note || "-"}\n`).join("\n");
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([txt], { type: "text/plain" })), download: `english-path-reportes-${dayStr()}.txt` });
    document.body.appendChild(a); a.click(); a.remove();
  };
  if ($("csClear")) $("csClear").onclick = () => { if (confirm("Apagar a lista de frases reportadas?")) { update((q) => { q.reports = []; }); openSettings(); } };
};
if ("speechSynthesis" in window) speechSynthesis.addEventListener("voiceschanged", () => {
  if ($("view-csettings")?.classList.contains("active") && !$("csVoice")) openSettings();
});
