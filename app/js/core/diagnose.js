// Explica POR QUE uma resposta montada/digitada está errada, comparando palavra a palavra
// com a resposta certa. Devolve no máximo 3 achados curtos, em português.
import { words, levenshtein } from "./text.js";
import { findIssues } from "./grammar.js";

const ARTICLES = new Set(["a", "an", "the"]);
const PREPS = new Set(["in", "on", "at", "to", "for", "of", "from", "with", "about", "by", "into", "through", "until", "since", "after", "before"]);
const PRONOUNS = new Set(["i", "you", "he", "she", "it", "we", "they", "me", "him", "her", "us", "them", "my", "your", "his", "its", "our", "their"]);
const AUX = new Set(["do", "does", "did", "am", "is", "are", "was", "were", "have", "has", "had", "will", "would", "can", "could", "should"]);
const WH = new Set(["what", "where", "when", "why", "who", "how", "which"]);

/** Alinhamento por LCS: lista de operações {op: "=", "-", "+"} (- falta na resposta, + sobra). */
export const align = (exp, got) => {
  const m = exp.length, n = got.length;
  const L = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--)
    L[i][j] = exp[i] === got[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ops = [];
  let i = 0, j = 0;
  while (i < m && j < n) {
    if (exp[i] === got[j]) { ops.push({ op: "=", w: exp[i] }); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) ops.push({ op: "-", w: exp[i++] });
    else ops.push({ op: "+", w: got[j++] });
  }
  while (i < m) ops.push({ op: "-", w: exp[i++] });
  while (j < n) ops.push({ op: "+", w: got[j++] });
  return ops;
};

/** Junta "falta X" + "sobra Y" vizinhos em trocas (X no lugar de Y). */
const pairUp = (ops) => {
  const swaps = [], missing = [], extra = [];
  for (let k = 0; k < ops.length; k++) {
    const a = ops[k], b = ops[k + 1];
    if (b && ((a.op === "-" && b.op === "+") || (a.op === "+" && b.op === "-"))) {
      const want = a.op === "-" ? a.w : b.w, used = a.op === "-" ? b.w : a.w;
      swaps.push([want, used]); k++;
    } else if (a.op === "-") missing.push(a.w);
    else if (a.op === "+") extra.push(a.w);
  }
  return { swaps, missing, extra };
};

const sameLemma = (lex, a, b) => {
  if (!lex) return null;
  const la = lex.forms[a] || a, lb = lex.forms[b] || b;
  return la === lb && lex.entries[la] ? la : null;
};

const explainSwap = ([want, used], lex) => {
  if (ARTICLES.has(want) && ARTICLES.has(used)) return { kind: "Artigo", msg: `Aqui o artigo é "${want}", não "${used}".${want === "an" || used === "an" ? " Lembre: an antes de som de vogal." : ""}` };
  if (PREPS.has(want) && PREPS.has(used)) return { kind: "Preposição", msg: `A preposição certa é "${want}", não "${used}". Preposição se aprende junto com a palavra.` };
  const lemma = sameLemma(lex, want, used);
  if (lemma) {
    const rel = lex.rel[want];
    return { kind: "Forma da palavra", msg: `Use "${want}", não "${used}"${rel ? ` (${want} é ${rel})` : ""}.` };
  }
  if (PRONOUNS.has(want) && PRONOUNS.has(used)) return { kind: "Pronome", msg: `O pronome certo é "${want}", não "${used}".` };
  if (want.length > 3 && levenshtein(want, used) <= 2) return { kind: "Grafia", msg: `Confira a escrita: "${want}" (você escreveu "${used}").` };
  return { kind: "Palavra trocada", msg: `No lugar de "${used}", a frase pede "${want}".` };
};

