// Dicionário do curso: transforma frases em palavras tocáveis e acha o verbete de cada uma.
// Formato do lexicon.json: { forms: {forma: lema}, rel: {forma: "passado de go"}, fpron: {forma: [ipa, diga]},
//   entries: {lema: [classe, pt, nota, ipa, diga]} }  (gerado por tools/lexicon/build_lexicon.py)
const WORD = /[A-Za-z][A-Za-z]*(?:['’][a-z]+)?(?:-[A-Za-z]+)*/g;
const POS = { n: "substantivo", v: "verbo", adj: "adjetivo", adv: "advérbio", prep: "preposição", pron: "pronome",
  conj: "conjunção", det: "determinante", int: "interjeição", exp: "expressão", num: "número", abbr: "abreviação" };

export const posLabel = (pos) => String(pos).split("/").map((x) => POS[x] || x).join(" / ");

/** Chave de busca: minúscula, apóstrofo reto, sem possessivo ('s) quando não é contração conhecida. */
export const keyOf = (lex, word) => {
  let k = word.toLowerCase().replace(/’/g, "'");
  if (lex.entries[k] || lex.forms[k]) return k;
  if (k.endsWith("'s")) return k.slice(0, -2);   // possessivo: Mike's -> mike
  return k;
};

/** Divide a frase em pedaços: palavras (com chave) e o que há entre elas (espaços, pontuação). */
export const tokenize = (lex, sentence) => {
  const out = [];
  let last = 0;
  for (const m of String(sentence).matchAll(WORD)) {
    if (m.index > last) out.push({ text: sentence.slice(last, m.index) });
    out.push({ text: m[0], key: keyOf(lex, m[0]) });
    last = m.index + m[0].length;
  }
  if (last < sentence.length) out.push({ text: sentence.slice(last) });
  return out;
};

/** Verbete completo de uma forma, ou null se a palavra não está no dicionário. */
export const lookup = (lex, key) => {
  const lemma = lex.forms[key] || key;
  const e = lex.entries[lemma];
  if (!e) return null;
  const [pos, pt, note, ipa, say] = e;
  const fp = lex.fpron[key];
  return { form: key, lemma, pos, pt, note, rel: lex.rel[key] || null,
    ipa: fp ? fp[0] : ipa, say: fp ? fp[1] : say, lemmaIpa: ipa };
};

/** Lemas de uma frase (para o caderno de vocabulário). */
export const lemmasOf = (lex, sentence) => tokenize(lex, sentence)
  .filter((t) => t.key && lookup(lex, t.key)).map((t) => lex.forms[t.key] || t.key);
