// Sons curtos gerados na hora (sem arquivos de áudio).
import { load } from "./store.js";
let ctx = null;
const NOTES = { ok: [[660, 0], [880, 0.09]], done: [[523, 0], [659, 0.1], [784, 0.2], [1046, 0.3]], bad: [[220, 0], [180, 0.12]] };
export const beep = (kind) => {
  if (!load().sound) return;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    NOTES[kind].forEach(([f, t]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + t;
      o.type = kind === "bad" ? "square" : "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(kind === "bad" ? 0.05 : 0.12, at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
      o.connect(g); g.connect(ctx.destination); o.start(at); o.stop(at + 0.2);
    });
  } catch { /* sem áudio no aparelho */ }
};
