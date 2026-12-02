// Ponto de entrada da trilha (ES module). Liga os módulos e expõe openPath para os scripts antigos.
import { $ } from "./ui/dom.js";
import { loadLexicon, loadCourse } from "./ui/store.js";
import { initWordPop } from "./ui/wordpop.js";
import { openPath, bindHud, renderHud } from "./ui/map.js";
import { setMapOpener, initSessionKeys } from "./ui/session.js";
import { setGuideBack } from "./ui/guide.js";
import { openSettings } from "./ui/settings.js";
import { openTalkList } from "./ui/talk.js";
import { openWordbook } from "./ui/wordbook.js";

setMapOpener(openPath);
setGuideBack(openPath);
initWordPop();
initSessionKeys();
bindHud({ openSettings: () => loadCourse().then(openSettings), openTalks: () => openTalkList(openPath), openWordbook });
["guideBack", "csBack", "talkBack", "wordsBack"].forEach((id) => { const b = $(id); if (b) b.onclick = openPath; });
loadLexicon().catch(() => { /* sem dicionário: frases aparecem sem palavras tocáveis */ });

// app.js e mobilenav.js (scripts clássicos) chamam openPath() pelo nome global.
window.openPath = openPath;
window.renderTrailHud = renderHud;

// Gancho só para os testes de ponta a ponta (?e2e na URL): expõe a sessão atual.
if (new URLSearchParams(location.search).has("e2e")) {
  import("./ui/session.js").then((m) => { window.__trail = { current: m.current }; });
}
