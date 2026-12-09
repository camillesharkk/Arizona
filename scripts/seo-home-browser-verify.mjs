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
    const response = await page.goto(origin, { waitUntil: "domcontentloaded" });
    assert.equal(response.status(), 200);
    assert.equal((await page.locator("main h1").textContent()).trim(), "Learn. Practice. Get exam-ready with Reka.");
    assert.equal(await page.title(), "Reka | Exam Practice & Study Tools");
    assert.doesNotMatch(await response.text(), /Browse study tools by state/);
    const geometry = await page.evaluate(() => {
      const navItems = [...document.querySelectorAll(".editorial-national-nav a")];
      const faq = navItems.at(-1);
      const neighbors = navItems.filter(link => Math.abs(link.offsetTop - faq.offsetTop) <= 3).length;
      const heading = document.querySelector("main h1");
      const sample = document.querySelector(".sample-frame");
      const left = heading.getBoundingClientRect();
      const right = sample.getBoundingClientRect();
      const separated = left.right <= right.left || left.bottom <= right.top;
      return { separated, headingFits: heading.scrollWidth <= heading.clientWidth, width: document.documentElement.scrollWidth, canvas: getComputedStyle(document.body).backgroundColor, neighbors };
    });
    assert.ok(geometry.width <= width, `Horizontal overflow at ${width}px`);
    assert.ok(geometry.separated && geometry.headingFits, "Heading and sample fit the existing layout");
    assert.equal(geometry.canvas, "rgb(246, 245, 238)");
    if (width <= 350) assert.ok(geometry.neighbors >= 2, "FAQ should share a navigation row");
    if (width === 390 || width === 1440) {
      await page.screenshot({ path: path.join(reportDir, `home-${engine}-${width}.png`), animations: "disabled" });
    }
    const faq = page.locator(".editorial-faq summary").first();
    await faq.focus();
    await page.keyboard.press("Enter");
    assert.equal(await faq.evaluate(node => node.parentElement.open), true);

    const choices = page.getByRole("navigation", { name: "Choose your exam" });
    const us = choices.getByRole("link", { name: "US Notary Exams", exact: true });
    const canada = choices.getByRole("link", { name: "Canada Drone Exams", exact: true });
    const arizona = choices.getByRole("link", { name: "Arizona Quick 10", exact: true });
    assert.equal(await choices.getByRole("link").count(), 3);
    assert.equal(await page.locator("main .home-state-form").count(), 0);
    assert.equal(await us.getAttribute("href"), "/us/notary/");
    assert.equal(await arizona.getAttribute("href"), "/arizona-notary-practice-test/?mode=quick&start=1");
    assert.equal(await canada.getAttribute("href"), "/canada/drone/level-1-complex/");
    await page.locator("header").getByRole("link", { name: "Choose your exam", exact: true }).click();
    assert.equal(new URL(page.url()).hash, "#state-selection");
    assert.equal(await choices.evaluate(node => document.activeElement === node), true);
    await page.keyboard.press("Tab");
    assert.equal(await us.evaluate(node => document.activeElement === node), true);
    const focus = await us.evaluate(node => ({ outline: getComputedStyle(node).outlineStyle }));
    assert.notEqual(focus.outline, "none");
    if (width === 1440 || width === 390) {
      await page.keyboard.press("Enter");
      await page.waitForURL("**/us/notary/");
      const statePicker = page.getByRole("combobox", { name: "Choose your state" });
      await statePicker.fill("New York");
      await page.getByRole("option", { name: /New York/ }).click();
      await page.getByRole("button", { name: "Start Free Practice", exact: true }).click();
      await page.waitForURL(url => url.pathname === "/new-york/practice/" && url.searchParams.get("mode") === "quick");
      await page.locator(".quiz-stem").first().waitFor();
      await page.goto(origin, { waitUntil: "domcontentloaded" });
      await arizona.click();
      await page.waitForURL(url => url.pathname === "/arizona-notary-practice-test/" && url.searchParams.get("mode") === "quick");
      await page.locator(".quiz-stem").first().waitFor();
      await page.goto(origin, { waitUntil: "domcontentloaded" });
      await canada.click();
      await page.waitForURL("**/canada/drone/level-1-complex/");
      await page.getByRole("heading", { name: "Level 1 Complex drone exam prep" }).waitFor();
    }
    observations.push({ width, ...geometry, keyboardFaq: true, focus, stateSelectionAndShortcuts: true });
    await page.close();
  }
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 900 } });
  await page.goto(origin);
  assert.equal(await page.getByRole("heading", { name: "Browse study tools by state" }).count(), 0);
  assert.equal(await page.getByRole("navigation", { name: "Choose your exam" }).getByRole("link").count(), 3);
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
