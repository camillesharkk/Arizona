
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { cp, mkdir, readFile, readdir, rm, symlink } from "node:fs/promises";
import { createServer } from "node:net";
import path from "node:path";
import { pathToFileURL } from "node:url";
import bcrypt from "bcryptjs";
import postgres from "postgres";

const uriFile = process.env.COMMUNITY_VERIFY_DATABASE_FILE;
assert.ok(uriFile, "Pass the isolated preview URL file as COMMUNITY_VERIFY_DATABASE_FILE.");
const database = new URL((await readFile(uriFile, "utf8")).trim());
const local = database.hostname === "localhost";
assert.ok(local || database.hostname === "ep-still-voice-a74guk0q.ap-southeast-2.aws.neon.tech",
  "Use local PostgreSQL or the isolated Neon preview endpoint.");
const schema = "community_browser_" + randomUUID().replaceAll("-", "");
const scopedUrl = new URL(database.href);
if (!local) scopedUrl.searchParams.set("options", "-c search_path=" + schema);
const operator = postgres(database.href, { max: 1, ssl: local ? false : "require", onnotice: () => {} });
const fixture = postgres(scopedUrl.href, { max: 1, ssl: local ? false : "require", onnotice: () => {} });
const root = process.cwd();
const workspace = path.join(root, ".tools", schema);
const { chromium } = await import(pathToFileURL(path.resolve(
  process.env.COMMUNITY_VERIFY_PLAYWRIGHT || ".tools/browser/node_modules/playwright/index.mjs",
)));
const password = randomUUID();
const writer = { id: "writer", email: "writer@example.test", name: "Private Writer Name" };
const reader = { id: "reader", email: "reader@example.test", name: "Private Reader Name" };
const freeReader = { id: "free-reader", email: "free-reader@example.test", name: "Private Free Reader Name" };
const archiveId = "189e2686-add2-4dcf-8a06-2bee464d14ff";
const archiveReplyId = randomUUID();
const archiveTitle = "Historical community sample";
const archiveReply = "Public reply published before membership access.";
const moderator = { id: "moderator", email: "moderator@example.test", name: "Private Moderator Name" };
let server;
let browser;
let schemaCreated = false;

async function availablePort() {
  const socket = createServer();
  await new Promise((resolve, reject) => {
    socket.once("error", reject);
    socket.listen(0, "127.0.0.1", resolve);
  });
  const { port } = socket.address();
  await new Promise((resolve) => socket.close(resolve));
  return port;
}

async function seed() {
  if (local) {
    const [{ existing }] = await fixture`select count(*)::int as existing
      from information_schema.tables where table_schema = 'public'`;
    assert.equal(existing, 0, "Local browser testing needs an empty, disposable PostgreSQL database.");
  } else {
    await operator`create schema ${operator(schema)}`;
    schemaCreated = true;
  }
  assert.equal((await fixture`select current_schema() as name`)[0].name, local ? "public" : schema);
  await fixture`create table schema_migrations (id text primary key, applied_at timestamptz not null default now())`;
  for (const file of (await readdir("db/migrations")).filter((name) => name.endsWith(".sql")).sort()) {
    const source = await readFile(path.join("db/migrations", file), "utf8");
    await fixture.begin(async (tx) => {
      await tx.unsafe(source);
      await tx`insert into schema_migrations (id) values (${file.slice(0, -4)})`;
    });
  }
  const hash = bcrypt.hashSync(password, 4);
  for (const user of [writer, reader, freeReader, moderator]) {
    await fixture`insert into users (id, email, password_hash, name, email_verified)
      values (${user.id}, ${user.email}, ${hash}, ${user.name}, true)`;
  }
  await fixture`insert into entitlements (id, user_id, product_code, state, status, starts_at, provider, provider_order_id)
    values ('test-pro', ${writer.id}, 'all_state_pro_lifetime', 'ALL', 'active', now(), 'mock', 'test-pro')`;
  await fixture`insert into entitlements (id, user_id, product_code, state, status, starts_at, expires_at, provider, provider_order_id)
    values ('test-timed-pro', ${reader.id}, 'az_exam_pro_60d', 'AZ', 'active', now(), now() + interval '30 days', 'mock', 'test-timed-pro')`;
  await fixture`insert into community_posts (id,user_id,title,body,created_at)
    values (${archiveId}, ${moderator.id}, ${archiveTitle}, 'Public archive full body.', now() - interval '30 days')`;
  await fixture`insert into community_posts (id,user_id,parent_id,thread_id,depth,body,created_at)
    values (${archiveReplyId}, ${moderator.id}, ${archiveId}, ${archiveId}, 1, ${archiveReply}, now() - interval '30 days')`;
}

