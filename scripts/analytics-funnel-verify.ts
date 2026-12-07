/** Regression tests: no network, real analytics functions with browser boundary fixtures. */
import assert from "node:assert/strict";
import { test, beforeEach, afterEach } from "node:test";
import * as analytics from "../lib/analytics.ts";
import { reconcilePurchases } from "./analytics-reconcile.ts";
import { testLoader } from "./pack-test-utils.mjs";
import { lifetimeReturnTransaction, paddleCheckoutFallback, paddleSuccessUrl } from "../lib/billing/paddle-public.ts";
import { LIFETIME_PRO_PRODUCT_CODE } from "../lib/pro-products.ts";

const originalEnv = { ...process.env };
function storage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}
beforeEach(() => {
  Reflect.set(process.env, "NODE_ENV", "production");
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-TEST123";
  delete process.env.NEXT_PUBLIC_POSTHOG_KEY;
  delete process.env.NEXT_PUBLIC_ANALYTICS_DEBUG;
  delete process.env.NEXT_PUBLIC_PADDLE_ENV;
  Object.defineProperty(globalThis, "window", { configurable: true, value: {
    location: new URL("https://arizonanotaryprep.com/arizona-notary-practice-test/"),
    sessionStorage: storage(), localStorage: storage(),
  } });
  analytics.resetAnalyticsDedupe();
});
afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
  for (const key of Object.keys(process.env)) if (!(key in originalEnv)) delete process.env[key];
  Object.assign(process.env, originalEnv);
});
function commands() {
  return (window.dataLayer || []).map((command) => Array.from(command as ArrayLike<unknown>));
}
function events(name: string) {
  return commands().filter((command) => command[0] === "event" && command[1] === name)
    .map((command) => command[2] as Record<string, any>);
}

test("first page and product events survive a delayed Google script, configured once before events", () => {
  analytics.trackPageView("/arizona-notary-practice-test/");
  analytics.trackAnalyticsEvent("exam_start", { mode: "quick10" });
  assert.equal(events("page_view").length, 1, "initial page_view was dropped");
  assert.equal(events("exam_start").length, 1);
  assert.equal(commands()[0][0], "js");
  assert.equal(commands()[1][0], "config");
  assert.equal(commands().filter((row) => row[0] === "config").length, 1);
});

test("checkout timing retains two fast opens for different checkout attempts", () => {
  const first = { checkout_attempt_id: "attempt_1", checkout_result: "loaded", order_to_paddle_ready_ms: 500 };
  analytics.trackAnalyticsEvent("checkout_timing", first);
  analytics.trackAnalyticsEvent("checkout_timing", first);
  analytics.trackAnalyticsEvent("checkout_timing", { ...first, checkout_attempt_id: "attempt_2", order_to_paddle_ready_ms: 0 });
  assert.deepEqual(events("checkout_timing").map(event => event.order_to_paddle_ready_ms), [500, 0]);
});

test("checkout emits the standard ecommerce event with items, while preserving the old event", () => {
  assert.equal(typeof analytics.trackBeginCheckout, "function");
  analytics.trackBeginCheckout({ finalPriceCents: 1999, newcomerApplied: true }, "txn_test123");
  const event = events("begin_checkout")[0];
  assert.equal(event.value, 19.99);
  assert.equal(event.currency, "USD");
  assert.equal(event.items[0].item_id, "az_exam_pro_60d");
  assert.equal(event.items[0].price, 19.99);
  assert.equal(event.items[0].quantity, 1);
  assert.equal(events("checkout_start").length, 1);
});

test("purchase queues before Google is ready and reports a validated transaction only once", () => {
  const order = { transactionId: "txn_test123", valueCents: 1999 };
  assert.equal(analytics.trackPurchase(order), true);
  analytics.trackPurchase(order);
  assert.equal(events("purchase").length, 1);
  assert.equal(events("purchase")[0].transaction_id, "txn_test123");
  assert.equal(events("purchase")[0].items[0].price, 19.99);
  assert.equal(analytics.trackPurchase({ transactionId: "", valueCents: 1999 }), false);
  assert.equal(analytics.trackPurchase({ transactionId: "txn_bad", valueCents: NaN }), false);
});

