import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const base = process.env.RENDER_TEST_BASE || "http://127.0.0.1:3462";
const output = process.env.RENDER_TEST_OUTPUT || ".tools/public-render-fallback";
const playwrightPath = process.env.QUESTION_SESSION_PLAYWRIGHT || ".tools/browser/node_modules/playwright/index.mjs";
const { chromium } = await import(pathToFileURL(path.resolve(playwrightPath)));
const browser = await chromium.launch({ channel: "msedge" });
const rows = [];
await mkdir(output, { recursive: true });

try {
  for (const [slug, heading] of [["reviews", "Learner reviews"], ["community-insights", "Community Insights"]]) {
    for (const scenario of ["normal", "no-js", "no-stylesheets"]) {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        javaScriptEnabled: scenario !== "no-js",
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      if (scenario === "no-stylesheets") await page.route("**/*.css*", route => route.abort());
      const response = await page.goto(`${base}/${slug}/`, { waitUntil: "load" });
      assert.equal(response.status(), 200);
      const main = page.locator("main");
      assert.equal(await main.getByRole("heading", { level: 1, name: heading, exact: true }).count(), 1);
      assert.ok(await main.getByRole("article").count() > 0);
      const icons = await page.locator(".study-icon:visible").evaluateAll(elements => elements.map(element => {
        const { width, height } = element.getBoundingClientRect();
        return { width, height, hidden: element.getAttribute("aria-hidden") };
      }));
      rows.push({ slug, scenario, icons: icons.length, largestIcon: Math.max(...icons.map(icon => Math.max(icon.width, icon.height))), errors });
      assert.ok(icons.length > 0);
      assert.ok(icons.every(icon => icon.width <= 20 && icon.height <= 20 && icon.hidden === "true"),
        `${slug} ${scenario} has oversize navigation icons`);
      if (scenario === "normal") {
        const trigger = page.getByRole("button", { name: "Open study navigation" });
        await trigger.focus();
        await page.keyboard.press("Enter");
        const close = page.getByRole("button", { name: "Close navigation" });
        assert.ok(await close.evaluate(node => node === document.activeElement));
        await page.keyboard.press("Escape");
        await page.getByRole("dialog", { name: "Study navigation" }).waitFor({ state: "hidden" });
        await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Open study navigation");
      }
      await main.locator("h1").scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(output, `${slug}-${scenario}.png`) });
      await context.close();
    }
  }
} finally {
  await writeFile(path.join(output, "fallback-report.json"), JSON.stringify({ base, checkedAt: new Date().toISOString(), rows }, null, 2));
  await browser.close();
}
console.log(JSON.stringify(rows));
