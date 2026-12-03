# Reviews and community rendering follow-up

Release baseline `0a8b936143c77a25725fc05fdd5b1e035ecb6549` on `arizonanotaryprep.com`. The pre-release Google live tests on December 4 at 00:09 Shanghai time showed the community styling with 3 of 24 resources marked Other error. Reviews remained readable with reduced styling and 11 of 25 resources marked Other error, including two stylesheets. The file list differed from the previous inspection. [Reviews live test](https://search.google.com/search-console/inspect?resource_id=sc-domain%3Aarizonanotaryprep.com&id=zM_0vLcYQZDFCyyrTV25_A&alt_id=qYdPKP9_8qwyXKhrocISBg) · [Community live test](https://search.google.com/search-console/inspect?resource_id=sc-domain%3Aarizonanotaryprep.com&id=fNEp4uASMNz75hfMCff0CA&alt_id=PABNjzT4jcYTebsLkjmEqQ)

- Deliberately blocking stylesheets on the local release baseline expanded a workspace glyph to 374 CSS pixels on the 390-pixel reviews viewport. The SVG now has intrinsic 20 × 20 dimensions and its existing view box and decorative accessibility treatment. The focused browser regression covers mobile navigation keyboard focus, no JavaScript and no stylesheets on both public pages.
- The current published HTML and ordinary Edge responses showed available styles and scripts. A standalone Node client received Vercel HTTP 403. These observations give different clients different outcomes. Google’s Other error does not identify which request stage failed. Keep capture time, exact deployed URL, MIME, cache headers, Google screenshots, and firewall observations separate when diagnosing future failures.
- Core Web Vitals use explicit browser consent and the existing GA4 property, with scope limited to public document types. The same document can revise a metric after a later interaction. See the [field and validation guide](../performance-analytics.md).

Run the focused checks from the repository root.

- `node --experimental-strip-types scripts/web-vitals-verify.ts`
- `node scripts/web-vitals-browser-verify.mjs` against an isolated site with a test tag, using the environment variables documented in the script.
- `node scripts/public-render-fallback-verify.mjs` with `RENDER_TEST_BASE` and `QUESTION_SESSION_PLAYWRIGHT`.

Keep Google URL Inspection indexing status, live render, and index-request receipts separate. The deployed site should continue using its existing canonical URLs, sitemap and firewall settings.