test("disabled analytics never marks an unsent purchase as delivered", () => {
  delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  assert.equal(analytics.trackPurchase({ transactionId: "txn_test123", valueCents: 1999 }), false);
  assert.equal(analytics.hasRememberedPurchase("txn_test123", window.localStorage), false);
  assert.equal(commands().length, 0);
});

test("DebugView traffic is labelled internal across navigation; normal traffic is unlabelled", () => {
  window.location.href = "https://arizonanotaryprep.com/?analytics_debug=1";
  analytics.trackEvent("landing_view");
  window.location.href = "https://arizonanotaryprep.com/pricing/";
  analytics.trackEvent("pricing_view");
  assert.equal(events("landing_view")[0].debug_mode, true);
  assert.equal(events("pricing_view")[0].traffic_type, "internal");
  window.location.href = "https://arizonanotaryprep.com/?analytics_debug=0";
  analytics.trackEvent("landing_view");
  assert.equal(events("landing_view")[1].debug_mode, undefined);
  assert.equal(events("landing_view")[1].traffic_type, undefined);
});

test("upgrade source survives registration and pricing navigation", () => {
  assert.equal(typeof analytics.rememberUpgradeSource, "function");
  analytics.rememberUpgradeSource("exam_results");
  window.location.href = "https://arizonanotaryprep.com/register/";
  analytics.trackAnalyticsEvent("sign_up", { plan: "free" });
  assert.equal(events("sign_up")[0].upgrade_source, "exam_results");
  assert.equal(events("sign_up")[0].upgrade_page, "/arizona-notary-practice-test/");
});

test("distinct upgrade placements are not deduplicated as the same event", () => {
  analytics.trackAnalyticsEvent("upgrade_view", { entry_point: "header" });
  analytics.trackAnalyticsEvent("upgrade_view", { entry_point: "exam_results" });
  assert.equal(events("upgrade_view").length, 2);
});

test("public state page views and practice entries retain their state", () => {
  for (const [code, slug] of [["RI", "rhode-island"], ["TX", "texas"], ["CA", "california"]]) {
    window.location.href = `https://arizonanotaryprep.com/${slug}/`;
    analytics.trackPageView(window.location.pathname);
    assert.equal(events("page_view").at(-1)?.state, code);
    assert.equal(analytics.viewEventForPath(window.location.pathname), "landing_view");
    assert.equal(analytics.viewEventForPath(`/${slug}/practice/?mode=quick`), "practice_view");
    assert.equal(analytics.viewEventForPath(`/${slug}/resources/`), null);
  }
});

test("shared pages retain the saved state and direct state paths win", () => {
  Object.defineProperty(globalThis, "document", { configurable: true, value: { cookie: "np_state=TX" } });
  try {
    window.location.href = "https://arizonanotaryprep.com/login/";
    analytics.trackAnalyticsEvent("register_view");
    assert.equal(events("register_view")[0].state, "TX");
    window.location.href = "https://arizonanotaryprep.com/rhode-island/practice/";
    analytics.trackAnalyticsEvent("practice_view");
    assert.equal(events("practice_view")[0].state, "RI");
    document.cookie = "np_state=invalid";
    window.location.href = "https://arizonanotaryprep.com/account/";
    analytics.trackAnalyticsEvent("account_view");
    assert.equal(events("account_view")[0].state, "AZ");
  } finally {
    Reflect.deleteProperty(globalThis, "document");
  }
});

