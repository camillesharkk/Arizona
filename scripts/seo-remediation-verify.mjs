import assert from "node:assert/strict";
import { testLoader } from "./pack-test-utils.mjs";

const load = testLoader();
const rows = load("app/sitemap.ts").default();
const origin = "https://arizonanotaryprep.com";
const byUrl = new Map(rows.map(row => [row.url, row]));
assert.equal(rows.length, byUrl.size);
for (const { url, lastModified } of rows) {
  assert.equal(new URL(url).origin, origin);
  assert.equal(new URL(url).search, "");
  if (lastModified) assert.match(lastModified, /^\d{4}-\d{2}-\d{2}$/);
}
for (const path of ["/arizona/", "/arizona-notary-courses/", "/colorado/passing-score/", "/login/",
  "/register/", "/account/", "/daily-study/", "/wyoming/wrong-answers/"]) {
  assert.ok(!byUrl.has(origin + path), `Unexpected sitemap entry ${path}`);
}
for (const path of ["/", "/reviews/", "/arizona/become-a-notary/", "/colorado/become-a-notary/",
  "/colorado/exam-guide/", "/montana/exam-guide/", "/louisiana/exam-guide/"]) {
  assert.equal(byUrl.get(origin + path)?.lastModified, "2026-12-03", path);
}
const redirects = await load("next.config.ts").default.redirects();
assert.ok(redirects.some(rule => rule.source === "/arizona/" && rule.destination === "/arizona-notary-exam/" && rule.permanent));
assert.equal(byUrl.get(origin + "/arizona-notary-exam/")?.url, origin + "/arizona-notary-exam/");
console.log(`Remediation sitemap and Arizona redirect contracts passed for ${rows.length} URLs.`);