const explainMissing = (w, exp) => {
  if (ARTICLES.has(w)) return { kind: "Artigo", msg: `Faltou o artigo "${w}". Em inglês, profissão e coisa contável no singular pedem artigo.` };
  if (AUX.has(w) && (WH.has(exp[0]) || AUX.has(exp[0]))) return { kind: "Auxiliar", msg: `Faltou o auxiliar "${w}". Pergunta em inglês precisa dele antes do sujeito.` };
  if (AUX.has(w)) return { kind: "Auxiliar", msg: `Faltou "${w}". O inglês não dispensa o verbo auxiliar aqui.` };
  if (["i", "you", "he", "she", "it", "we", "they"].includes(w)) return { kind: "Sujeito", msg: `Faltou o sujeito "${w}". Em inglês o sujeito quase nunca some (It's raining, I'm tired).` };
  if (w === "to") return { kind: "Preposição", msg: `Faltou o "to".` };
  return { kind: "Faltou palavra", msg: `Faltou "${w}".` };
};

const explainExtra = (w, exp) => {
  if (w === "the") return { kind: "Artigo", msg: `Sobrou "the". Para falar de algo em geral, o inglês não usa artigo (I like coffee).` };
  if (w === "to" && exp.some((x) => ["can", "could", "should", "must", "will", "would", "might"].includes(x)))
    return { kind: "Modal", msg: `Sobrou "to". Depois de can, should, must, will... o verbo vem direto (I can go).` };
  return { kind: "Sobrou palavra", msg: `Sobrou "${w}".` };
};

const orderHint = (exp) => {
  if (WH.has(exp[0])) return "Pergunta com what/where/how: palavra de pergunta + auxiliar + sujeito + verbo.";
  if (AUX.has(exp[0])) return "Pergunta de sim/não começa pelo auxiliar: Do you...? Is it...?";
  return "Em inglês o adjetivo vem antes do substantivo e advérbios como always/usually vão antes do verbo.";
};

/**
 * @param {string} expected resposta certa
 * @param {string} given resposta da pessoa
 * @param {{lex?: object, lang?: "en"|"pt"}} opts
 * @returns {{kind: string, msg: string}[]}
 */
export const diagnose = (expected, given, { lex = null, lang = "en" } = {}) => {
  const exp = words(expected), got = words(given);
  if (!got.length) return [];
  const sorted = (a) => [...a].sort().join(" ");
  if (sorted(exp) === sorted(got)) return [{ kind: "Ordem", msg: `As palavras estão certas, mas a ordem não. ${lang === "en" ? orderHint(exp) : ""}`.trim() }];
  const { swaps, missing: miss0, extra: extra0 } = pairUp(align(exp, got));
  // palavra que "falta" e "sobra" ao mesmo tempo está só fora do lugar
  const moved = miss0.filter((w) => extra0.includes(w));
  const missing = miss0.filter((w) => !moved.includes(w)), extra = extra0.filter((w) => !moved.includes(w));
  const out = moved.length ? [{ kind: "Ordem", msg: `${moved.map((w) => `"${w}"`).join(", ")} está no lugar errado. ${lang === "en" ? orderHint(exp) : ""}`.trim() }] : [];
  if (lang === "en") {
    findIssues(given).forEach(([kind, msg]) => out.push({ kind, msg }));
    swaps.forEach((s) => out.push(explainSwap(s, lex)));
    missing.forEach((w) => out.push(explainMissing(w, exp)));
    extra.forEach((w) => out.push(explainExtra(w, exp)));
  } else {
    swaps.forEach(([w, u]) => out.push({ kind: "Tradução", msg: `"${u}" não é a melhor escolha aqui: o sentido pede "${w}".` }));
    if (missing.length) out.push({ kind: "Faltou", msg: `Faltou: ${missing.join(", ")}.` });
    if (extra.length) out.push({ kind: "Sobrou", msg: `Sobrou: ${extra.join(", ")}.` });
  }
  const seen = new Set();
  return out.filter((f) => !seen.has(f.msg) && seen.add(f.msg)).slice(0, 3);
};
