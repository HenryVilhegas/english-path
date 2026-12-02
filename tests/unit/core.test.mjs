// Testes da lógica pura (sem navegador): node --test tests/unit
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { norm, checkTyped, tilesOf, levenshtein } from "../../app/js/core/text.js";
import { withDefaults, addXp, streakNow, nextLessonKey, lessonUnlocked, migrateLegacyPath, markJumped } from "../../app/js/core/progress.js";
import { scheduleUnit, isDue, dueUnits, ensureReviews, REV_DAYS } from "../../app/js/core/review.js";
import { recordSentence, statusOf, summary, weakest, STATUS } from "../../app/js/core/vocab.js";
import { tokenize, lookup, lemmasOf } from "../../app/js/core/lexicon.js";
import { analyzeAnswer, findIssues } from "../../app/js/core/grammar.js";
import { diagnose } from "../../app/js/core/diagnose.js";
import { buildLesson, PLAN, lessonPool, suits, grade, makeExercise } from "../../app/js/core/exercises.js";
import { seeded } from "../../app/js/core/random.js";

const course = JSON.parse(readFileSync(new URL("../../app/data/course.json", import.meta.url)));
const lex = JSON.parse(readFileSync(new URL("../../app/data/lexicon.json", import.meta.url)));
const units = course.units.map((u, i) => ({ ...u, n: i + 1 }));

test("norm expande contrações e ignora pontuação", () => {
  assert.equal(norm("I'm OK!"), "i am ok");
  assert.equal(norm("Don't  worry."), "do not worry");
});
test("checkTyped tolera erro de digitação em frases longas, não em curtas", () => {
  assert.deepEqual(checkTyped("I am hungry", ["I'm hungry."]), { ok: true });
  assert.equal(checkTyped("Where are you frm?", ["Where are you from?"]).ok, true);
  assert.equal(checkTyped("hi", ["ho"]).ok, false);
  assert.equal(levenshtein("kitten", "sitting"), 3);
  assert.deepEqual(tilesOf("Hi, I'm Ana."), ["Hi", "I'm", "Ana"]);
});

test("XP, meta diária e ofensiva", () => {
  const p = withDefaults({ goal: 20 });
  const d1 = new Date(2026, 0, 10), d2 = new Date(2026, 0, 11), d4 = new Date(2026, 0, 13);
  assert.deepEqual(addXp(p, 10, d1), { streakUp: true, goalHit: false });
  assert.deepEqual(addXp(p, 10, d1), { streakUp: false, goalHit: true });
  addXp(p, 5, d2);
  assert.equal(p.streak, 2);
  assert.equal(streakNow(p, d4), 0, "ofensiva quebra se pular um dia");
  addXp(p, 5, d4);
  assert.equal(p.streak, 1);
});
test("desbloqueio segue a ordem global das lições", () => {
  const p = withDefaults({});
  assert.equal(nextLessonKey(p, units), `${units[0].id}:1`);
  assert.equal(lessonUnlocked(p, units, units[0].id, 2), false);
  p.done[`${units[0].id}:1`] = { acc: 100 };
  assert.equal(lessonUnlocked(p, units, units[0].id, 2), true);
  markJumped(p, units, units[3]);
  assert.equal(nextLessonKey(p, units), `${units[3].id}:1`);
});
test("migração da trilha antiga roda uma vez", () => {
  const p = withDefaults({});
  const old = { done: { [`${units[0].module}::${units[0].section}`]: { pct: 90 } }, xp: 40 };
  assert.equal(migrateLegacyPath(p, old, units), true);
  assert.equal(p.xp, 40);
  assert.equal(migrateLegacyPath(p, old, units), false);
  assert.equal(p.xp, 40);
});

test("revisão espaçada sobe de caixa com >= 80% e volta amanhã abaixo disso", () => {
  const p = withDefaults({});
  const now = new Date(2026, 4, 1);
  scheduleUnit(p, "a1-1", 100, now);
  assert.equal(p.rev["a1-1"].box, 0);
  scheduleUnit(p, "a1-1", 90, now);
  assert.equal(p.rev["a1-1"].due, "2026-05-08");
  scheduleUnit(p, "a1-1", 50, now);
  assert.deepEqual(p.rev["a1-1"], { box: 0, due: "2026-05-02" });
  assert.equal(isDue(p, "a1-1", "2026-05-02"), true);
  assert.equal(REV_DAYS.length, 5);
  [1, 2, 3].forEach((n) => (p.done[`a1-1:${n}`] = { acc: 100 }));
  assert.equal(dueUnits(p, units, "2026-05-03").length, 1);
  assert.equal(ensureReviews(withDefaults({ done: { "a1-2:1": {}, "a1-2:2": {}, "a1-2:3": {} } }), units), true);
});