async function startApp() {
  // Use a disposable project copy so Next.js cannot change checked-out TypeScript configuration.
  await mkdir(workspace, { recursive: true });
  for (const name of ["app", "components", "data", "lib", "public", "package.json", "package-lock.json", "tsconfig.json", "next-env.d.ts", "next.config.ts", "middleware.ts"]) {
    await cp(path.join(root, name), path.join(workspace, name), { recursive: true });
  }
  await symlink(path.join(root, "node_modules"), path.join(workspace, "node_modules"), "junction");
  const port = await availablePort();
  const base = "http://127.0.0.1:" + port;
  server = spawn(process.execPath, [path.join(root, "node_modules", "next", "dist", "bin", "next"), "dev", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: workspace,
    windowsHide: true,
    env: {
      ...process.env,
      DATABASE_URL: scopedUrl.href,
      AUTH_SECRET: randomUUID() + randomUUID(),
      OPERATIONS_ADMIN_EMAILS: moderator.email,
      NEXT_DIST_DIR: ".next",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  });
  const ready = await new Promise((resolve) => {
    const timer = setTimeout(resolve, 30_000, false);
    server.stdout.on("data", (chunk) => {
      if (!chunk.toString().includes("Ready")) return;
      clearTimeout(timer);
      resolve(true);
    });
    // Drain child output without logging configuration or account data.
    server.stderr.resume();
    server.once("exit", () => { clearTimeout(timer); resolve(false); });
  });
  assert.ok(ready, "Isolated Next.js server did not start");
  return base;
}

async function signIn(page, user) {
  await page.locator('input[type="email"]').fill(user.email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

async function setupNickname(page, nickname) {
  await page.locator("#community-nickname").fill(nickname);
  await page.getByRole("button", { name: "Save nickname" }).click();
  await page.getByText("Change nickname (" + nickname + ")", { exact: true }).waitFor();
}

async function usingContext(viewport) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await context.route("https://**/*", (route) => route.abort());
  await context.addInitScript((accounts) => {
    for (const id of accounts) localStorage.setItem("notary-site-update:2026-11-18-announcements-and-exam-review:" + id, "seen");
  }, [writer.id, reader.id, freeReader.id, moderator.id]);
  return context;
}

try {
  await seed();
  const base = await startApp();
  const url = base + "/community-insights/";
  browser = await chromium.launch({ channel: "msedge", headless: true });
  const mobile = await usingContext({ width: 390, height: 844 });
  const page = await mobile.newPage();
  const title = "How do you schedule notary practice?";
  const body = "My first study session worked better with short intervals.";
  await page.goto(url);
  await page.getByRole("heading", { name: "Community Insights", exact: true }).waitFor();
  await page.getByRole("link", { name: "Community rules" }).waitFor();
  await page.getByLabel("Title (required)").fill(title);
  await page.getByLabel("Message (required)").fill(body);
  assert.equal(await page.getByRole("button", { name: "Post discussion" }).count(), 0);
  const upgrade = new URL(await page.getByRole("link", { name: "See 60-Day Pro" }).getAttribute("href"), base);
  assert.equal(upgrade.searchParams.get("return_to"), "/community-insights/#discussion-composer");
  await page.goto(base + "/login/?next=" + encodeURIComponent("/community-insights/#discussion-composer"));
  await signIn(page, writer);
  await page.waitForURL("**/community-insights/#discussion-composer");
  await page.waitForFunction((value) => document.querySelector('textarea[name="body"]')?.value === value, body);
  assert.equal(await page.getByLabel("Title (required)").inputValue(), title);
  assert.equal((await fixture`select count(*)::int as count from community_posts where body = ${body}`)[0].count, 0, "Login must not auto-publish.");
  if (process.env.COMMUNITY_VERIFY_NICKNAME_SCREENSHOT) {
    await page.locator(".community-member-panel").scrollIntoViewIfNeeded();
    await page.screenshot({ path: process.env.COMMUNITY_VERIFY_NICKNAME_SCREENSHOT });
  }
  await setupNickname(page, "StudyWriter");
  assert.equal(await page.getByLabel("Message (required)").inputValue(), body);
  await page.getByRole("button", { name: "Post discussion" }).click();
  await page.waitForURL(/\/community-insights\/\?discussion=/);
  await page.getByRole("heading", { name: title }).waitFor();
  const thread = page.url();
  const id = new URL(thread).searchParams.get("discussion");
  const guest = await usingContext({ width: 1440, height: 900 });
  const publicPage = await guest.newPage();
  const privateResponse = await publicPage.goto(thread);
  assert.match(privateResponse.headers()["cache-control"], /no-store|private/);
  const privateHtml = await privateResponse.text();
  assert.doesNotMatch(privateHtml, /My first study session/);
  assert.match(privateHtml, /content="noindex, follow"/);
  await publicPage.getByText("Open the full community with Pro or Lifetime Pro.").waitFor();
  const archiveThread = url + "?discussion=" + archiveId;
  await publicPage.goto(archiveThread);
  assert.equal(await publicPage.locator('link[rel="canonical"]').getAttribute("href"), "https://arizonanotaryprep.com/community-insights/?discussion=" + archiveId);
  await publicPage.getByRole("heading", { name: archiveTitle }).waitFor();
  await publicPage.getByText(archiveReply, { exact: true }).waitFor();
  assert.equal(await publicPage.getByRole("button", { name: "Post reply" }).count(), 0);
  const replyBody = "The practice questions helped me see which topics need work.";
  await publicPage.getByLabel("Message (required)").fill(replyBody);
  const replyUpgrade = new URL(await publicPage.getByRole("link", { name: "See 60-Day Pro" }).getAttribute("href"), base);
  assert.equal(replyUpgrade.searchParams.get("return_to"), "/community-insights/?discussion=" + archiveId + "#reply-composer");
  await publicPage.goto(base + "/login/?next=" + encodeURIComponent(archiveThread.replace(base, "") + "#reply-composer"));
  await signIn(publicPage, reader);
  await publicPage.waitForURL(/\/community-insights\/\?discussion=.*#reply-composer/);
  await publicPage.waitForFunction((value) => document.querySelector('textarea[name="body"]')?.value === value, replyBody);
  await setupNickname(publicPage, "FocusedReader");
  await publicPage.goto(thread);
  await publicPage.getByText(/StudyWriter ·/).waitFor();
  assert.doesNotMatch(await publicPage.locator("#community-discussions").innerText(), /Private Writer Name|writer@example/);
  await publicPage.getByLabel("Message (required)").fill(replyBody);
  await publicPage.getByRole("button", { name: "Post reply", exact: true }).click();
  await publicPage.locator(".community-post .community-message").filter({ hasText: replyBody }).waitFor();
  const [{ id: replyId }] = await fixture`select id::text from community_posts where thread_id = ${id}`;
  console.log("Mobile guest draft, real login return, nickname consent, new-user publishing, and reply draft passed.");

  await page.reload();
  const report = page.locator("#community-message-" + replyId + " details.community-report");
  await report.locator("summary").click();
  await report.getByLabel("Suspicious link or scam").check();
  const reportNote = "Fixture report note.";
  await report.getByLabel("Additional details (optional)").fill(reportNote);
  await report.getByRole("button", { name: "Send report" }).click();
  await report.getByRole("status").filter({ hasText: /report/i }).waitFor();
  await page.reload();
  await report.locator("summary").click();
  await report.getByLabel("Spam", { exact: true }).check();
  await report.getByRole("button", { name: "Send report" }).click();
  await report.getByRole("status").filter({ hasText: /report/i }).waitFor();
  assert.equal((await fixture`select count(*)::int as count from community_reports where post_id = ${replyId}`)[0].count, 1);
  const outsider = await usingContext({ width: 390, height: 844 });
  const reportingPage = await outsider.newPage();
  await reportingPage.goto(archiveThread);
  await reportingPage.locator("#community-message-" + archiveId + " > .row").getByRole("link", { name: "Report" }).click();
  await reportingPage.waitForURL("**/login/**");
  await signIn(reportingPage, freeReader);
  await reportingPage.waitForURL((value) => value.searchParams.get("report") === archiveId && value.hash === "#community-message-" + archiveId);
  const rootReport = reportingPage.locator("#community-message-" + archiveId + " > .row details.community-report");
  await rootReport.locator("summary").waitFor();
  assert.ok(await rootReport.evaluate((node) => node.open));
  await reportingPage.getByRole("button", { name: /open account menu/i }).waitFor();
  await rootReport.getByLabel("Other").check();
  if (process.env.COMMUNITY_VERIFY_SCREENSHOT) {
    await rootReport.scrollIntoViewIfNeeded();
    await reportingPage.screenshot({ path: process.env.COMMUNITY_VERIFY_SCREENSHOT });
  }
  if (process.env.COMMUNITY_VERIFY_DESKTOP_SCREENSHOT) {
    await publicPage.locator(".community-post").scrollIntoViewIfNeeded();
    await publicPage.screenshot({ path: process.env.COMMUNITY_VERIFY_DESKTOP_SCREENSHOT });
  }
  await rootReport.getByRole("button", { name: "Send report" }).click();
  await rootReport.getByRole("status").filter({ hasText: /report/i }).waitFor();
  assert.equal((await fixture`select count(*)::int as count from community_reports where post_id = ${archiveId}`)[0].count, 1);
  assert.doesNotMatch(await reportingPage.locator("#community-discussions").innerText(), /Fixture report note|writer@example/);
  const denied = await publicPage.goto(base + "/admin/community/");
  assert.equal(denied?.status(), 403, "Server denies the community dashboard to an ordinary account.");
  console.log("Mobile Report, login return target, private report notes, duplicate reports, and non-admin dashboard denial passed.");

  await page.goto(url);
  const shortLinkBody = "My study resources include https://bit.ly/test-fixture and http://192.0.2.1/example.";
  await page.getByLabel("Title (required)").fill("A resource to check");
  await page.getByLabel("Message (required)").fill(shortLinkBody);
  await page.getByRole("button", { name: "Post discussion" }).click();
  await page.waitForURL(/\/community-insights\/\?discussion=/);
  await page.locator(".community-post .community-message").filter({ hasText: shortLinkBody }).waitFor();
  const [shortLinkPost] = await fixture`
    select moderation_status from community_posts where user_id = ${writer.id} and body = ${shortLinkBody}
  `;
  assert.equal(shortLinkPost.moderation_status, "published", "A short link and an IP address URL publish directly.");

  const pendingId = randomUUID();
  const pendingBody = "This legacy message still awaits manual review. https://bit.ly/legacy-fixture";
  await fixture`
    insert into community_posts (id, user_id, title, body, moderation_status, created_at)
    values (${pendingId}, ${writer.id}, 'Legacy review fixture', ${pendingBody}, 'pending', now() - interval '1 day')
  `;
  await page.goto(url);
  await page.locator(".community-member-panel summary").filter({ hasText: /^Awaiting review/ }).waitFor();
  await page.locator(".community-member-panel summary").filter({ hasText: /^Awaiting review/ }).click();
  await page.locator(".community-member-panel p").filter({ hasText: pendingBody }).waitFor();
  const pendingUrl = url + "?discussion=" + pendingId;
  const publicPending = await outsider.request.get(pendingUrl);
  assert.ok(!(await publicPending.text()).includes(pendingBody));
  console.log("Short and IP links published directly. Legacy pending content remained author-only and off the public URL.");

  const admin = await usingContext({ width: 1400, height: 900 });
  const adminPage = await admin.newPage();
  const adminLogin = await admin.request.post(base + "/api/auth/login/", { data: { email: moderator.email, password } });
  assert.equal(adminLogin.status(), 200);
  async function moderate(postId, action, reason) {
    await adminPage.goto(base + "/admin/community/?post=" + postId);
    await adminPage.locator('select[name="action"]').selectOption(action);
    await adminPage.locator('textarea[name="reason"]').fill(reason);
    if (action === "restore") await adminPage.locator('input[name="confirm"]').check();
    await adminPage.getByRole("button", { name: "保存处理结果" }).click();
    await adminPage.getByText("操作已保存，并写入处理记录。", { exact: true }).waitFor();
    const [{ action: latest }] = await fixture`select action from community_moderation_log order by id desc limit 1`;
    assert.equal(latest, action);
  }
  await moderate(replyId, "hide", "Individually hide reply fixture.");
  await moderate(id, "hide", "Hide root fixture.");
  assert.doesNotMatch(await (await outsider.request.get(thread)).text(), /My first study session|practice questions helped/);
  await moderate(id, "restore", "Restore root fixture after manual review.");
  const publicRestored = await (await outsider.request.get(thread)).text();
  assert.doesNotMatch(publicRestored, /My first study session|practice questions helped/);
  const memberRestored = await (await mobile.request.get(thread)).text();
  assert.match(memberRestored, /My first study session/);
  assert.doesNotMatch(memberRestored, /practice questions helped/);
  await moderate(pendingId, "approve", "Reviewed the fixture link.");
  assert.ok((await (await outsider.request.get(pendingUrl)).text()).includes(pendingBody));
  await moderate(id, "warn", "Fixture moderation warning.");
  await moderate(id, "ban", "Fixture community restriction.");
  await page.goto(thread);
  await page.getByText(/Your community account is restricted/).waitFor();
  await page.getByText(/Moderation notices/).click();
  await page.getByText("Fixture moderation warning.", { exact: true }).waitFor();
  assert.equal(await page.locator("#community-message-" + id + " > .row").getByRole("button", { name: "Report" }).isDisabled(), true);
  assert.equal(await page.getByLabel("Message (required)").count(), 0);
  const profile = await (await mobile.request.get(base + "/api/auth/me/")).json();
  assert.equal(profile.user.lifetimePro, true);
  assert.equal((await mobile.request.get(base + "/api/daily-study/?state=AZ")).status(), 200);
  await moderate(id, "unban", "Fixture community restriction lifted.");
  await page.reload();
  await page.getByRole("button", { name: "Post reply", exact: true }).waitFor();
  console.log("Post and reply visibility, approve, audit, warning, ban/unban, lifetime entitlement and Daily Study passed.");

  const coolingDraft = "This draft should stay while the publishing window is full.";
  await page.getByLabel("Message (required)").fill(coolingDraft);
  await fixture.begin(async (tx) => {
    await tx`update community_posts set created_at = now() - interval '2 minutes' where user_id = ${writer.id}`;
    await tx`
      insert into community_posts (id, user_id, title, body, moderation_status, created_at)
      select gen_random_uuid(), ${writer.id}, 'Cooldown fixture ' || n,
        'Prior successful publication ' || n, 'published', now() - interval '5 seconds'
      from generate_series(1, 20) as n
    `;
  });
  await page.getByRole("button", { name: "Post reply", exact: true }).click();
  const cooldown = page.locator("#reply-composer [role='status']").filter({ hasText: /\b\d+ seconds?\b/i });
  await cooldown.waitFor();
  assert.equal(await page.getByLabel("Message (required)").inputValue(), coolingDraft);
  assert.equal((await fixture`select count(*)::int as count from community_posts where body = ${coolingDraft}`)[0].count, 0);
  if (process.env.COMMUNITY_VERIFY_COOLDOWN_SCREENSHOT) {
    await page.locator("#reply-composer").scrollIntoViewIfNeeded();
    await page.screenshot({ path: process.env.COMMUNITY_VERIFY_COOLDOWN_SCREENSHOT });
  }
  console.log("The next reply over 20 recent successes showed remaining seconds, kept the mobile draft, and created no row.");
} finally {
  if (browser) await browser.close();
  if (server?.pid) {
    if (process.platform === "win32") {
      const child = spawn("taskkill.exe", ["/pid", String(server.pid), "/t", "/f"], { windowsHide: true, stdio: "ignore" });
      await new Promise((resolve) => { child.once("exit", resolve); child.once("error", resolve); });
    } else server.kill();
  }
  await fixture.end({ timeout: 3 });
  try {
    if (schemaCreated) await operator`drop schema ${operator(schema)} cascade`;
  } finally {
    await operator.end({ timeout: 3 });
  }
  assert.ok(workspace.startsWith(path.resolve(".tools") + path.sep) && path.basename(workspace) === schema);
  await rm(workspace, { recursive: true, force: true, maxRetries: 3, retryDelay: 300 });
}
