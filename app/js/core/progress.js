// Progresso da trilha: esquema, migrações, XP, ofensiva e desbloqueio.
// Funções puras sobre um objeto "p"; quem lê/grava o localStorage é o store (ui/store.js).
import { dayStr, yesterday } from "./dates.js";

export const STORAGE_KEY = "english-course:v1";
export const MAX_HEARTS = 5;
export const GOALS = [{ xp: 10, name: "Casual" }, { xp: 20, name: "Regular" }, { xp: 30, name: "Sério" }, { xp: 50, name: "Intenso" }];
export const SCHEMA = 2;

/** Completa campos ausentes (dados antigos continuam válidos). */
export const withDefaults = (raw) => {
  const p = raw && typeof raw === "object" ? raw : {};
  p.done ??= {}; p.daily ??= {}; p.mistakes ??= {}; p.rev ??= {}; p.reports ??= [];
  p.talks ??= {}; p.words ??= {}; p.taught ??= {};
  p.hearts ??= MAX_HEARTS; p.goal ||= 20; p.sound ??= true; p.xp ||= 0; p.streak ||= 0;
  p.schema = SCHEMA;
  return p;
};

/** Converte a trilha antiga (english-study:path) em unidades concluídas. Executa uma vez. */
export const migrateLegacyPath = (p, old, units) => {
  if (p.migrated) return false;
  p.migrated = true;
  if (!old || !old.done) return true;
  for (const [key, rec] of Object.entries(old.done)) {
    if (!rec || rec.pct < 80) continue;
    const [mod, sec] = key.split("::");
    const u = units.find((x) => x.module === mod && x.section === sec);
    if (u) [1, 2, 3].forEach((n) => (p.done[`${u.id}:${n}`] = { acc: rec.pct }));
  }
  p.xp += old.xp || 0;
  if (old.lastDay) { p.lastDay = old.lastDay; p.streak = old.streak || 0; }
  return true;
};

export const todayXp = (p, today = dayStr()) => p.daily[today] || 0;
export const streakNow = (p, now = new Date()) =>
  p.lastDay === dayStr(now) || p.lastDay === yesterday(now) ? p.streak : 0;

/** Soma XP no total e no dia, atualiza a ofensiva. Retorna o que mudou para a tela de fim. */
export const addXp = (p, xp, now = new Date()) => {
  const d = dayStr(now);
  const before = p.daily[d] || 0;
  p.xp += xp;
  p.daily[d] = before + xp;
  Object.keys(p.daily).sort().slice(0, -60).forEach((k) => delete p.daily[k]);
  let streakUp = false;
  if (p.lastDay !== d) {
    p.streak = p.lastDay === yesterday(now) ? p.streak + 1 : 1;
    p.lastDay = d; streakUp = true;
  }
  return { streakUp, goalHit: before < p.goal && p.daily[d] >= p.goal };
};

// ---- Desbloqueio: lições 1, 2 e 3 de cada unidade, em ordem global ----
export const isDone = (p, key) => !!p.done[key];
export const unitComplete = (p, u) => [1, 2, 3].every((n) => isDone(p, `${u.id}:${n}`));
export const nextLessonKey = (p, units) => {
  for (const u of units) for (const n of [1, 2, 3]) if (!isDone(p, `${u.id}:${n}`)) return `${u.id}:${n}`;
  return null;
};
export const lessonUnlocked = (p, units, uid, n) => {
  for (const u of units) for (const m of [1, 2, 3]) {
    if (u.id === uid && m === n) return true;
    if (!isDone(p, `${u.id}:${m}`)) return false;
  }
  return true;
};

/** Teste para pular: marca como feitas todas as lições anteriores à unidade alvo. */
export const markJumped = (p, units, target) => {
  units.filter((u) => u.n < target.n).forEach((u) => [1, 2, 3].forEach((m) => { p.done[`${u.id}:${m}`] ??= { acc: 0, jumped: true }; }));
};

// ---- Erros (caderno usado pela Prática) ----
export const recordMistake = (p, sid) => { if (sid) p.mistakes[sid] = (p.mistakes[sid] || 0) + 1; };
export const clearMistake = (p, sid) => {
  if (!sid || !p.mistakes[sid]) return;
  if (--p.mistakes[sid] <= 0) delete p.mistakes[sid];
};
