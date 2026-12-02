// Revisão espaçada de unidades concluídas: 3, 7, 14, 30 e 60 dias.
import { addDays, dayStr } from "./dates.js";
import { unitComplete } from "./progress.js";

export const REV_DAYS = [3, 7, 14, 30, 60];
export const PASS = 80;

/** Acertou >= 80%: sobe uma caixa e dobra o intervalo. Abaixo disso: volta amanhã, na primeira caixa. */
export const scheduleUnit = (p, uid, acc, now = new Date()) => {
  const r = p.rev[uid] || { box: -1 };
  if (acc >= PASS) { r.box = Math.min(r.box + 1, REV_DAYS.length - 1); r.due = addDays(REV_DAYS[r.box], now); }
  else { r.box = 0; r.due = addDays(1, now); }
  p.rev[uid] = r;
  return r;
};
export const enterReview = (p, uid, now = new Date()) => { p.rev[uid] = { box: 0, due: addDays(REV_DAYS[0], now) }; };
/** Unidades concluídas antes desta funcionalidade entram na fila. Retorna true se mudou algo. */
export const ensureReviews = (p, units, now = new Date()) => {
  let changed = false;
  units.forEach((u) => { if (unitComplete(p, u) && !p.rev[u.id]) { enterReview(p, u.id, now); changed = true; } });
  return changed;
};
export const isDue = (p, uid, today = dayStr()) => !!(p.rev[uid] && p.rev[uid].due <= today);
export const dueUnits = (p, units, today = dayStr()) => units.filter((u) => unitComplete(p, u) && isDue(p, u.id, today));
