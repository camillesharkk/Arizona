import assert from "node:assert/strict";
import html from "next/dist/compiled/node-html-parser/index.js";
const { parse } = html;

const base = process.env.VERIFY_BASE_URL || "http://127.0.0.1:35381";
const canonicalOrigin = "https://arizonanotaryprep.com";
const application = "/montana/become-a-notary/";
const exam = "/montana/exam-guide/";
const paths = [
  [application, "How to Become a Notary in Montana", ["Check your eligibility", "First-time application checklist", "Renew an existing commission", "Prepare your stamp and journal"], exam],
  [exam, "Montana Notary Exam Guide", ["Official Montana notary exam", "Build a study plan", "Common mistakes and worked examples"], application],
];

const sitemap = await fetch(base + "/sitemap.xml").then(response => response.text());
const descriptions = new Set();
const headings = new Set();
for (const [path, heading, sections, alternate] of paths) {
  const response = await fetch(base + path, { redirect: "manual" });
  assert.equal(response.status, 200, path);
  assert.equal(response.url, base + path);
  const doc = parse(await response.text());
  const crumb = doc.querySelectorAll('script[type="application/ld+json"]').map(node => JSON.parse(node.rawText))
    .find(data => data["@type"] === "BreadcrumbList");
  doc.querySelectorAll("script, style, template").forEach(node => node.remove());
  assert.deepEqual(doc.querySelectorAll("main h1").map(node => node.text.trim()), [heading]);
  assert.match(doc.querySelector("title").text, new RegExp(heading));
  const description = doc.querySelector('meta[name="description"]')?.getAttribute("content");
  assert.ok(description && !descriptions.has(description));
  descriptions.add(description);
  const currentSections = doc.querySelectorAll("main h2").map(node => node.text.trim());
  for (const title of sections) assert.ok(currentSections.includes(title), `${path}: missing ${title}`);
  for (const title of currentSections) {
    assert.ok(!headings.has(title), `Repeated main section: ${title}`);
    headings.add(title);
  }
  const canonical = canonicalOrigin + path;
  assert.deepEqual(doc.querySelectorAll('link[rel="canonical"]').map(node => node.getAttribute("href")), [canonical]);
  assert.equal(doc.querySelector('meta[name="robots"]')?.getAttribute("content"), "index, follow");
  assert.doesNotMatch(response.headers.get("x-robots-tag") || "", /noindex/i);
  assert.ok(doc.querySelector(`main a[href="${alternate}"]`), "Both guides cross-link");
  assert.ok(doc.querySelector('main a[href="/montana/practice/?mode=quick"]'), "Quick 10 entry is available");
  assert.equal(doc.querySelectorAll("main nav[aria-label=Breadcrumb]").length, 1);
  assert.equal(crumb?.itemListElement.at(-1)?.name, heading);
  assert.equal(crumb?.itemListElement.at(-1)?.item, canonical);
  assert.equal(sitemap.split(`<loc>${canonical}</loc>`).length - 1, 1);
  console.log(path, heading, canonical, currentSections.join(" | "));
}
