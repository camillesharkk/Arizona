import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { testLoader, TEST_PASSWORD } from "./pack-test-utils.mjs";

const base = process.env.DAILY_VERIFY_BASE;
assert.ok(/^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/.test(base ?? ""), "Use a localhost test server");
const data = path.resolve(process.env.NOTARY_DATA_DIR || ".");
assert.ok(data.startsWith(path.resolve(".tools") + path.sep), "Use an isolated file store under .tools");
assert.ok(!process.env.DATABASE_URL, "Use the isolated file store");

const load = testLoader();
const { fileStore: store } = load("lib/store/file-store.ts");
const { currentQuestionVersion } = load("lib/question-revisions.ts");
const { hashSync } = createRequire(import.meta.url)("bcryptjs");
const { chromium } = await import(pathToFileURL(path.resolve(
  process.env.DAILY_VERIFY_PLAYWRIGHT || ".tools/browser/node_modules/playwright/index.mjs",
)));
const day = 86_400_000;
const past = new Date(Date.now() - day * 4).toISOString();
const due = new Date(Date.now() - day * 3).toISOString();
const future = new Date(Date.now() + day * 4).toISOString();
const label = randomUUID();

async function createUser(suffix) {
  const email = `daily-${label}-${suffix}@example.invalid`;
  const user = await store.createUser({ email, passwordHash: hashSync(TEST_PASSWORD, 4), name: "Daily Study test" });
  await store.updateUser(user.id, { emailVerified: true, emailVerifiedAt: past });
  return user;
}

async function saveMiss(user, question, details = {}) {
  await store.upsertStat({
    userId: user.id, questionId: question.question_id, questionVersion: currentQuestionVersion(question.question_id),
    state: question.state, bank: "test", topic: question.topic, chapter: question.topic,
    firstAt: past, lastAt: past, firstCorrect: false, lastCorrect: false,
    wrongCount: 1, rightCount: 0, reviewCount: 0, consecutiveCorrect: 0, reviewStage: 0, lastWrongAt: past,
    lastReviewedAt: null, nextReviewAt: due, reviewPlan: "v2", mastered: false, favorited: false,
    lastSelected: "A", lastCorrectOption: question.correct_option, ...details,
  });
}

const main = await createUser("main");
const other = await createUser("other");
const empty = await createUser("empty");
const returning = await createUser("returning");
await store.updateUser(returning.id, { createdAt: "2026-11-01T00:00:00Z" });
const ca = load("data/ca-questions.ts").publishedCaQuestions();
const ny = load("data/ny-content.ts").publishedNyQuestions().filter(q => q.is_free);
const az = load("data/questions.ts").publishedQuestions().find(q => !q.is_free);
const caDue = ca.slice(0, 15);
for (const question of caDue) await saveMiss(main, question);
await saveMiss(main, ca[15], { nextReviewAt: future });
await saveMiss(main, ca[16], { mastered: true, nextReviewAt: null });
const revised = ny.find(question => currentQuestionVersion(question.question_id) > 1);
assert.ok(revised);
const nyDue = ny.filter(question => question !== revised).slice(0, 11);
for (const question of nyDue) await saveMiss(main, question, { nextReviewAt: null });
await saveMiss(main, revised, { questionVersion: 1, nextReviewAt: null });
await saveMiss(main, az);
await saveMiss(other, ca[17]);

