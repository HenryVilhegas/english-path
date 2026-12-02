// Ponte para os scripts clássicos que continuam servindo os módulos antigos (app.js, speak.js, audio.js).
// Mantém o resto dos módulos sem depender de variáveis globais soltas.
const w = window;
export const showView = (name) => w.showView(name);
export const speak = (text, rate = 1, opts = {}) => w.speak?.(text, rate, opts);
export const speakBtn = (text) => (w.speakBtn ? w.speakBtn(text) : "");
export const openModuleStudy = async (module) => { await w.selectLevel(module); w.openStudy("deep"); };
export const audDiff = (expected, said) => w.audDiff?.(expected, said);
export const audDiffHtml = (d) => (w.audDiffHtml ? w.audDiffHtml(d) : "");
export const voicePrefs = () => w.voicePrefs?.() || {};
export const saveVoicePrefs = (p) => w.saveVoicePrefs?.(p);
export const enVoices = () => w.enVoices?.() || [];
export const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition || null;