test("state-aware product views send once per destination through both transports", () => {
  const ga: Record<string, unknown>[] = [];
  const posthog: Record<string, unknown>[] = [];
  const transport = {
    ga: (_name: string, params: Record<string, unknown>) => { ga.push(params); },
    posthog: (_name: string, params: Record<string, unknown>) => { posthog.push(params); },
  };
  for (const slug of ["rhode-island", "texas"]) {
    window.location.href = `https://arizonanotaryprep.com/${slug}/practice/`;
    analytics.dispatchAnalyticsEvent("practice_view", undefined, transport);
    analytics.dispatchAnalyticsEvent("practice_view", undefined, transport);
  }
  assert.deepEqual(ga.map(event => event.state), ["RI", "TX"]);
  assert.deepEqual(posthog.map(event => event.state), ["RI", "TX"]);
});

test("pricing recognition covers supported state routes and excludes unrelated routes", () => {
  for (const route of ["/pricing", "/pricing/", "/lifetime/", "/rhode-island/pricing/", "/texas/pricing", "/california/pricing/"]) {
    assert.equal(analytics.isPricingPath(route), true, route);
  }
  for (const route of ["/not-a-state/pricing/", "/texas/pricing/details/", "/texas/practice/"]) {
    assert.equal(analytics.isPricingPath(route), false, route);
  }
});

test("explicit event attribution wins and cookie failures preserve path attribution", () => {
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    get() { throw new Error("cookies denied"); },
  });
  try {
    window.location.href = "https://arizonanotaryprep.com/texas/practice/";
    analytics.trackAnalyticsEvent("practice_view");
    analytics.trackAnalyticsEvent("exam_start", { state: "CT" });
    assert.equal(events("practice_view")[0].state, "TX");
    assert.equal(events("exam_start")[0].state, "CT");
  } finally {
    Reflect.deleteProperty(globalThis, "document");
  }
});

test("route views survive state navigation without double-counting the runner start switch", () => {
  let pathname = "/new-york/practice/";
  let search = "mode=quick&start=1&attempt=local-attempt";
  let index = 0;
  const refs = [{ current: null }, { current: null }];
  const captured: { name: string; params: Record<string, unknown> }[] = [];
  const pageViews: string[] = [];
  const load = testLoader({
    react: { useRef: () => refs[index++], useEffect: (effect: () => void) => effect() },
    "next/navigation": { usePathname: () => pathname, useSearchParams: () => new URLSearchParams(search) },
    "@/lib/analytics": {
      ...analytics,
      trackPageView: (key: string) => pageViews.push(key),
      trackAnalyticsEvent: (name: string, params: Record<string, unknown>) => captured.push({ name, params }),
    },
  });
  const { AnalyticsPageViews } = load("components/AnalyticsPageViews.tsx");
  const render = () => { index = 0; AnalyticsPageViews(); };
  render();
  search = "mode=quick&attempt=local-attempt";
  render();
  assert.equal(captured.length, 1);
  assert.equal(captured[0]?.name, "practice_view");
  assert.equal(captured[0]?.params.state, "NY");
  assert.equal(captured[0]?.params.mode, "quick10");
  assert.equal(captured[0]?.params.question_count, 10);
  assert.deepEqual(pageViews, ["/new-york/practice/?mode=quick10"]);
  pathname = "/california/pricing/";
  search = "";
  render();
  render();
  pathname = "/lifetime/";
  render();
  assert.deepEqual(captured.map((event) => event.name), ["practice_view", "pricing_view", "pricing_view"]);
  assert.equal(captured[2]?.params.product_code, LIFETIME_PRO_PRODUCT_CODE);
});

