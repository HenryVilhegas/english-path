// Caderno de vocabulário: cada lema visto ganha um registro { seen, ok, miss, last }.
// Status: nova (vista < 2) → aprendendo → dominada (4+ acertos e acerto >= 80%).
import { dayStr } from "./dates.js";

export const STATUS = { NEW: "nova", LEARNING: "aprendendo", KNOWN: "dominada" };

export const statusOf = (w) => {
  if (!w || w.seen < 2) return STATUS.NEW;
  const acc = w.ok / Math.max(1, w.ok + w.miss);
  return w.ok >= 4 && acc >= 0.8 ? STATUS.KNOWN : STATUS.LEARNING;
};

/** Registra um exercício respondido: todas as palavras da frase contam como vistas. */
export const recordSentence = (words, lemmas, ok, today = dayStr()) => {
  for (const l of new Set(lemmas)) {
    const w = (words[l] ??= { seen: 0, ok: 0, miss: 0 });
    w.seen++; ok ? w.ok++ : w.miss++; w.last = today;
  }
};

/** Resumo para o topo do caderno. */
export const summary = (words) => {
  const out = { [STATUS.NEW]: 0, [STATUS.LEARNING]: 0, [STATUS.KNOWN]: 0, total: 0 };
  Object.values(words).forEach((w) => { out[statusOf(w)]++; out.total++; });
  return out;
};

/** Palavras mais fracas primeiro: mais erros relativos, depois as menos vistas. */
export const weakest = (words, n = 20) => Object.entries(words)
  .filter(([, w]) => statusOf(w) !== STATUS.KNOWN)
  .sort(([, a], [, b]) => (b.miss / (b.ok + b.miss || 1)) - (a.miss / (a.ok + a.miss || 1)) || a.seen - b.seen)
  .slice(0, n).map(([l]) => l);
