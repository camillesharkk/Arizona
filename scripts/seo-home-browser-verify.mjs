import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const origin = process.env.SEO_TEST_BASE || "http://127.0.0.1:3417";
const reportDir = process.env.SEO_BROWSER_REPORT || ".tools/seo-browser";
const playwrightPath = process.env.QUESTION_SESSION_PLAYWRIGHT || ".tools/browser/node_modules/playwright/index.mjs";
const playwright = await import(pathToFileURL(path.resolve(playwrightPath)));
const engine = process.env.SEO_BROWSER_ENGINE || "chromium";
const browser = await playwright[engine].launch(engine === "chromium" ? { channel: process.env.SEO_BROWSER_CHANNEL || "msedge" } : {});
const widths = [320, 375, 390, 768, 1440];
const observations = [];
await mkdir(reportDir, { recursive: true });

try {
  for (const width of widths) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    const response = await page.goto(origin + "/us/notary/", { waitUntil: "domcontentloaded" });
    assert.equal(response.status(), 200);
    assert.equal(await page.locator("main h1").textContent(), "Notary Practice Tests by State");
    assert.doesNotMatch(await response.text(), /Browse study tools by state/);
    const geometry = await page.evaluate(() => {
      const navItems = [...document.querySelectorAll(".editorial-national-nav a")];
      const faq = navItems.at(-1);
      const neighbors = navItems.filter(link => Math.abs(link.offsetTop - faq.offsetTop) <= 3).length;
      return { width: document.documentElement.scrollWidth, canvas: getComputedStyle(document.body).backgroundColor, neighbors };
    });
    assert.ok(geometry.width <= width, `Horizontal overflow at ${width}px`);
    assert.equal(geometry.canvas, "rgb(246, 245, 238)");
    if (width <= 350) assert.ok(geometry.neighbors >= 2, "FAQ should share a navigation row");
    if (width === 320 || width === 1440) {
      await page.screenshot({ path: path.join(reportDir, `home-${engine}-${width}.png`), fullPage: true });
    }
    const faq = page.locator(".editorial-faq summary").first();
    await faq.focus();
    await page.keyboard.press("Enter");
    assert.equal(await faq.evaluate(node => node.parentElement.open), true);
    const state = page.getByRole("combobox", { name: "Choose your state" });
    await state.focus();
    const focus = await state.evaluate(node => ({
      outline: getComputedStyle(node).outlineStyle, color: getComputedStyle(node).outlineColor,
    }));
    assert.notEqual(focus.outline, "none");
    await state.fill("North Carolina");
    await page.getByRole("option", { name: /North Carolina/ }).waitFor();
    await state.press("Enter");
    const start = page.getByRole("button", { name: "Find an Approved Course" });
    await start.waitFor();
    if (width === 1440) {
      await start.click();
      await page.waitForURL("**/north-carolina/#courses");
    }
    observations.push({ width, ...geometry, keyboardFaq: true, focus, statePicker: true, directoryRemoved: true });
    await page.close();
  }
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 900 } });
  await page.goto(origin);
  assert.equal(await page.getByRole("heading", { name: "Browse study tools by state" }).count(), 0);
  assert.equal(await page.getByText("4.6/5", { exact: true }).count(), 0);
  assert.equal(await page.getByText("Megan Cole", { exact: true }).count(), 0);
  await page.goto(new URL("/community-insights/?sourcesPage=3", origin).href);
  assert.ok(await page.getByRole("heading", { name: "External discussions" }).isVisible());
  assert.ok(await page.locator('main a[href*="insight="]').count() > 0);
  const report = { origin, engine, observedAt: new Date().toISOString(), observations, noJavaScript: ["homepage without state directory", "community page 3"] };
  await writeFile(path.join(reportDir, `seo-home-${engine}.json`), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
} finally {
  await browser.close();
}