test("caderno de vocabulário: nova → aprendendo → dominada", () => {
  const words = {};
  recordSentence(words, ["go"], true);
  assert.equal(statusOf(words.go), STATUS.NEW);
  for (let i = 0; i < 4; i++) recordSentence(words, ["go"], true);
  assert.equal(statusOf(words.go), STATUS.KNOWN);
  recordSentence(words, ["get", "get"], false); recordSentence(words, ["get"], true);
  assert.equal(statusOf(words.get), STATUS.LEARNING);
  assert.deepEqual(weakest(words), ["get"]);
  assert.equal(summary(words).total, 2);
});

test("dicionário: formas flexionadas apontam para o lema", () => {
  const t = tokenize(lex, "I went to Mike's place, didn't I?");
  assert.deepEqual(t.filter((x) => x.key).map((x) => x.key), ["i", "went", "to", "mike", "place", "didn't", "i"]);
  const went = lookup(lex, "went");
  assert.equal(went.lemma, "go");
  assert.equal(went.rel, "passado de go");
  assert.ok(went.ipa.startsWith("/"));
  assert.ok(lookup(lex, "actually").note.includes("Falso cognato"));
  assert.ok(lemmasOf(lex, "She works from home.").includes("work"));
});
test("todas as palavras das frases do curso têm verbete (exceto nomes próprios)", () => {
  const missing = new Set();
  units.forEach((u) => u.s.forEach((s) => tokenize(lex, s.en).forEach((tk) => {
    if (tk.key && !lookup(lex, tk.key) && !/^[A-Z]/.test(tk.text)) missing.add(tk.key);
  })));
  assert.deepEqual([...missing], []);
});

test("gramática: pega erros típicos e aceita frases certas", () => {
  assert.ok(findIssues("I didn't went there.").some(([c]) => c === "Forma do verbo"));
  assert.ok(findIssues("She is married with a doctor.").length);
  assert.equal(findIssues("I like it because every day is new.").length, 0);
  const r = analyzeAnswer("It was great! I go to the beach.", { need: ["past"] });
  assert.equal(r.ok, false);
  assert.ok(r.issues.some(([c]) => c === "Tempo verbal"));
  assert.equal(analyzeAnswer("I went to the beach with my family.", { need: ["past"] }).ok, true);
});

test("diagnóstico do erro explica o motivo", () => {
  assert.equal(diagnose("Where do you work?", "Where you do work")[0].kind, "Ordem");
  assert.ok(diagnose("I didn't go to the party.", "I didn't went to the party", { lex }).some((f) => f.kind === "Forma do verbo" || f.kind === "Forma da palavra"));
  assert.equal(diagnose("I'm an engineer.", "I'm engineer", { lex })[0].kind, "Artigo");
  assert.equal(diagnose("It depends on the price.", "It depends of the price", { lex })[0].kind, "Preposição errada");
  assert.equal(diagnose("Do you work here?", "You work here", { lex })[0].kind, "Auxiliar");
  assert.equal(diagnose("I can go.", "I can to go", { lex })[0].kind, "Modal");
  assert.deepEqual(diagnose("Hi.", ""), []);
});

test("toda lição de toda unidade gera exercícios válidos", () => {
  const rng = seeded(42);
  units.forEach((u) => {
    for (const k of [1, 2, 3, "test", "review"]) {
      const pool = typeof k === "number" ? lessonPool(u, k) : u.s;
      const exs = buildLesson(u, PLAN[k], pool, { canSpeak: true, rng });
      assert.equal(exs.length, PLAN[k].length);
      exs.forEach((e) => {
        if (e.t === "fill") assert.ok(e.s.en.includes(e.s.k), `${e.s.id} k`);
        if (e.bank) assert.ok(e.ans.every((w) => e.bank.includes(w)));
        if (e.s && e.t !== "choosePt") assert.ok(suits(e.t, e.s) || e.t === "speak", `${u.id} ${e.t} ${e.s.id}`);
      });
    }
  });
});
test("correção das respostas", () => {
  const u = units[0], s = u.s.find((x) => x.k);
  const ex = makeExercise("buildEn", s, u.s, u, seeded(1));
  const order = ex.ans.map((w) => ex.bank.indexOf(w));
  assert.equal(grade(ex, order).ok, true);
  assert.equal(grade(ex, order.slice().reverse()).ok, ex.ans.length < 2);
  assert.equal(grade({ t: "listenType", s }, s.en.toLowerCase()).ok, true);
});
test("conteúdo: toda unidade tem mini-aula, história e pares", () => {
  units.forEach((u) => {
    assert.ok(u.teach?.length >= 2, `${u.id} mini-aula`);
    assert.ok(u.story?.lines.length >= 4, `${u.id} história`);
    assert.ok(u.pairs.length >= 3, `${u.id} pares`);
  });
});
test("diagnóstico: palavra trocada de lugar vira 'Ordem', não falta/sobra", () => {
  const f = diagnose("She didn't show up to the meeting.", "didn't She show up to the", { lex });
  assert.equal(f[0].kind, "Ordem");
  assert.ok(f.some((x) => x.msg.includes('"meeting"')));
  assert.ok(!f.some((x) => x.kind === "Sujeito"));
});