const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: "America/Phoenix" });
  const mobile = await browser.newContext({ viewport: { width: 390, height: 840 }, timezoneId: "America/Phoenix" });
  const newLearner = await browser.newContext({ viewport: { width: 320, height: 840 }, timezoneId: "America/Phoenix" });
  const returningLearner = await browser.newContext({ viewport: { width: 390, height: 840 }, timezoneId: "America/Phoenix" });
  const guideUrl = `${base}/api/daily-study/guide/`;
  assert.equal((await returningLearner.request.post(guideUrl)).status(), 401);
  for (const [context, account] of [[desktop, main], [mobile, other], [newLearner, empty], [returningLearner, returning]]) {
    await context.route("https://**/*", route => route.abort());
    await context.route("**/api/question-updates/", route => route.fulfill({ json: { account: null, updates: [], receipts: {} } }));
    const login = await context.request.post(`${base}/api/auth/login/`, { data: { email: account.email, password: TEST_PASSWORD } });
    assert.equal(login.status(), 200);
  }

  async function getDaily(context, state) {
    const response = await context.request.get(`${base}/api/daily-study/?state=${state}&timeZone=America%2FPhoenix`);
    assert.equal(response.status(), 200);
    return response.json();
  }

  const before = await getDaily(desktop, "CA");
  assert.equal(before.wrongQuestionCount, 30);
  assert.equal(before.scheduled.length, 17);
  assert.equal(before.due.length, 15);
  const locked = (await getDaily(desktop, "AZ")).scheduled[0];
  assert.deepEqual([locked.prompt, locked.scenario, locked.answer, locked.keyword], [null, null, null, null],
    "Locked review content must stay private");
  assert.equal((await getDaily(mobile, "CA")).wrongQuestionCount, 1);
  const nyPlan = await getDaily(desktop, "NY");
  assert.equal(nyPlan.due.length, 12, "Older mistakes without dates go into review");
  assert.ok(nyPlan.reviewQuestionIds.includes(revised.question_id), "A revised question is still eligible for review");

  const returningPage = await returningLearner.newPage();
  const returningClaim = returningPage.waitForResponse(guideUrl);
  await returningPage.goto(`${base}/california/daily-study/`);
  const returningButton = returningPage.getByRole("button", { name: "Daily Study guide", exact: true });
  const returningGuide = returningPage.getByRole("dialog", { name: "Daily Study guide" });
  await returningButton.waitFor();
  assert.deepEqual(await (await returningClaim).json(), { show: false });
  await assert.rejects(returningGuide.waitFor({ timeout: 450 }), { name: "TimeoutError" },
    "An existing account in a fresh browser must not get the automatic guide");
  await returningButton.click();
  await returningGuide.getByText("Step 1 of 4").waitFor();
  await returningGuide.getByRole("button", { name: "Skip guide" }).click();
  await returningGuide.waitFor({ state: "hidden" });

  const page = await desktop.newPage();
  await page.goto(`${base}/california/daily-study/`);
  const guide = page.getByRole("dialog", { name: "Daily Study guide" });
  await guide.getByText("Step 1 of 4").waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), "Next");
  await guide.getByRole("button", { name: "Next", exact: true }).click();
  await guide.getByRole("heading", { name: "Find all your missed questions" }).waitFor();
  await guide.getByRole("button", { name: "Next", exact: true }).click();
  await guide.getByText(/Spaced repetition is inspired by the forgetting curve/).waitFor();
  if (process.env.DAILY_VERIFY_SCREENSHOT) await page.screenshot({ path: process.env.DAILY_VERIFY_SCREENSHOT });
  await guide.getByRole("button", { name: "Next", exact: true }).click();
  await guide.getByRole("button", { name: "Finish guide" }).click();
  await guide.waitFor({ state: "hidden" });
  assert.equal(await page.getByRole("link", { name: "Explore Community Insights" }).getAttribute("href"), "/community-insights/");

  const missed = page.getByRole("region", { name: "Missed questions across the site" });
  const schedule = page.getByRole("region", { name: "Scheduled review" });
  const tiles = missed.locator(".daily-state-tile");
  assert.equal(await tiles.count(), 3);
  const widths = await tiles.evaluateAll(items => items.map(item => item.getBoundingClientRect().width));
  assert.ok(widths[0] > widths[1] && widths[1] > widths[2], "State circles scale with actual counts");
  assert.equal(await schedule.locator("select option").count(), 17);
  const current = schedule.getByRole("heading", { level: 3 });
  const currentAnswer = schedule.getByRole("article", { name: "Answer" }).locator(".daily-review-answer");
  async function checkPair(position) {
    const original = ca.find(question => question.question_id === before.scheduled[position].questionId);
    assert.equal(await current.textContent(), original.question_text);
    assert.equal(await currentAnswer.textContent(), original[`option_${original.correct_option.toLowerCase()}`]);
  }
  await checkPair(0);
  assert.equal(await schedule.locator(".daily-review-arc img").count(), 0, "A full deck fills the arcs even on the first card");
  const front = await schedule.getByRole("article", { name: "Question" }).boundingBox();
  const back = await schedule.getByRole("article", { name: "Answer" }).boundingBox();
  assert.ok(front.x + front.width < back.x && Math.abs(front.height - back.height) < 2, "Two equal, side-by-side review faces");
  const scheduleBox = await schedule.boundingBox();
  assert.ok(scheduleBox.width > 1390 && scheduleBox.height >= 900, "Review takes up a full desktop viewport");
  assert.equal(await current.evaluate(el => getComputedStyle(el).fontSize), "21.44px", "Question text retains its desktop size");

  const pairedThumbs = schedule.locator("[data-review-item='3']");
  const beforeAdvance = await pairedThumbs.evaluateAll(nodes => nodes.map(node => ({
    x: node.getBoundingClientRect().x,
    y: node.getBoundingClientRect().y - node.parentElement.getBoundingClientRect().y,
    keyword: node.textContent,
  })));
  assert.equal(beforeAdvance.length, 2);
  assert.equal(beforeAdvance[0].keyword, beforeAdvance[1].keyword);
  assert.match(beforeAdvance[0].keyword, /^3\D/);
  await schedule.getByRole("button", { name: "Next review item" }).click();
  await checkPair(1);
  const afterAdvance = await pairedThumbs.evaluateAll(async nodes => {
    await Promise.allSettled(nodes.flatMap(node => node.getAnimations().map(animation => animation.finished)));
    return nodes.map(node => ({
      x: node.getBoundingClientRect().x,
      y: node.getBoundingClientRect().y - node.parentElement.getBoundingClientRect().y,
      slot: node.dataset.reviewSlot,
    }));
  });
  assert.ok(afterAdvance.every(({ y, slot }, i) => slot === "1" && y < beforeAdvance[i].y),
    "Both sides advance the same card upward by one slot");
  assert.ok(afterAdvance[0].x > beforeAdvance[0].x && afterAdvance[1].x < beforeAdvance[1].x,
    "Cards follow mirrored arcs");
  await schedule.getByRole("button", { name: "Show review item 4 of 17 from answer cards" }).press("Enter");
  await checkPair(3);
  await page.waitForFunction(() => document.activeElement?.matches(".daily-review-feature--front h3"), null, { timeout: 3000 });
  assert.equal(await schedule.locator(".daily-review-arc img").count(), 0, "Filled slots use only real cards");
  await schedule.getByRole("combobox", { name: "Review item" }).selectOption("15");
  await checkPair(15);
  await schedule.getByText(/^Next /).waitFor();
  await schedule.getByRole("button", { name: "Next review item" }).click();
  await schedule.getByText("Mastered", { exact: true }).waitFor();
  assert.equal(await schedule.getByRole("button", { name: "Next review item" }).getAttribute("aria-disabled"), "true");
  await schedule.getByRole("combobox", { name: "Review item" }).selectOption("1");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await schedule.getByRole("button", { name: "Previous review item" }).click();
  await checkPair(0);
  assert.ok(await schedule.locator(".daily-review-thumb, .daily-review-feature").evaluateAll(nodes =>
    nodes.every(node => node.getAnimations().length === 0)), "Reduced motion shows the final pair immediately");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await schedule.getByRole("combobox", { name: "Review item" }).selectOption("3");
  if (process.env.DAILY_GALLERY_SCREENSHOT_DIR) {
    for (const [section, name] of [[missed, "missed-desktop"], [schedule, "scheduled-desktop"]]) {
      await section.evaluate(element => element.scrollIntoView({ block: "center", behavior: "instant" }));
      await section.locator("img").evaluateAll(images => Promise.all(images.map(img => img.decode())));
      await section.screenshot({
        path: path.join(process.env.DAILY_GALLERY_SCREENSHOT_DIR, `${name}.png`),
        style: ".site-header, .study-pager-nav { visibility: hidden; }",
        animations: "disabled",
      });
    }
  }

  const review = page.locator(".daily-review-quiz");
  await review.getByText("1 / 15", { exact: true }).waitFor();
  const prompt = (await review.locator(".quiz-stem").innerText()).replace(/^\d+\.\s*/, "");
  const question = ca.find(item => item.question_text === prompt);
  assert.ok(question);
  const options = await review.locator(".q-option").allTextContents();
  const correct = question[`option_${question.correct_option.toLowerCase()}`];
  const wrong = options.findIndex(option => !option.trim().endsWith(correct));
  assert.ok(wrong >= 0);
  const recorded = page.waitForResponse(response => response.url().endsWith("/api/practice/feedback/") && response.request().method() === "POST");
  await review.locator(".q-option").nth(wrong).click();
  const response = await recorded;
  assert.equal(response.status(), 200);
  await response.finished();
  const after = await getDaily(desktop, "CA");
  const retried = after.scheduled.find(item => item.questionId === question.question_id);
  assert.equal(retried.wrongCount, 2);
  assert.ok(Date.parse(retried.nextReviewAt) > Date.now());
  assert.equal(after.taskStatus.find(task => task.key === `question:${question.question_id}`).status, "done");

  await page.getByRole("link", { name: "New York (12)" }).click();
  await page.locator(".daily-review-quiz").getByText("1 / 12", { exact: true }).waitFor();
  assert.equal(await guide.count(), 0, "Completing the guide applies across states");
  await page.reload();
  await page.locator(".daily-review-quiz").getByText("1 / 12", { exact: true }).waitFor();
  assert.equal(await guide.count(), 0);

  const small = await mobile.newPage();
  await small.goto(`${base}/california/daily-study/`);
  const smallGuide = small.getByRole("dialog", { name: "Daily Study guide" });
  await smallGuide.getByRole("button", { name: "Skip guide" }).waitFor();
  const rect = await smallGuide.boundingBox();
  assert.ok(rect.x >= 0 && rect.x + rect.width <= 390);
  if (process.env.DAILY_VERIFY_MOBILE_SCREENSHOT) await small.screenshot({ path: process.env.DAILY_VERIFY_MOBILE_SCREENSHOT });
  // Leaving before finishing or skipping still counts as the first showing.
  const reloadClaim = small.waitForResponse(guideUrl);
  await small.reload();
  await small.getByText("1 question missed on your account.").waitFor();
  assert.deepEqual(await (await reloadClaim).json(), { show: false });
  await assert.rejects(smallGuide.waitFor({ timeout: 450 }), { name: "TimeoutError" });
  await small.getByRole("button", { name: "Daily Study guide" }).click();
  await smallGuide.getByText("Step 1 of 4").waitFor();
  await small.keyboard.press("Escape");
  await smallGuide.waitFor({ state: "hidden" });
  const newBrowser = await browser.newContext({ viewport: { width: 390, height: 840 } });
  await newBrowser.route("https://**/*", route => route.abort());
  await newBrowser.route("**/api/question-updates/", route => route.fulfill({ json: { account: null, updates: [], receipts: {} } }));
  await newBrowser.addCookies(await mobile.cookies());
  const revisit = await newBrowser.newPage();
  const revisitClaim = revisit.waitForResponse(guideUrl);
  await revisit.goto(`${base}/new-york/daily-study/`);
  await revisit.getByRole("button", { name: "Daily Study guide", exact: true }).waitFor();
  assert.deepEqual(await (await revisitClaim).json(), { show: false });
  await assert.rejects(revisit.getByRole("dialog", { name: "Daily Study guide" }).waitFor({ timeout: 450 }), { name: "TimeoutError" },
    "The account-wide receipt applies in a fresh browser and another state");
  await newBrowser.close();
  const smallMissed = small.getByRole("region", { name: "Missed questions across the site" });
  assert.equal(await smallMissed.locator(".daily-state-tile").count(), 4);
  assert.equal(await smallMissed.getByRole("link", { name: "Arizona (0 missed)" }).count(), 1);
  const smallSchedule = small.getByRole("region", { name: "Scheduled review" });
  assert.equal(await smallSchedule.getByRole("button").count(), 0);
  assert.ok(await smallSchedule.locator(".daily-review-arc img:visible").count() >= 4, "Missing cards have decorative art");
  const smallFront = await smallSchedule.getByRole("article", { name: "Question" }).boundingBox();
  const smallBack = await smallSchedule.getByRole("article", { name: "Answer" }).boundingBox();
  assert.ok(smallFront.y + smallFront.height < smallBack.y, "Narrow screens stack the same card pair");
  assert.ok((await smallSchedule.boundingBox()).height >= 840);
  assert.equal(await smallSchedule.locator("h3").evaluate(el => getComputedStyle(el).fontSize), "16.8px");
  assert.ok(await small.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (process.env.DAILY_GALLERY_SCREENSHOT_DIR) {
    for (const [section, name] of [[smallMissed, "missed-mobile"], [smallSchedule, "scheduled-mobile"]]) {
      await section.evaluate(element => element.scrollIntoView({ block: "center", behavior: "instant" }));
      await section.locator("img:visible").evaluateAll(images => Promise.all(images.map(img => img.decode())));
      await section.screenshot({
        path: path.join(process.env.DAILY_GALLERY_SCREENSHOT_DIR, `${name}.png`),
        style: ".site-header, .study-pager-nav { visibility: hidden; }",
        animations: "disabled",
      });
    }
  }

  const blank = await newLearner.newPage();
  await blank.goto(`${base}/california/daily-study/`);
  await blank.getByRole("button", { name: "Skip guide" }).click();
  await blank.getByText("0 questions missed on your account.").waitFor();
  await blank.getByRole("heading", { name: "No reviews scheduled yet" }).waitFor();
  const blankSchedule = blank.getByRole("region", { name: "Scheduled review" });
  assert.equal(await blankSchedule.getByRole("button").count(), 0);
  assert.equal(await blankSchedule.getByRole("article", { name: "Answer" }).count(), 0);
  assert.ok(await blankSchedule.locator(".daily-review-arc img:visible").count() >= 4);
  assert.equal(await blank.locator(".daily-state-tile").count(), 4);
  assert.ok(await blank.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const parallel = await createUser("parallel");
  const concurrent = await browser.newContext();
  const login = await concurrent.request.post(`${base}/api/auth/login/`, { data: { email: parallel.email, password: TEST_PASSWORD } });
  assert.equal(login.status(), 200);
  const receipts = await Promise.all(Array.from({ length: 3 }, () => concurrent.request.post(guideUrl)));
  assert.ok(receipts.every(response => response.ok()));
  const claimed = await Promise.all(receipts.map(response => response.json()));
  assert.equal(claimed.filter(item => item.show).length, 1, "Only one simultaneous visit may claim the guide");
  await concurrent.close();
  console.log("Daily Study guide verified: existing accounts are manual-only, new accounts get one showing across refresh, states, browsers and concurrent visits.");

  const mosaic = await desktop.newPage();
  const { prepStates } = load("lib/states.ts");
  const reportedCounts = new Map([
    ["CA", 32], ["CT", 14], ["HI", 12], ["NY", 11], ["CO", 9],
    ["WY", 9], ["AZ", 8], ["LA", 8], ["NE", 8], ["PA", 7],
  ]);
  const reportedStates = prepStates.filter(({ code }) => reportedCounts.has(code));
  let snapshot = reportedStates;
  await mosaic.route(/\/api\/daily-study\/\?/, route => {
    if (route.request().method() !== "GET") return route.continue();
    const wrongQuestionsByState = snapshot.map(({ code, status }) => ({
      state: code, count: reportedCounts.get(code) ?? 4, available: status === "available",
    }));
    return route.fulfill({ json: {
      ...before,
      wrongQuestionCount: wrongQuestionsByState.reduce((sum, { count }) => sum + count, 0),
      wrongQuestionsByState,
    } });
  });
  for (const states of [reportedStates, prepStates]) {
    snapshot = states;
    await mosaic.setViewportSize({ width: 1920, height: 1050 });
    await mosaic.goto(`${base}/california/daily-study/`);
    const gallery = mosaic.getByRole("region", { name: "Missed questions across the site" });
    assert.equal(await gallery.evaluate(element => getComputedStyle(element).backgroundColor), "rgb(255, 254, 250)");
    const rail = gallery.getByRole("list", { name: "Missed questions by state" });
    const circles = rail.locator(".daily-state-tile");
    await circles.first().waitFor();
    assert.equal(await circles.count(), states.length);
    for (const [width, height] of [[1920, 1050], [1440, 900], [768, 900], [390, 840], [320, 700]]) {
      // Resize in place so this catches layouts that only measure width on mount.
      await mosaic.setViewportSize({ width, height });
      assert.ok(await mosaic.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Page must not scroll horizontally");
      const layout = await rail.evaluate(element => {
        const bounds = element.getBoundingClientRect();
        const workspace = element.closest(".site-workspace").getBoundingClientRect();
        const tiles = [...element.querySelectorAll(".daily-state-tile")].map(tile => {
          const box = tile.getBoundingClientRect();
          const caption = tile.querySelector(".daily-state-caption");
          return {
            width: box.width, height: box.height,
            inBounds: box.left >= Math.max(bounds.left, workspace.left) - 1
              && box.right <= Math.min(bounds.right, workspace.right, innerWidth) + 1,
            labelFits: caption.scrollWidth <= caption.clientWidth + 1,
          };
        });
        return { overflow: element.scrollWidth - element.clientWidth, tiles };
      });
      assert.ok(layout.overflow <= 1, `No scrollable rail at ${width}px with ${states.length} states ${JSON.stringify(layout)}`);
      assert.ok(layout.tiles.every(tile => tile.inBounds && tile.labelFits && Math.abs(tile.width - tile.height) <= 1),
        `All circles and state captions fit at ${width}px with ${states.length} states ${JSON.stringify(layout)}`);
      assert.ok(layout.tiles[0].width > layout.tiles[1].width, "Highest count remains visually distinct");
      assert.equal(await rail.getByRole("link", { name: "New York (11)" }).getAttribute("href"), "/new-york/daily-study/");
      if (process.env.DAILY_GALLERY_SCREENSHOT_DIR && states === reportedStates && [1440, 390].includes(width)) {
        await gallery.scrollIntoViewIfNeeded();
        await circles.locator("img").evaluateAll(images => images.forEach(img => { img.loading = "eager"; }));
        await mosaic.waitForFunction(() => Array.from(document.querySelectorAll(".daily-state-rail img")).every(img => img.complete && img.naturalWidth > 0), null, { timeout: 5000 });
        await gallery.screenshot({
          path: path.join(process.env.DAILY_GALLERY_SCREENSHOT_DIR, `missed-mosaic-${width}.png`),
          style: ".site-header, .home-exam-nav, .study-pager-nav { visibility: hidden; }",
        });
      }
    }
    await mosaic.setViewportSize({ width: 1440, height: 900 });
    const expandedWidth = (await rail.boundingBox()).width;
    await mosaic.getByRole("button", { name: "Collapse sidebar" }).click();
    await mosaic.waitForFunction(width => document.querySelector(".daily-state-rail").clientWidth > width + 150, expandedWidth);
    await mosaic.getByRole("button", { name: "Expand sidebar" }).click();
  }
  await mosaic.close();
  console.log("Responsive Daily Study gallery verified for ten states and the full catalog at five widths from 320px to 1920px.");
  console.log("Daily Study browser verification passed: 30 missed questions, circle sizing and state links, due/future/mastered items, thumbnail and picker navigation, review writes, and zero/one-miss mobile layouts.");
} finally {
  await browser.close();
}
