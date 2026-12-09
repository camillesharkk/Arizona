import assert from "node:assert/strict";
import { testLoader } from "./pack-test-utils.mjs";

const base = process.env.REKA_TEST_BASE || "http://localhost:3544";
const canonical = "https://www.rekaexam.com";
const load = testLoader();
const { canadaDroneExam: exam, notaryExamId, isCanadaDronePath } = load("lib/learning-projects.ts");
const { pathState, resolveState } = load("lib/site-state.ts");
const { droneModules } = load("data/canada-drone-content.ts");
assert.equal(notaryExamId("CA"), "us-notary-ca");
assert.equal(pathState("/california/practice/"), "CA");
assert.equal(pathState(exam.paths.practice), null);
assert.equal(resolveState(exam.paths.practice, "CA"), null);
assert.ok(isCanadaDronePath(exam.paths.practice));
assert.equal(new Set(droneModules.map(module => module.id)).size, 8);

const ignored = [exam.paths.pricing, exam.paths.progress, exam.paths.review, exam.paths.daily, exam.paths.community, exam.paths.mock];
const sitemap = await (await fetch(base + "/sitemap.xml")).text();
const routes = [
  ["/", "Get exam-ready with Reka."],
  ["/us/notary/", "Notary Practice Tests by State"],
  ["/canada/drone/", "Canada drone pilot study"],
  [exam.paths.home, "Level 1 Complex drone exam prep"],
  [exam.paths.requirements, "Level 1 Complex requirements"],
  [exam.paths.guide, "Level 1 Complex study guide"],
  [exam.paths.cards, "Level 1 Complex study cards"],
  [exam.paths.resources, "Official Level 1 Complex resources"],
  [exam.paths.pricing, "Level 1 Complex full-access plan"],
  [exam.paths.practice, "Quick 10"],
  [exam.paths.progress, "Level 1 Complex progress"],
  [exam.paths.review, "Level 1 Complex wrong answers"],
  [exam.paths.daily, "Level 1 Complex daily study"],
  [exam.paths.community, "Level 1 Complex Community Insights"],
  [exam.paths.mock, "Level 1 Complex mock exam"],
  ...droneModules.map(module => [exam.paths.guide + module.id + "/", module.title]),
  ["/arizona-notary-practice-test/", "Arizona Notary Practice Test"],
  ["/california/practice/", "California Notary Practice Test"],
];
for (const [path, label] of routes) {
  const response = await fetch(base + path, { redirect: "manual" });
  assert.equal(response.status, 200, path);
  const html = await response.text();
  const visible = html.replaceAll(/<[^>]*>/g, " ").replaceAll(/\s+/g, " ");
  assert.ok(visible.includes(label) || html.includes(label), path + " visible heading");
  assert.equal([...html.matchAll(/<link\b(?=[^>]*\brel="canonical")[^>]*\bhref="([^"]+)"/g)].map(match => match[1]).join(""), canonical + path, path);
  assert.equal(sitemap.includes("<loc>" + canonical + path + "</loc>"), !ignored.includes(path), path + " sitemap");
  if (ignored.includes(path)) assert.match(html, /<meta name="robots" content="noindex/, path + " noindex");
  if (path === "/") {
    assert.match(html, /<title>Reka \| Exam Practice &amp; Study Tools<\/title>/);
    assert.ok(html.includes("Explore US notary exams and Canada drone exam preparation."));
    assert.ok(html.includes("/images/brand/reka-home-share.png"));
    assert.ok(html.includes("/arizona-notary-practice-test/?mode=quick&amp;start=1"));
    assert.match(visible, /US Notary Exams/);
    assert.ok(html.includes('href="/us/notary/"'));
    assert.match(visible, /Arizona Quick 10/);
    assert.match(visible, /Canada Drone Exams/);
    for (const id of ["state-selection", "plans", "community", "faq"]) assert.ok(html.includes(`id="${id}"`), id);
    assert.ok(html.includes(`href="${exam.paths.home}"`), "Canada home link in server HTML");
    assert.ok(!html.includes('id="canada-project-heading"'), "No duplicate Canada promo card");
    assert.ok(html.indexOf('id="state-selection"') < html.indexOf('id="plans"'));
  }
  if (path === exam.paths.pricing) {
    assert.match(visible, /CAD \$39\.90/);
    assert.match(visible, /90 days of continuous access/);
    assert.match(visible, /no automatic renewal/);
    assert.match(html, /noindex/);
    assert.doesNotMatch(visible, /Buy now|Open checkout/i);
  }
}
for (const path of ["/practice/az-notary", "/practice/az-notary/"]) {
  const response = await fetch(base + path + "?utm_source=legacy_test", { redirect:"manual" });
  assert.equal(response.status, 308);
  assert.equal(response.headers.get("location"), "/arizona-notary-practice-test/?utm_source=legacy_test");
}
console.log(`Verified ${routes.length} public routes, Canadian release boundary and legacy Arizona redirects.`);