test("a failed return can recover only its pending transaction, never an older paid order", () => {
  assert.equal(typeof analytics.recoverPendingPurchase, "function");
  analytics.trackBeginCheckout({ finalPriceCents: 1999 }, "txn_pending");
  const old = { orderId: "old", providerOrderId: "txn_old", status: "paid", amountCents: 1999, entitlementId: "ent_old" };
  assert.equal(analytics.recoverPendingPurchase([old]), false);
  assert.equal(events("purchase").length, 0);
  const paid = { ...old, orderId: "new", providerOrderId: "txn_pending", entitlementId: "ent_new" };
  assert.equal(analytics.recoverPendingPurchase([old, paid]), true);
  assert.equal(events("purchase")[0].transaction_id, "txn_pending");
  assert.equal(events("entitlement_granted").length, 1);
  analytics.recoverPendingPurchase([paid]);
  assert.equal(events("purchase").length, 1);
});

test("blocked browser storage does not suppress the first purchase or duplicate it in this page", () => {
  Object.defineProperty(window, "localStorage", { get() { throw new Error("storage denied"); } });
  const order = { transactionId: "txn_private", valueCents: 2221 };
  assert.equal(analytics.trackPurchase(order), true);
  analytics.trackPurchase(order);
  assert.equal(events("purchase").length, 1);
});

test("purchase recovery waits for its entitlement without re-emitting the purchase", () => {
  analytics.trackBeginCheckout({ finalPriceCents: 1999 }, "txn_pending");
  const order = { orderId: "new", providerOrderId: "txn_pending", status: "paid", amountCents: 1999, entitlementId: null };
  assert.equal(analytics.recoverPendingPurchase([order]), false);
  assert.equal(events("purchase").length, 1);
  assert.equal(analytics.recoverPendingPurchase([{ ...order, entitlementId: "ent_new" }]), true);
  assert.equal(events("purchase").length, 1);
  assert.equal(events("entitlement_granted").length, 1);
});

test("Lifetime requires the exact paid product and an active Lifetime entitlement", () => {
  const productCode = "all_state_pro_lifetime";
  analytics.trackBeginCheckout({ finalPriceCents: 2999 }, "txn_lifetime", productCode);
  analytics.trackBeginCheckout({ finalPriceCents: 1999 }, "txn_timed");
  const paid = {
    providerOrderId: "txn_lifetime", productCode, status: "paid", amountCents: 2999,
    entitlementId: "ent_lifetime", entitlementActive: true,
  };
  assert.equal(events("begin_checkout")[0].items[0].item_id, productCode);
  assert.equal(analytics.pendingAnalyticsCheckout(productCode)?.transactionId, "txn_lifetime");
  assert.equal(analytics.recoverPendingPurchase([{ ...paid, productCode: "az_exam_pro_60d" }], true), false);
  assert.equal(analytics.recoverPendingPurchase([{ ...paid, providerOrderId: "txn_other" }], true), false);
  assert.equal(analytics.recoverPendingPurchase([{ ...paid, entitlementActive: false }], true), false);
  assert.equal(analytics.recoverPendingPurchase([paid], false), false);
  assert.equal(events("purchase").length, 0);
  assert.equal(analytics.recoverPendingPurchase([paid], true), true);
  assert.equal(events("purchase")[0].items[0].item_id, productCode);
  assert.equal(analytics.isLifetimePurchaseConfirmed(analytics.pendingAnalyticsCheckout(productCode), [paid], true), true);
  analytics.recoverPendingPurchase([paid], true);
  assert.equal(events("purchase").length, 1);
  assert.equal(events("entitlement_granted").length, 1);
  assert.equal(analytics.pendingAnalyticsCheckout()?.transactionId, "txn_timed");
});

test("sandbox checkout traffic is always internal", () => {
  process.env.NEXT_PUBLIC_PADDLE_ENV = "sandbox";
  analytics.trackEvent("pricing_view");
  assert.equal(events("pricing_view")[0].traffic_type, "internal");
});

