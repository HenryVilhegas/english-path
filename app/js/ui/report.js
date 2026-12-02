// 🚩 Reportar frase com problema (lista exportável em Ajustes).
import { update } from "./store.js";
export const reportItem = (item, button) => {
  const note = prompt(`O que há de errado?\n\n"${item.en}"\n\nEx.: tradução estranha, frase não natural, áudio ruim, resposta certa recusada.`, "");
  if (note == null) return;
  update((p) => p.reports.push({ ...item, note: note.trim(), at: new Date().toISOString().slice(0, 16).replace("T", " ") }));
  if (button) { button.textContent = "✅"; setTimeout(() => (button.textContent = "🚩"), 1500); }
};
