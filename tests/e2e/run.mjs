// Testes de ponta a ponta (Playwright): sobe um servidor local, percorre os fluxos principais
// em celular e desktop, checa erros de console e tira capturas em tests/e2e/shots/.
// Uso: npm run test:e2e   (requer: npm i -D playwright && npx playwright install chromium)
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";

const PORT = 8123, BASE = `http://localhost:${PORT}/?e2e`;
const SHOTS = new URL("./shots/", import.meta.url).pathname;
mkdirSync(SHOTS, { recursive: true });
const server = spawn("python3", ["-m", "http.server", String(PORT), "--directory", "app"], { stdio: "ignore" });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const step = async (name, fn) => {
  try { await fn(); results.push(["ok", name]); console.log("✓", name); }
  catch (e) {
    results.push(["FAIL", name, e.message]); console.log("✗", name, "\n   ", e.message.split("\n")[0]);
    if (step.page) await step.page.screenshot({ path: SHOTS + `fail-${name.replace(/\W+/g, "-")}.png` }).catch(() => {});
  }
};

/** Responde o exercício atual usando a resposta certa (ou errada, se wrong=true). */
const answer = async (page, wrong = false) => {
  const ex = await page.evaluate(() => { const s = window.__trail.current(); const e = s.queue[s.idx]; return JSON.parse(JSON.stringify(e)); });
  const t = ex.t;
  if (t === "pairs") {
    for (let i = 0; i < ex.pairs.length; i++) {
      await page.click(`.cl-pair[data-side="l"][data-i="${i}"]`);
      await page.click(`.cl-pair[data-side="r"][data-i="${i}"]`);
    }
    return t;
  }
  if (["choosePt", "fill", "mcq"].includes(t)) {
    const right = t === "mcq" ? ex.q.a : ex.opts.indexOf(t === "fill" ? ex.s.k : ex.s.pt);
    await page.click(`.cl-opt[data-i="${wrong ? (right + 1) % ex.opts?.length || (right + 1) % ex.q.o.length : right}"]`);
  } else if (ex.bank) {
    const want = [...ex.ans]; if (wrong) want.reverse();
    const used = new Set();
    for (const w of want) {
      const i = ex.bank.findIndex((b, k) => b === w && !used.has(k)); used.add(i);
      await page.click(`#clBank .cl-tile[data-i="${i}"]`);
    }
  } else if (t === "listenType" || t === "speak") {
    if (t === "speak") { await page.click("#clNoSpeak"); return answer(page, wrong); }
    await page.fill("#clType", wrong ? "nothing like it" : ex.s.en);
  }
  await page.click("#clCheck");
  return t;
};
const solveSession = async (page, { wrongFirst = false } = {}) => {
  let n = 0, wrongDone = !wrongFirst;
  while (await page.evaluate(() => !!window.__trail.current()) && n++ < 40) {
    const type = await answer(page, !wrongDone && (wrongDone = true));
    await page.waitForSelector(".cl-fb");
    if (n === 1 && wrongFirst) await page.screenshot({ path: SHOTS + `wrong-${type}.png` });
    await page.click("#clCheck");
  }
};