test("Lifetime return without browser storage only confirms the current account's matching paid order", () => {
  const id = "txn_lifetimereturn";
  const returnUrl = new URL(paddleSuccessUrl("https://arizonanotaryprep.com", true, id));
  assert.equal(returnUrl.searchParams.get("plan"), "lifetime");
  const returned = lifetimeReturnTransaction(returnUrl.searchParams);
  assert.equal(returned, id);
  assert.equal(lifetimeReturnTransaction(new URLSearchParams("txn=unexpected")), null);
  assert.equal(new URL(paddleSuccessUrl(returnUrl.origin, false, id)).searchParams.has("txn"), false);
  const fallback = paddleCheckoutFallback("https://pay.example.com/", id, returnUrl.host, true);
  assert.equal(new URL(fallback!).searchParams.get("plan"), "lifetime");
  const order = {
    providerOrderId: id, productCode: "all_state_pro_lifetime", status: "paid", amountCents: 2999,
    entitlementId: "ent_lifetime", entitlementActive: true,
  };
  assert.equal(analytics.isLifetimePurchaseConfirmed({ transactionId: returned! }, [], true), false);
  assert.equal(analytics.isLifetimePurchaseConfirmed({ transactionId: returned! }, [{ ...order, status: "refunded" }], true), false);
  assert.equal(analytics.isLifetimePurchaseConfirmed({ transactionId: returned! }, [order], true), true);
});

test("reconciliation distinguishes unavailable GA data from zero and accepts legacy ids", () => {
  const orders = [
    { id: "order1", provider_order_id: "txn_one", entitlement_id: "ent1" },
    { id: "order2", provider_order_id: "txn_two", entitlement_id: null },
  ];
  assert.equal(reconcilePurchases(orders, ["txn_one", "txn_two"], null).gaMissing, null);
  const report = reconcilePurchases(orders, ["txn_one", "txn_two"], ["order1", "txn_unknown"]);
  assert.deepEqual(report.gaMissing, ["txn_two"]);
  assert.deepEqual(report.gaUnmatched, ["txn_unknown"]);
  assert.deepEqual(report.missingEntitlement, ["txn_two"]);
});

test('PostHog account identification retains the current state after login', async () => {
  const identified: Array<{ id: string; properties: Record<string, unknown> }> = [];
  process.env.NEXT_PUBLIC_POSTHOG_KEY = 'phc_local_state_identity_fixture';
  window.location.href = 'https://arizonanotaryprep.com/rhode-island/wrong-answers/';
  const load = testLoader({ 'posthog-js': { __esModule: true, default: {
    __loaded: true,
    identify: (id: string, properties: Record<string, unknown>) => identified.push({ id, properties }),
  } } }, { window, document: { cookie: '' } });
  const current = load('lib/analytics.ts');
  await current.syncAnalyticsIdentity({ id: '11111111-1111-4111-8111-111111111111', plan: 'free' });
  assert.equal(identified.length, 1);
  assert.equal(identified[0].properties.state, 'RI');
  window.location.href = 'https://arizonanotaryprep.com/texas/wrong-answers/';
  await current.syncAnalyticsIdentity({ id: '11111111-1111-4111-8111-111111111111', plan: 'pro' });
  assert.equal(identified[1].properties.state, 'TX');
});

test("Paddle callback stages distinguish loading, close, payment failure and completion", async () => {
  const { paddleCheckoutStage } = await import("../lib/billing/paddle-public.ts");
  assert.equal(paddleCheckoutStage("checkout.loaded", false, false), "checkout_open");
  assert.equal(paddleCheckoutStage("checkout.closed", true, false), "checkout_closed");
  assert.equal(paddleCheckoutStage("checkout.closed", true, true), null);
  assert.equal(paddleCheckoutStage("checkout.error", false, false), "checkout_load_failed");
  assert.equal(paddleCheckoutStage("checkout.error", true, false), "checkout_error");
  assert.equal(paddleCheckoutStage("checkout.payment.failed", true, false), "checkout_payment_failed");
  assert.equal(paddleCheckoutStage("checkout.payment.error", true, false), "checkout_payment_failed");
  assert.equal(paddleCheckoutStage("checkout.completed", true, false), null);
});
