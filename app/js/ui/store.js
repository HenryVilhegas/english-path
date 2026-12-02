// Única porta de leitura/gravação do progresso e de carga dos dados (course, lexicon, talk).
import { STORAGE_KEY, withDefaults, migrateLegacyPath } from "../core/progress.js";
import { ensureReviews } from "../core/review.js";

const data = { course: null, lexicon: null, talk: null, byId: {} };

export const load = () => {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { /* dado corrompido: começa do zero */ }
  return withDefaults(raw);
};
export const save = (p) => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)); return true; } catch { return false; }
};
/** Lê, altera e grava numa tacada: update((p) => { p.xp += 1; }) */
export const update = (fn) => { const p = load(); const r = fn(p); save(p); return r; };

const fetchJson = async (path) => {
  const r = await fetch(path);
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.json();
};

export const loadCourse = async () => {
  if (data.course) return data.course;
  const c = await fetchJson("data/course.json");
  c.units.forEach((u, i) => { u.n = i + 1; data.byId[u.id] = u; u.s.forEach((s) => (s.uid = u.id)); });
  data.course = c;
  const p = load();
  let old = null;
  try { old = JSON.parse(localStorage.getItem("english-study:path")); } catch { /* sem trilha antiga */ }
  const migrated = migrateLegacyPath(p, old, c.units);
  if (ensureReviews(p, c.units) || migrated) save(p);
  return c;
};
export const loadLexicon = async () => (data.lexicon ??= await fetchJson("data/lexicon.json"));
export const loadTalks = async () => (data.talk ??= (await fetchJson("data/talk.json")).talks);
export const units = () => data.course?.units || [];
export const unitById = (id) => data.byId[id];
export const lexicon = () => data.lexicon;
export const allSentences = () => units().flatMap((u) => u.s);