try {
  await wait(800);
  const browser = await chromium.launch();
  for (const vp of (process.env.VP === "m" ? [{ name: "mobile", width: 390, height: 844 }] : [{ name: "mobile", width: 390, height: 844 }, { name: "desktop", width: 1280, height: 860 }])) {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    page.setDefaultTimeout(8000);
    step.page = page;
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("dialog", (d) => d.accept(d.type() === "prompt" ? "teste" : undefined));
    await page.goto(BASE);
    await page.waitForFunction(() => document.querySelectorAll(".exit").length > 40 && window.__trail);

    await step(`${vp.name}: mapa`, async () => {
      assert.equal(await page.locator(".exit").count(), 46);
      await page.screenshot({ path: SHOTS + `${vp.name}-map.png` });
    });
    await step(`${vp.name}: mini-aula + lição 1 com erro explicado`, async () => {
      await page.click('[data-stop="a1-1:1"]');
      await page.click(".stop-detail .btn");
      await page.waitForSelector(".tc-title");
      await page.screenshot({ path: SHOTS + `${vp.name}-teach.png` });
      while (await page.locator("#tcNext").count()) await page.click("#tcNext");
      await solveSession(page, { wrongFirst: true });
      await page.waitForSelector("#view-clend.active .end");
      assert.match(await page.textContent("#view-clend.active .end h2"), /Lição concluída/);
      await page.click("#endPrimary");
    });
    await step(`${vp.name}: toque na palavra abre verbete`, async () => {
      await page.click('[data-guide="a1-1"]');
      await page.locator(".g-list .w").first().click();
      await page.waitForSelector("#wordPop:not([hidden])");
      assert.ok((await page.textContent(".wp-pt")).length > 0);
      await page.screenshot({ path: SHOTS + `${vp.name}-word.png` });
      await page.keyboard.press("Escape");
      assert.equal(await page.isHidden("#wordPop"), true);
      await page.click("#guideBack");
    });
    await step(`${vp.name}: lições 2 e 3, história e revisão espaçada`, async () => {
      for (const n of [2, 3]) {
        await page.click(`[data-stop="a1-1:${n}"]`); await page.click(".stop-detail .btn");
        await solveSession(page); await page.click("#endPrimary");
        if (n === 2) {
          await page.click('[data-stop="a1-1:story"]'); await page.click(".stop-detail .btn");
          for (let g = 0; g < 40; g++) {
            const st = await page.evaluate(() => ({ q: !!document.querySelector(".st-q .cl-opt:not([disabled])"), end: !!document.querySelector("#view-clend.active .end") }));
            if (st.end) break;
            if (st.q) await page.locator(".cl-opt").first().click();
            await page.click("#clCheck");
          }
          await page.waitForSelector("#view-clend.active .end"); await page.click("#endPrimary");
        }
      }
      const rev = await page.evaluate(() => JSON.parse(localStorage.getItem("english-course:v1")).rev["a1-1"]);
      assert.equal(rev.box, 0);
    });
    await step(`${vp.name}: caderno de vocabulário`, async () => {
      await page.click("#cWords");
      assert.ok(await page.locator(".wb-list li").count() > 10);
      await page.screenshot({ path: SHOTS + `${vp.name}-words.png` });
      await page.click("#wbReview"); await solveSession(page); await page.click("#endPrimary");
    });
    await step(`${vp.name}: conversar`, async () => {
      await page.click("#cTalk");
      await page.click('[data-talk="intro"]');
      for (const text of ["Hi Maya, I'm Henry. Nice to meet you!", "i have 30 years", "I work in IT as a security analyst.", "Because I want to work abroad."]) {
        await page.fill("#tkText", text); await page.click("#tkSend"); await page.waitForSelector(".tk-fb");
        if (text.startsWith("i have")) { assert.match(await page.textContent(".tk-fb"), /Decalque/); await page.screenshot({ path: SHOTS + `${vp.name}-talk.png` }); }
        await page.click("#tkNext");
      }
      await page.waitForSelector("#view-clend.active .end"); await page.click("#endPrimary"); await page.click("#talkBack");
    });
    await step(`${vp.name}: ajustes e módulos antigos`, async () => {
      await page.click("#cSettings"); await page.waitForSelector(".cs-card");
      await page.click("#csBack");
      if (vp.name === "desktop") { await page.click("#levelNav button:nth-child(2)"); await page.waitForSelector("#view-home.active"); }
      else { await page.click('[data-nav="home"]'); await page.waitForSelector("#view-home.active"); await page.click('[data-nav="path"]'); }
    });
    await step(`${vp.name}: teclado (verbete e paradas)`, async () => {
      await page.evaluate(() => window.openPath()); await page.waitForSelector("#view-path.active");
      await page.click('[data-guide="a1-2"]');
      const w = page.locator(".g-list .w").first();
      await w.focus(); await page.keyboard.press("Enter");
      await page.waitForSelector("#wordPop:not([hidden])");
      assert.equal(await page.evaluate(() => document.activeElement.classList.contains("wp-say")), true, "foco vai para o verbete");
      await page.keyboard.press("Escape");
      assert.equal(await page.evaluate(() => document.activeElement.dataset.w !== undefined), true, "foco volta para a palavra");
      await page.click("#guideBack");
      const stop = page.locator('[data-stop="a1-2:1"]');
      await stop.focus(); await page.keyboard.press("Enter");
      assert.equal(await stop.getAttribute("aria-expanded"), "true");
    });
    await step(`${vp.name}: sem erros de JavaScript`, async () => assert.deepEqual(errors, []));
    await ctx.close();
  }
  await browser.close();
} finally {
  server.kill();
}
const failed = results.filter((r) => r[0] === "FAIL");
console.log(`\n${results.length - failed.length}/${results.length} passos ok`);
process.exit(failed.length ? 1 : 0);
