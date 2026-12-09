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
    const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: width === 390, reducedMotion: "reduce" });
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
    const exam = choices.getByRole("combobox", { name: "Choose your exam", exact: true });
    const state = choices.getByRole("combobox", { name: "Choose your state" });
    await page.waitForFunction(() => document.querySelector(".editorial-exam-fields select:enabled"));
    assert.equal(await exam.inputValue(), "");
    assert.equal(await state.count(), 0);
    assert.equal(await choices.getByRole("link", { name: /Arizona Quick 10/ }).count(), 0);
    await page.locator("header").getByRole("link", { name: "Choose your exam", exact: true }).click();
    assert.equal(new URL(page.url()).hash, "#state-selection");
    await page.keyboard.press("Tab");
    assert.ok(await exam.evaluate(node => document.activeElement === node));
    const focus = await exam.evaluate(node => getComputedStyle(node).outlineStyle);
    assert.notEqual(focus, "none");
    await exam.press("ArrowDown");
    await state.waitFor();
    const list = choices.getByRole("listbox", { name: "States" });
    await state.click();
    const names = await list.getByRole("option").allTextContents();
    assert.ok(names.length > 2);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(names, [...names].sort((a,b) => a.localeCompare(b)));
    assert.ok(names.includes("Arizona") && names.includes("Arkansas"));
    await state.press("Escape");
    assert.equal(await list.isVisible(), false);
    await state.fill("no-match-at-all");
    assert.ok(await choices.getByText("No states match your search.").isVisible());
    await state.fill(width === 390 ? "arkan" : "new yo");
    assert.equal(await list.getByRole("option").count(), 1);
    if (width === 390) {
      await choices.screenshot({ path: path.join(reportDir, `home-state-picker-${width}.png`) });
    }
    if (width === 390 || width === 1440) {
      const slug = width === 390 ? "arkansas" : "new-york";
      if (width === 390) {
        await list.getByRole("option", { name: "Arkansas", exact: true }).tap({ noWaitAfter: true });
      } else {
        await state.press("ArrowDown");
        assert.equal(await list.getByRole("option", { selected: true }).textContent(), "New York");
        await state.press("Enter", { noWaitAfter: true });
      }
      await page.waitForURL(url => url.pathname === "/" + slug + "/practice/" && url.searchParams.get("mode") === "quick");
      await page.locator(".quiz-stem").first().waitFor();
      await page.goto(origin, { waitUntil: "domcontentloaded" });
      await exam.selectOption("canada", { noWaitAfter: true });
      await page.waitForURL("**/canada/drone/level-1-complex/practice/?session=quick");
      await page.getByRole("heading", { name: "Question 1 of 10" }).waitFor();
    }
    observations.push({ width, ...geometry, keyboardFaq: true, focus, twoStagePicker: true });
    await page.close();
  }
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 900 } });
  await page.goto(origin);
  assert.equal(await page.getByRole("heading", { name: "Browse study tools by state" }).count(), 0);
  const choices = page.getByRole("navigation", { name: "Choose your exam" });
  assert.ok(await choices.locator(".editorial-exam-field select").isDisabled());
  assert.equal(await choices.getByRole("link").count(), 2);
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
