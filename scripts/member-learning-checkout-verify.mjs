import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { TEST_PASSWORD, testLoader } from "./pack-test-utils.mjs";

const base = process.env.MEMBER_VERIFY_BASE ?? "";
assert.match(base, /^http:\/\/localhost:\d+$/);
assert.ok(resolve(process.env.NOTARY_DATA_DIR ?? ".").startsWith(resolve(".tools") + sep), "Use an isolated fixture store");
assert.ok(!process.env.DATABASE_URL);
const load = testLoader();
const { learningReturn, appendLearningReturn } = load("lib/learning-upgrade.ts");
const { fileStore } = load("lib/store/file-store.ts");
const { hashSync } = createRequire(import.meta.url)("bcryptjs");
const { chromium } = await import(pathToFileURL(resolve(process.env.MEMBER_VERIFY_PLAYWRIGHT)).href);

for (const raw of ["//outside.example/daily-study/", "/\\outside.example/", "/pricing/", "/api/billing/checkout/"]) {
  assert.equal(learningReturn(new URLSearchParams({ learning: "daily_study", learning_state: "CA", return_to: raw })), null);
}
const target = "/community-insights/?state=CA&topic=Common+questions&reply=123&sourcesPage=2#community-discussions";
const valid = learningReturn(new URLSearchParams({ learning: "community_insights", learning_state: "CA", return_to: target }));
assert.equal(valid.returnTo, target);
assert.equal(new URL(appendLearningReturn(base + "/dashboard/?checkout=success", valid)).searchParams.get("return_to"), target);

const email = "member-learning-" + randomUUID() + "@example.invalid";
const user = await fileStore.createUser({ email, passwordHash: hashSync(TEST_PASSWORD, 4), name: "Learning checkout test" });
await fileStore.updateUser(user.id, { emailVerified: true, emailVerifiedAt: new Date().toISOString() });

const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext({ viewport: {width: 390, height: 844} });
  const page = await context.newPage();
  const sample = "/california/daily-study/";
  await page.goto(base + sample);
  const sampleUpgrade = page.getByRole("link", { name: "Upgrade to Pro" });
  await sampleUpgrade.waitFor();
  await page.getByRole("button", { name: "Open study navigation" }).click();
  await page.getByRole("dialog", { name: "Study navigation" }).getByRole("link", { name: "Daily Study (Pro, free sample available)" }).waitFor();
  await page.getByRole("button", { name: "Close navigation" }).click();
  await sampleUpgrade.click();
  const pricing = new URL(page.url());
  assert.equal(pricing.searchParams.get("learning_state"), "CA");
  assert.equal(pricing.searchParams.get("return_to"), sample);
  const timed = page.locator("#pro-checkout");
  const guestCta = timed.getByRole("link", { name: "Create Free Account to Unlock Offer" });
  await guestCta.waitFor();
  assert.equal(new URLSearchParams(new URL(await guestCta.getAttribute("href"), base).searchParams.get("next").split("?")[1].split("#")[0]).get("return_to"), sample);
  await timed.getByRole("link", { name: "Return to your sample" }).click();
  await page.waitForURL(base + sample);

  assert.equal((await context.request.post(base + "/api/auth/login/", {
    data: { email, password: TEST_PASSWORD },
  })).status(), 200);
  await page.goto(pricing.href);
  await timed.getByRole("checkbox").check();
  let mockVerified = false;
  await page.route(base + "/api/billing/checkout/", async route => {
    const response = await route.fetch();
    const order = await response.json();
    assert.equal(response.status(), 200);
    assert.match(order.url, /^\/api\/billing\/checkout\/\?mock=success/);
    mockVerified = true;
    await route.fulfill({ response });
  });
  await timed.getByRole("button", { name: /Get 60-Day Pro/ }).click();
  await page.waitForURL(base + sample, { timeout: 20000 });
  assert.ok(mockVerified);
  const access = await context.request.get(base + "/api/billing/access/");
  assert.ok((await access.json()).californiaPro);
  assert.equal(await sampleUpgrade.count(), 0);
  const result = await context.request.get(base + "/api/daily-study/?state=CA");
  assert.equal(result.status(), 200);
  console.log("Mock 60-Day Pro checkout granted access and returned a California learner from pricing to their original sample URL with no payment provider.");
} finally {
  await browser.close();
}
