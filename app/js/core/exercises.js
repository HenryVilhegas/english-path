// Geração de exercícios a partir das frases de uma unidade.
// Tipos: choosePt, buildPt, buildEn, listenBuild, listenType, fill, pairs, speak, mcq.
import { tilesOf, norm, checkTyped } from "./text.js";
import { shuffle, pickSome, pickOne } from "./random.js";

export const PLAN = {
  1: ["pairs", "choosePt", "fill", "buildPt", "choosePt", "buildEn", "fill", "buildPt", "mcq", "buildEn"],
  2: ["pairs", "fill", "buildEn", "listenBuild", "buildPt", "mcq", "buildEn", "speak", "listenBuild", "fill"],
  3: ["buildEn", "listenType", "speak", "fill", "listenBuild", "buildEn", "mcq", "listenType", "speak", "buildEn"],
  test: ["buildEn", "listenType", "fill", "speak", "buildEn", "listenBuild", "mcq", "listenType", "buildEn", "fill", "speak", "buildEn"],
  review: ["buildEn", "listenType", "fill", "speak", "choosePt", "listenBuild", "buildEn", "fill"],
};
export const BUILD_TYPES = ["buildPt", "buildEn", "listenBuild"];

/** A frase serve para esse tipo de exercício? (tamanho, palavra-chave etc.) */
export const suits = (t, s) => {
  if (!s) return false;
  const nEn = tilesOf(s.en).length, nPt = tilesOf(s.pt).length;
  if (t === "fill") return !!s.k;
  if ([...BUILD_TYPES, "listenType"].includes(t) && nEn < 3) return false;
  if (t === "buildPt") return nPt <= 9;
  if (t === "buildEn" || t === "listenBuild") return nEn <= 12;
  if (t === "listenType") return nEn <= 10;
  if (t === "speak") return nEn >= 2 && nEn <= 10;
  return true;
};

const distractorTiles = (answer, pool, n, lang, rng) => {
  const have = new Set(answer.map((t) => t.toLowerCase()));
  const cands = new Map();
  pool.forEach((s) => tilesOf(lang === "pt" ? s.pt : s.en).forEach((t) => { if (!have.has(t.toLowerCase())) cands.set(t.toLowerCase(), t); }));
  return pickSome([...cands.values()], n, rng);
};

export const makeExercise = (t, s, pool, unit, rng = Math.random) => {
  const others = pool.filter((x) => x !== s);
  if (t === "choosePt") return { t, s, opts: shuffle([s.pt, ...pickSome([...new Set(others.map((x) => x.pt))].filter((x) => x !== s.pt), 2, rng)], rng) };
  if (BUILD_TYPES.includes(t)) {
    const lang = t === "buildPt" ? "pt" : "en";
    const ans = tilesOf(lang === "pt" ? s.pt : s.en);
    const extra = distractorTiles(ans, others, ans.length > 7 ? 4 : 3, lang, rng);
    return { t, s, ans, bank: shuffle([...ans, ...extra], rng) };
  }
  if (t === "fill") {
    const ks = [...new Set(pool.filter((x) => x.k && x.k.toLowerCase() !== s.k.toLowerCase()).map((x) => x.k))];
    return { t, s, opts: shuffle([s.k, ...pickSome(ks, 2, rng)], rng) };
  }
  if (t === "pairs") return { t, pairs: pickSome(unit.pairs, Math.min(5, unit.pairs.length), rng) };
  if (t === "mcq") return { t, q: s };
  return { t, s };
};

/** Monta a lição seguindo o plano, preferindo a frase menos usada que sirva para cada tipo. */
export const buildLesson = (unit, plan, pool, { canSpeak = false, rng = Math.random } = {}) => {
  const used = new Map();
  return plan.map((planned) => {
    let t = planned === "speak" && !canSpeak ? "listenType" : planned;
    if (t === "mcq") { if (unit.mcq?.length) return makeExercise("mcq", pickOne(unit.mcq, rng), pool, unit, rng); t = "fill"; }
    if (t === "pairs") { if (unit.pairs?.length >= 3) return makeExercise("pairs", null, pool, unit, rng); t = "choosePt"; }
    const cands = shuffle(pool.filter((s) => suits(t, s)), rng).sort((a, b) => (used.get(a) || 0) - (used.get(b) || 0));
    const s = cands[0] || pool[0];
    used.set(s, (used.get(s) || 0) + 1);
    return makeExercise(suits(t, s) ? t : "choosePt", s, unit.s, unit, rng);
  });
};

const isImported = (s) => /-x\d+$/.test(s.id);
/** Lição 1: frases centrais iniciais; 2: as seguintes + extras; 3: todas. */
export const lessonPool = (unit, n) => {
  const core = unit.s.filter((s) => !isImported(s)), extra = unit.s.filter(isImported);
  if (n === 1) return core.slice(0, 7).concat(extra.slice(0, 2));
  if (n === 2) return core.slice(5).concat(extra.slice(2, 7));
  return unit.s;
};
export const coreSentences = (unit) => unit.s.filter((s) => !isImported(s));

/** Avalia a resposta de um exercício (exceto fala e pares, que têm fluxo próprio). */
export const grade = (ex, answer) => {
  if (ex.t === "choosePt") return { ok: ex.opts[answer] === ex.s.pt, correct: ex.s.pt };
  if (ex.t === "fill") return { ok: ex.opts[answer] === ex.s.k, correct: ex.s.en };
  if (ex.t === "mcq") return { ok: answer === ex.q.a, correct: ex.q.o[ex.q.a] };
  if (BUILD_TYPES.includes(ex.t)) {
    const got = answer.map((i) => ex.bank[i]).join(" ");
    const want = ex.t === "buildPt" ? ex.s.pt : ex.s.en;
    const alts = ex.t === "buildPt" ? [want, ...(ex.s.ptalt || [])] : [want, ...(ex.s.alt || [])];
    return { ok: alts.some((a) => norm(a) === norm(got)), correct: want, given: got };
  }
  if (ex.t === "listenType") {
    const r = checkTyped(answer, [ex.s.en, ...(ex.s.alt || [])]);
    return { ok: r.ok, typo: r.typo, correct: ex.s.en, given: answer };
  }
  return { ok: false, correct: "" };
};
