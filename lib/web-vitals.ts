import type { MetricType } from "web-vitals";
import { paths } from "./paths.ts";
import { stateBySlug } from "./states.ts";
import { performanceAnalyticsConfigured, queueWebVitalsEvent, type WebVitalsEvent } from "./analytics.ts";
import { PERFORMANCE_PREFERENCE_CHANGED, PERFORMANCE_PREFERENCE_KEY, readPerformancePreference } from "./performance-preference.ts";

export function performancePageType(pathname: string) {
  const path = pathname.replace(/\/+$/, "") + "/";
  if (path === "/" || path === paths.home) return "home";
  if (path === "/reviews/") return "reviews";
  if (path === paths.community) return "community";
  if (path === paths.questions) return "questions";
  if (path === paths.practice || path === paths.practiceFree) return "practice";
  if (path === paths.study) return "study_guide";
  const [, slug, section, extra] = path.split("/");
  if (extra || stateBySlug(slug)?.status !== "available") return null;
  if (!section) return "home";
  if (section === "questions" || section === "practice") return section;
  return section === "study-guide" ? "study_guide" : null;
}

const navigationTypes = new Set(["navigate", "reload", "back-forward", "back-forward-cache", "prerender", "restore"]);

export function createVitalsReporter(
  context: () => Pick<WebVitalsEvent, "page_type" | "route_context"> | null,
  send: (event: WebVitalsEvent) => boolean,
) {
  const reported = new Map<string, { value: number; revision: number }>();
  return ({ name, id, value, navigationType }: MetricType) => {
    if (name !== "LCP" && name !== "INP" && name !== "CLS") return;
    if (!/^v6-\d+-\d+$/.test(id) || !Number.isFinite(value) || value < 0 || !navigationTypes.has(navigationType)) return;
    const page = context();
    if (!page) return;
    const key = `${name}:${id}`;
    const previous = reported.get(key);
    if (previous?.value === value) return;
    const revision = (previous?.revision ?? 0) + 1;
    if (send({
      ...page,
      metric_name: name,
      metric_id: id,
      metric_value: value,
      metric_unit: name === "CLS" ? "score" : "ms",
      metric_navigation: navigationType,
      metric_revision: revision,
      rum_version: "1-web-vitals-6_2_2",
    })) reported.set(key, { value, revision });
  };
}

let documentVisit: { landing: string; navigated: boolean; stopped: boolean } | null = null;

export function observeDocumentVitals(pathname: string) {
  if (documentVisit) {
    if (pathname !== documentVisit.landing) documentVisit.navigated = true;
    if (!performancePageType(pathname)) documentVisit.stopped = true;
    return;
  }

  const entry = performance.getEntriesByType("navigation")[0];
  const landing = entry ? new URL(entry.name).pathname : pathname;
  const pageType = performancePageType(landing);
  const visit = { landing, navigated: pathname !== landing, stopped: true };
  documentVisit = visit;
  if (!pageType || !performancePageType(pathname) || !performanceAnalyticsConfigured()) return;

  visit.stopped = false;
  function stopOnRevocation(event: Event) {
    if (event instanceof StorageEvent && event.key !== PERFORMANCE_PREFERENCE_KEY && event.key !== null) return;
    if (readPerformancePreference() !== "allow") visit.stopped = true;
  }
  window.addEventListener("storage", stopOnRevocation);
  window.addEventListener(PERFORMANCE_PREFERENCE_CHANGED, stopOnRevocation);
  const report = createVitalsReporter(() => {
    const path = window.location.pathname;
    if (path !== landing) visit.navigated = true;
    if (!performancePageType(path) || readPerformancePreference() !== "allow") visit.stopped = true;
    if (visit.stopped) return null;
    return { page_type: pageType, route_context: visit.navigated ? "after_client_navigation" : "document" };
  }, queueWebVitalsEvent);

  // Use the default hidden/final reports; a later hide can update a document metric.
  void import("web-vitals").then(({ onLCP, onINP, onCLS }) => {
    if (visit.stopped || readPerformancePreference() !== "allow") return;
    const options = { reportAllChanges: false, reportSoftNavs: false };
    onLCP(report, options);
    onINP(report, options);
    onCLS(report, options);
  }).catch(() => { /* Optional analytics never affects the page. */ });
}
