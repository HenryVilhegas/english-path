// Auditoria de acessibilidade (axe-core, regras WCAG 2.0/2.1/2.2 A e AA) nas telas principais,
// em tema claro e escuro. Uso: npm run test:a11y
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const AXE = require.resolve("axe-core/axe.min.js");
const PORT = 8124, BASE = `http://localhost:${PORT}/?e2e`;
const server = spawn("python3", ["-m", "http.server", String(PORT), "--directory", "app"], { stdio: "ignore" });
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
let total = 0;
const audit = async (page, label) => {
  await page.addScriptTag({ path: AXE });
  await page.waitForTimeout(350);   // espera a transição de tela terminar
  const r = await page.evaluate(async (tags) => (await window.axe.run(document, { runOnly: { type: "tag", values: tags } })).violations
    .map((v) => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length, ex: v.nodes.slice(0, 2).map((x) => x.target.join(" ")) })), TAGS);
  total += r.length;
  console.log(r.length ? `✗ ${label}` : `✓ ${label}`);
  r.forEach((v) => console.log(`   [${v.impact}] ${v.id}: ${v.help} (${v.n}) → ${v.ex.join(" | ")}`));
};
try {
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch();
  for (const scheme of ["light", "dark"]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: scheme, bypassCSP: true });
    page.setDefaultTimeout(8000);
    page.on("dialog", (d) => d.accept());
    await page.goto(BASE);
    await page.waitForFunction(() => document.querySelectorAll(".exit").length > 40 && window.__trail);
    await audit(page, `${scheme}: mapa`);
    await page.click('[data-stop="a1-1:1"]'); await page.click(".stop-detail .btn"); await page.waitForSelector(".tc-title");
    await audit(page, `${scheme}: mini-aula`);
    while (await page.locator("#tcNext").count()) await page.click("#tcNext");
    await audit(page, `${scheme}: exercício`);
    await page.click("#clQuit");
    await page.click('[data-guide="a1-1"]'); await audit(page, `${scheme}: guia`);
    await page.locator(".g-list .w").first().click(); await audit(page, `${scheme}: verbete`);
    await page.keyboard.press("Escape"); await page.click("#guideBack");
    await page.click("#cWords"); await audit(page, `${scheme}: caderno`); await page.click("#wordsBack");
    await page.click("#cTalk"); await audit(page, `${scheme}: lista de conversas`);
    await page.click('[data-talk="intro"]'); await audit(page, `${scheme}: conversa`);
    await page.click("#tkQuit");
    await page.evaluate(async () => { await selectLevel("a1"); showView("home"); });
    await audit(page, `${scheme}: módulo A1 (início)`);
    await page.evaluate(() => openStudy("deep")); await audit(page, `${scheme}: material de estudo`);
    await page.close();
  }
  await browser.close();
} finally { server.kill(); }
console.log(total ? `\n${total} problema(s) de acessibilidade` : "\nNenhum problema de acessibilidade encontrado pelo axe-core");
process.exit(total ? 1 : 0);
