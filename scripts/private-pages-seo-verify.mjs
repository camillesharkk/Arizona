import assert from "node:assert/strict";

const base = process.env.SEO_TEST_BASE || "http://127.0.0.1:3238";
const targets = [
  ["/account/", 200, "/account/", "Account Settings"],
  ["/account/billing/", 200, "/account/billing/", "Billing & Access"],
  ["/account/delete/", 307, "/login/", "Sign in"],
  ["/account/referrals/", 200, "/account/referrals/", "Invite & Credits"],
  ["/arizona/account/", 308, "/account/", "Account Settings"],
  ["/arizona/wrong-answers/", 308, "/wrong-answers/", "Wrong-answer notebook"],
  ["/connecticut/daily-study/", 307, "/login/?next=%2Fconnecticut%2Fdaily-study%2F", "Sign in"],
  ["/daily-study/", 307, "/login/?next=%2Fdaily-study%2F", "Sign in"],
  ["/dashboard/", 200, "/dashboard/", "Dashboard"],
  ["/forgot-password/", 200, "/forgot-password/", "Forgot password"],
  ["/login/", 200, "/login/", "Sign in"],
  ["/louisiana/daily-study/", 307, "/login/?next=%2Flouisiana%2Fdaily-study%2F", "Sign in"],
  ["/new-york/daily-study/", 307, "/login/?next=%2Fnew-york%2Fdaily-study%2F", "Sign in"],
  ["/north-carolina/daily-study/", 307, "/login/?next=%2Fnorth-carolina%2Fdaily-study%2F", "Sign in"],
  ["/pennsylvania/daily-study/", 307, "/login/?next=%2Fpennsylvania%2Fdaily-study%2F", "Sign in"],
  ["/register/", 200, "/register/", "Create a free account"],
  ["/reset-password/", 200, "/reset-password/", "Reset password"],
  ["/verify-email/", 200, "/verify-email/", "Email verification"],
  ["/wrong-answers/", 200, "/wrong-answers/", "Wrong-answer notebook"],
];

const sitemapResponse = await fetch(new URL("/sitemap.xml", base));
assert.ok(sitemapResponse.ok, "Sitemap is available");
const sitemapXml = await sitemapResponse.text();
const sitemap = new Set([...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g)]
  .map(([, url]) => new URL(url).pathname));
const robotsResponse = await fetch(new URL("/robots.txt", base));
assert.ok(robotsResponse.ok, "Robots policy is available");
const robotsTxt = await robotsResponse.text();
for (const path of ["/account/", "/dashboard/"]) {
  assert.ok(robotsTxt.split(/\r?\n/).includes(`Disallow: ${path}`), `Robots protection for ${path}`);
}

const headOf = html => html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] || "";
const robotsIn = head => [...head.matchAll(/<meta name="robots" content="([^"]*)"/gi)].map(([, value]) => value);
const withoutScripts = html => html.replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
const headingIn = body => body.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]
  .replace(/<[^>]+>/g, "").replaceAll("&amp;", "&");

const failures = [];
for (const [path, status, finalPath, expectedHeading] of targets) {
  const first = await fetch(new URL(path, base), { redirect: "manual" });
  const firstHtml = await first.text();
  const firstHead = headOf(firstHtml);
  const firstMetaRobots = robotsIn(firstHead);
  const firstBody = withoutScripts(firstHtml);
  // The root study route's loading boundary can flush before Next emits its auth redirect.
  const streamedTarget = firstBody.match(/<meta id="__next-page-redirect" http-equiv="refresh" content="\d+;url=([^"]+)"/i)?.[1];
  const streamed = path === "/daily-study/" && first.status === 200 && streamedTarget === finalPath;
  const httpRedirect = first.status >= 300 && first.status < 400;
  const response = streamed ? await fetch(new URL(streamedTarget, base))
    : httpRedirect ? await fetch(new URL(path, base)) : first;
  const finalUrl = new URL(response.url);
  const actualFinal = finalUrl.pathname + finalUrl.search;
  const html = response === first ? firstHtml : await response.text();
  const head = headOf(html);
  const body = withoutScripts(html);
  const heading = headingIn(body);
  const metaRobots = robotsIn(head);
  const headerRobots = response.headers.get("x-robots-tag");
  const canonical = head.match(/<link rel="canonical" href="([^"]*)"/i)?.[1] || null;
  const title = head.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || null;
  const description = head.match(/<meta name="description" content="([^"]*)"/i)?.[1] || null;
  const inSitemap = sitemap.has(path) || sitemap.has(finalUrl.pathname);
  console.log(JSON.stringify({
    path, status: first.status, finalStatus: response.status, finalPath: actualFinal, heading,
    redirect: streamed ? "meta refresh" : httpRedirect ? "HTTP" : null,
    ...(streamed ? { firstHeading: headingIn(firstBody), firstMetaRobots } : {}),
    title, description, metaRobots, headerRobots, canonical, inSitemap,
  }));
  if ((!streamed && first.status !== status) || response.status !== 200 || actualFinal !== finalPath || heading !== expectedHeading) {
    failures.push(`${path} expected ${status} → 200 ${finalPath} with H1 "${expectedHeading}"`);
  }
  if (streamed && (firstMetaRobots.length !== 1 || firstMetaRobots[0] !== "noindex, follow")) {
    failures.push(`${path} expected noindex, follow on the streaming redirect shell`);
  }
  if (metaRobots.length !== 1 || metaRobots[0] !== "noindex, follow") {
    failures.push(`${path} expected one noindex, follow meta tag in the final document head`);
  }
  const canonicalUrl = canonical && new URL(canonical);
  if ((path !== "/verify-email/" && !canonicalUrl) ||
      (canonicalUrl && (canonicalUrl.pathname !== finalUrl.pathname || canonicalUrl.search || canonicalUrl.hash))) {
    failures.push(`${path} expected the final path's query-free canonical`);
  }
  if (inSitemap) failures.push(`${path} and its landing path must be absent from the sitemap`);
  if (path === "/account/billing/" && !body.includes("No purchases on this account yet.")) {
    failures.push(`${path} expected the normal empty purchase history`);
  }
}
for (const path of ["/api/account/devices/", "/api/billing/access/", "/api/referrals/me/", "/api/daily-study/", "/api/progress/"]) {
  const response = await fetch(new URL(path, base), { redirect: "manual" });
  if (response.status !== 401) failures.push(`${path} must reject an anonymous data request`);
}
assert.deepEqual(failures, []);
console.log(`Verified noindex, sitemap exclusion and guest routing for ${targets.length} private URLs.`);
