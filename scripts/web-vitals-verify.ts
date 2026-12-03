import assert from "node:assert/strict";
import type { MetricType } from "web-vitals";
import { createVitalsReporter, performancePageType } from "../lib/web-vitals.ts";
import type { WebVitalsEvent } from "../lib/analytics.ts";

for (const [path, type] of [
  ["/", "home"], ["/reviews/", "reviews"], ["/community-insights/", "community"],
  ["/new-york/questions/", "questions"], ["/wyoming/practice/", "practice"],
  ["/north-carolina/study-guide/", "study_guide"], ["/reviews/person-123/", null],
  ["/account/billing/", null], ["/dashboard/", null], ["/arizona/questions/topic-123/", null],
  ["/unknown/questions/", null], ["/checkout/", null], ["/login/", null], ["/wrong-answers/", null],
  ["/daily-study/", null], ["/pricing/", null], ["/lifetime/", null], ["/invite-secret/", null],
  ["/new-york/wrong-answers/", null], ["/preview/new-york/", null],
] as const) assert.equal(performancePageType(path), type, path);

let context: Pick<WebVitalsEvent, "page_type" | "route_context"> | null = null;
const sent: WebVitalsEvent[] = [];
const report = createVitalsReporter(() => context, event => { sent.push(event); return true; });
const base = {
  id: "v6-1802345678765-1234567890123", name: "INP", value: 144,
  navigationType: "navigate" as const, rating: "good", entries: [], delta: 144, navigationId: 1,
  navigationURL: "https://arizonanotaryprep.com/reviews/?email=person%40example.com",
} satisfies MetricType;
report(base);
assert.equal(sent.length, 0, "No event before the consent and route gate opens");
context = { page_type: "reviews", route_context: "document" };
report(base);
report({ ...base, delta: 0 });
report({ ...base, value: -1 });
report({ ...base, navigationType: "soft-navigation" });
context = { page_type: "reviews", route_context: "after_client_navigation" };
report({ ...base, value: 128, delta: -16 });
report({ ...base, name: "CLS", value: 0.25, id: "v6-1802345678765-9876543210987", navigationType: "back-forward-cache" });
assert.deepEqual(sent, [
  { page_type: "reviews", route_context: "document", metric_name: "INP", metric_id: base.id, metric_value: 144, metric_unit: "ms", metric_navigation: "navigate", metric_revision: 1, rum_version: "1-web-vitals-6_2_2" },
  { page_type: "reviews", route_context: "after_client_navigation", metric_name: "INP", metric_id: base.id, metric_value: 128, metric_unit: "ms", metric_navigation: "navigate", metric_revision: 2, rum_version: "1-web-vitals-6_2_2" },
  { page_type: "reviews", route_context: "after_client_navigation", metric_name: "CLS", metric_id: "v6-1802345678765-9876543210987", metric_value: 0.25, metric_unit: "score", metric_navigation: "back-forward-cache", metric_revision: 1, rum_version: "1-web-vitals-6_2_2" },
]);
console.log("Web Vitals route, no-consent gate, raw units, ID dedupe, update, BFCache and privacy boundaries passed.");
