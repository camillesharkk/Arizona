import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const base = process.env.PACK_TEST_BASE_URL;
assert.ok(base, "Set PACK_TEST_BASE_URL to a local isolated build.");
const modulePath = process.env.PLAYWRIGHT_MODULE || ".tools/browser/node_modules/playwright/index.mjs";
const { chromium } = await import(pathToFileURL(resolve(modulePath)));
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage();
  const path = base + "/colorado/practice/#question-bank";
  const samples = page.locator("main #sample-questions");
  const endpoint = "**/api/practice/batch/";
  const retry = page.getByRole("button", { name: "Retry", exact: true });
  const noResults = page.getByText("No questions match these filters.");
  const question = page.locator("#question-bank .q-option").first();

  await page.route(endpoint, route => route.fulfill({ status: 503, json: { error: "Temporary test outage" } }));
  assert.equal((await page.goto(path)).status(), 200);
  await retry.waitFor();
  assert.ok(await samples.isVisible());
  assert.equal(await noResults.count(), 0);

  await page.unroute(endpoint);
  await retry.click();
  await question.waitFor();

  await page.getByRole("button", { name: "Wrong", exact: true }).click();
  await noResults.waitFor();
  assert.ok(await samples.isVisible());
  assert.equal(await retry.count(), 0);
  await page.getByRole("button", { name: "All topics", exact: true }).click();
  await question.waitFor();

  await page.locator("#question-bank .q-jump button").last().click();
  await question.click();
  await page.locator('#question-bank .q-option[aria-pressed="true"]').first().waitFor();
  await page.route(endpoint, route => route.fulfill({ status: 503, json: {} }));
  await page.getByRole("button", { name: "Next", exact: true }).click();
  const retryNext = page.getByRole("button", { name: "Retry next questions", exact: true });
  await retryNext.waitFor();
  assert.ok(await samples.isVisible());
  await page.unroute(endpoint);
  await retryNext.click();
  await page.getByText(/Question 16 of/).waitFor();
  assert.equal(await retryNext.count(), 0);

  console.log("Initial and next-page 503 recovery passed; successful empty filter preserves samples and filters.");
} finally {
  await browser.close();
}
