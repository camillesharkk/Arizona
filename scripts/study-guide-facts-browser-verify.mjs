import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { TEST_PASSWORD, testLoader } from "./pack-test-utils.mjs";

const base = process.env.GUIDE_FACTS_BASE;
assert.match(base ?? "", /^http:\/\/localhost:\d+$/);
const { chromium } = await import(pathToFileURL(resolve(process.env.GUIDE_FACTS_PLAYWRIGHT)).href);
assert.ok(resolve(process.env.NOTARY_DATA_DIR ?? ".").startsWith(resolve(".tools") + sep), "Use a local test store under .tools");
assert.ok(!process.env.DATABASE_URL);
const load = testLoader();
const { prepStates } = load("lib/states.ts");
const { fileStore } = load("lib/store/file-store.ts");
const { hashSync } = createRequire(import.meta.url)("bcryptjs");

async function newEmail() {
  const email = "guide-facts-" + randomUUID() + "@example.invalid";
  const user = await fileStore.createUser({ email, passwordHash: hashSync(TEST_PASSWORD, 4), name: "Guide facts test" });
  await fileStore.updateUser(user.id, { emailVerified: true, emailVerifiedAt: new Date().toISOString() });
  return email;
}
const browser = await chromium.launch({ channel: "chrome" });
const url = base + "/nebraska/study-guide/";
const original = "Appointment age is nineteen.";
const desktop = { width: 1440, height: 900 };
const mobile = { width: 390, height: 844 };

async function openGuide(context, href = url) {
  const page = await context.newPage();
  assert.equal((await page.goto(href)).status(), 200, href);
  const section = page.getByRole("region", { name: /Key facts —/ }).first();
  await section.getByRole("button", { name: "Edit key facts" }).first().waitFor({ timeout: 8000 });
  return { page, section };
}

async function signIn(context, email) {
  assert.equal((await context.request.post(base + "/api/auth/login/", {
    data: { email, password: TEST_PASSWORD },
  })).status(), 200);
}

try {
  const guest = await browser.newContext({ viewport: desktop, javaScriptEnabled: true });
  const { page, section } = await openGuide(guest);
  await section.getByText(original, { exact: true }).waitFor();
  await section.getByRole("button", { name: "Edit key facts" }).click();
  await section.getByLabel("Guide fact 1").fill("Private revision for Nebraska.");
  await section.getByRole("button", { name: "Add a fact" }).click();
  await section.getByLabel("Personal fact 1").fill("Guest study note.");
  await section.getByRole("button", { name: "Save key facts" }).click();
  await section.getByRole("status").getByText(/saved.*browser/i).waitFor();
  await page.reload();
  await section.getByText("Guest study note.").waitFor();
  await section.getByText("Private revision for Nebraska.").waitFor();
  await section.getByText("Show guide wording", { exact: true }).click();
  assert.ok(await section.getByText(original, { exact: true }).isVisible());

  await section.getByRole("button", { name: "Edit key facts" }).click();
  await section.getByLabel("Guide fact 1").fill("Discard this.");
  await section.getByRole("button", { name: "Cancel", exact: true }).click();
  assert.equal(await section.getByText("Discard this.").count(), 0);
  await page.setViewportSize(mobile);
  await section.getByRole("button", { name: "Edit key facts" }).click();
  await section.getByLabel("Guide fact 1").fill("   ");
  await section.getByRole("button", { name: "Save key facts" }).click();
  await section.getByRole("alert").getByText(/enter a fact/i).waitFor();
  await section.getByRole("button", { name: "Restore guide fact 1" }).click();
  await section.getByRole("button", { name: "Remove personal fact 1" }).click();
  await section.getByRole("button", { name: "Save key facts" }).click();
  await section.getByText(original, { exact: true }).waitFor();
  assert.equal(await section.getByText("Guest study note.").count(), 0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  const account = await browser.newContext({ viewport: desktop });
  const email = await newEmail();
  await signIn(account, email);
  const signed = await openGuide(account);
  await signed.section.getByRole("button", { name: "Edit key facts" }).click();
  await signed.section.getByRole("button", { name: "Add a fact" }).click();
  await signed.section.getByLabel("Personal fact 1").fill("Private account note.");
  await signed.section.getByRole("button", { name: "Save key facts" }).click();
  await signed.section.getByRole("status").getByText(/saved.*account/i).waitFor();
  const secondDevice = await browser.newContext({ viewport: mobile });
  await signIn(secondDevice, email);
  const synced = await openGuide(secondDevice);
  await synced.section.getByText("Private account note.").waitFor();
  const otherChapter = synced.page.getByRole("region", { name: /Key facts —/ }).nth(1);
  assert.equal(await otherChapter.getByText("Private account note.").count(), 0);
  const otherState = await openGuide(secondDevice, base + "/colorado/study-guide/");
  assert.equal(await otherState.section.getByText("Private account note.").count(), 0);
  await signed.section.getByRole("button", { name: "Edit key facts" }).click();
  await synced.section.getByRole("button", { name: "Edit key facts" }).click();
  await synced.section.getByLabel("Personal fact 1").fill("Saved from the second device.");
  await synced.section.getByRole("button", { name: "Save key facts" }).click();
  await synced.section.getByText("Saved from the second device.").waitFor();
  await signed.section.getByLabel("Personal fact 1").fill("Stale draft remains open.");
  await signed.section.getByRole("button", { name: "Save key facts" }).click();
  await signed.section.getByRole("alert").getByText(/changed on another device/).waitFor();
  assert.equal(await signed.section.getByLabel("Personal fact 1").inputValue(), "Stale draft remains open.");
  await signed.section.getByRole("button", { name: "Cancel", exact: true }).click();
  await signed.section.getByText("Saved from the second device.").waitFor();
  assert.equal(await guest.request.put(base + "/api/study-guide/facts/?state=NE", {
    headers: { origin: base }, data: {},
  }).then(res => res.status()), 401);
  const anotherAccount = await browser.newContext();
  await signIn(anotherAccount, await newEmail());
  const other = await openGuide(anotherAccount);
  assert.equal(await other.section.getByText("Saved from the second device.").count(), 0);

  const screenshotDir = process.env.GUIDE_FACTS_SCREENSHOTS;
  if (screenshotDir) {
    await mkdir(screenshotDir, { recursive: true });
    await signed.section.screenshot({ path: resolve(screenshotDir, "guide-key-facts-desktop.png") });
    await synced.section.getByRole("button", { name: "Edit key facts" }).click();
    await synced.section.screenshot({ path: resolve(screenshotDir, "guide-key-facts-mobile.png") });
  }

  const publicRead = await browser.newContext({ javaScriptEnabled: false });
  for (const { slug, code } of prepStates) {
    const href = base + "/" + (code === "AZ" ? "arizona" : slug) + "/study-guide/";
    const response = await publicRead.request.get(href);
    assert.equal(response.status(), 200, href);
    const html = await response.text();
    assert.match(html, /<h3[^>]*>Key facts<\/h3>/, href);
    assert.ok(!html.includes("Saved from the second device."), href);
  }
  console.log("Key facts verified for all " + prepStates.length + " regions, guest editing and reload, account sync and isolation, and default reading without JavaScript.");
} finally {
  await browser.close();
}
