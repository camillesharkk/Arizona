import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { testLoader } from "./pack-test-utils.mjs";

let store;
let session = null;
let sessionLookupFailed = false;
let resumeAccountRead;
let accountReadStatus = 200;
let accountReadCalls = 0;
const billingCalls = { release: 0, refundRequests: 0, eligibility: 0, listOrders: 0 };
const load = testLoader({
  "next/server": { NextResponse: { json: Response.json } },
  "@/lib/session": { getSession: async () => session, getSessionAccount: async () => {
    if (sessionLookupFailed) throw new Error("test store unavailable");
    return session ? { session, account: await store.getUserById(session.id) } : null;
  } },
  "@/lib/store": { getStore: async () => store },
  "@/lib/commerce": { getCommerceRepo: async () => ({ listOrders: async () => { billingCalls.listOrders++; return [{ id: "order", providerOrderId: "txn_paid", entitlementId: null, productCode: "az_exam_pro_60d", status: "paid", amountCents: 1999 }]; }, listRefundRequests: async () => { billingCalls.refundRequests++; return []; } }) },
  "@/lib/commerce/service": { releaseMatureRewards: async () => { billingCalls.release++; }, refundEligibility: async () => { billingCalls.eligibility++; return { eligible: false }; } },
  "@/lib/profile-avatars": { getProfileAvatar: async () => null },
}, { DOMException, fetch: async () => {
  accountReadCalls += 1;
  if (accountReadStatus === -1) return new Promise(resolve => { resumeAccountRead = resolve; });
  return Response.json(accountReadStatus === 200 ? { user: null } : { error: "Try again" }, { status: accountReadStatus });
} });
store = load("lib/store/memory-store.ts").createMemoryStore();
const rights = load("lib/entitlements.ts");
const account = load("lib/account-pro.ts");
const stateRights = load("lib/state-pro.ts");
const { LIVE_STATES: states } = load("lib/ca-site.ts");
const now = new Date();
const active = {
  id: "active", userId: "isolated", state: "ALL", productCode: "az_exam_pro_60d",
  provider: "mock", providerOrderId: "active", status: "active",
  startsAt: new Date(now.getTime() - 86400000).toISOString(),
  expiresAt: new Date(now.getTime() + 86400000).toISOString(),
};

for (const state of states) {
  assert.equal(stateRights.stateProCovers([active], state, now), true, `${state} accepts existing global Pro`);
  for (const patch of [
    { expiresAt: new Date(now.getTime() - 1).toISOString() },
    { startsAt: new Date(now.getTime() + 1).toISOString() },
    { status: "refunded" }, { status: "revoked" }, { productCode: "unrelated_product" },
  ]) {
    assert.equal(stateRights.stateProCovers([{ ...active, ...patch }], state, now), false, `${state} denies inactive or unrelated rights`);
  }
}

for (const [source, product] of [["CT", "az_exam_pro_60d"], ["IN", "in_exam_pro_60d"], ["NC", "nc_exam_pro_60d"]]) {
  const row = { ...active, state: source, productCode: product };
  for (const state of states) assert.equal(stateRights.stateProCovers([row], state, now), true, `${source} legacy grant covers ${state}`);
  assert.ok(account.accountProCovers([row], now));
}

const user = await store.createUser({ email: `${randomUUID()}@example.invalid`, passwordHash: "isolated", name: null });
const grants = [];
for (const source of ["CT", "NC", "IN"]) {
  const orderId = randomUUID();
  const receipt = await rights.grantStatePro60d({ userId: user.id, state: source, provider: "mock", providerOrderId: orderId });
  assert.equal(receipt.entitlement.state, "ALL");
  assert.equal(receipt.entitlement.productCode, "az_exam_pro_60d");
  grants.push(receipt.entitlement);
  const repeated = await rights.grantStatePro60d({ userId: user.id, state: "AZ", provider: "mock", providerOrderId: orderId });
  assert.equal(repeated.duplicate, true);
}
assert.equal(Math.round((Date.parse(grants[2].expiresAt) - Date.parse(grants[0].startsAt)) / 86400000), 180);
for (const state of states) assert.equal(await rights.hasStatePro(user.id, state), true);
console.log(`${states.length}-state global Pro, legacy grants, inactive boundaries, one shared product, renewal stacking and retry idempotency passed`);

const deletedUser = await store.createUser({ email: `${randomUUID()}@example.invalid`, passwordHash: "isolated", name: null });
await store.updateUser(deletedUser.id, { deletedAt: now.toISOString(), planStatus: "deleted" });
for (const productCode of ["all_state_pro_lifetime", "az_exam_pro_60d"]) {
  const opts = { userId: deletedUser.id, provider: "paddle", providerOrderId: randomUUID(), productCode };
  const late = await rights.grantSitePro(opts);
  assert.equal(late.entitlement.status, "revoked");
  assert.equal(late.entitlement.state, "ALL");
  assert.equal((await rights.grantSitePro(opts)).entitlement.id, late.entitlement.id);
  assert.equal(await rights.hasArizonaPro(deletedUser.id), false);
  await rights.refundArizonaOrder(deletedUser.id, opts.provider, opts.providerOrderId);
  assert.equal((await store.getEntitlementByProviderOrder(opts.provider, opts.providerOrderId)).status, "refunded");
}
const cache = await store.getUserById(deletedUser.id);
assert.equal(cache.plan, "free");
assert.equal(cache.planStatus, "deleted");
assert.equal(cache.planExpiresAt, null);
console.log("Late Lifetime and 60-day grants and refunds preserve the deleted account's plan cache");

const authRead = load("app/api/auth/me/route.ts").GET;
const readBilling = load("app/api/billing/access/route.ts").GET;
const billingRead = (query = "") => readBilling(new Request("http://localhost/api/billing/access/" + query));
assert.equal(await (await authRead()).json().then(data => data.user), null);
assert.equal((await billingRead()).status, 401);

for (const kind of ["free", "timed", "lifetime", "expired"]) {
  const member = await store.createUser({ email: `member-${kind}-${randomUUID()}@example.invalid`, passwordHash: "isolated", name: null });
  session = { id: member.id };
  let expiry = null;
  if (kind !== "free") {
    expiry = kind === "lifetime" ? null : new Date(now.getTime() + (kind === "expired" ? -1 : 59) * 86400000).toISOString();
    await store.insertEntitlement({
      userId: member.id,
      provider: "mock",
      providerOrderId: randomUUID(),
      productCode: kind === "lifetime" ? "all_state_pro_lifetime" : "az_exam_pro_60d",
      state: "ALL",
      status: "active",
      startsAt: new Date(now.getTime() - (kind === "expired" ? 61 : 1) * 86400000).toISOString(),
      expiresAt: expiry,
      providerCustomerId: null,
    });
  }
  const paid = kind === "timed" || kind === "lifetime";
  if (kind !== "free") await store.updatePlanCache(member.id, {
    plan: paid ? "free" : "pro",
    planStatus: paid ? "expired" : "active",
    planExpiresAt: null,
  });
  const auth = await (await authRead()).json();
  for (const preference of ["emailDaily", "emailWeekly", "emailExam", "examDate"]) {
    assert.equal(auth.user[preference], member[preference]);
  }
  const billing = await (await billingRead()).json();
  assert.equal(billing.orders[0].orderId, "order");
  assert.ok(Array.isArray(billing.refundRequests));
  const prior = { ...billingCalls };
  const briefResponse = await billingRead("?summary=1");
  assert.equal(briefResponse.headers.get("Cache-Control"), "private, no-store");
  const brief = await briefResponse.json();
  assert.deepEqual(brief.orders, [{ providerOrderId: "txn_paid", entitlementId: null, entitlementActive: false, productCode: "az_exam_pro_60d", status: "paid", amountCents: 1999 }]);
  assert.equal(brief.accountId, member.id);
  assert.equal(brief.arizonaPro, paid);
  assert.equal(brief.lifetimePro, kind === "lifetime");
  assert.deepEqual(billingCalls, { ...prior, listOrders: prior.listOrders + 1 }, "Checkout polling must not sweep rewards or calculate refunds");
  for (const flag of ["arizonaPro", "californiaPro", "hawaiiPro"]) {
    assert.equal(auth.user[flag], paid, `auth ${kind} ${flag}`);
    assert.equal(billing[flag], paid, `billing ${kind} ${flag}`);
  }
  assert.equal(auth.user.lifetimePro, kind === "lifetime");
  assert.equal(billing.lifetimePro, kind === "lifetime");
  assert.equal(auth.user.planStatus, paid ? "active" : kind === "expired" ? "expired" : "active");
  for (const item of ["planExpiresAt", "californiaPlanExpiresAt", "hawaiiPlanExpiresAt"]) {
    assert.equal(billing[item], paid ? expiry : null, `billing ${kind} ${item}`);
  }
  for (const state of states) assert.equal(await rights.hasStatePro(member.id, state), paid);
}

sessionLookupFailed = true;
const unavailable = await authRead();
assert.equal(unavailable.status, 503);
assert.equal(unavailable.headers.get("Cache-Control"), "private, no-store");
assert.equal((await unavailable.json()).user, undefined, "A temporary failure must not look signed out");
sessionLookupFailed = false;
assert.equal((await (await authRead()).json()).user.id, session.id);

assert.equal(stateRights.clientStatePro({ lifetimePro: true }, "AZ"), true);
const accountClient = load("lib/client-account.ts");
accountReadStatus = 503;
await assert.rejects(accountClient.fetchAccount(), /account/i);
accountReadStatus = 200;
assert.equal((await (await accountClient.fetchAccount()).json()).user, null);
assert.equal(accountReadCalls, 2);
accountReadStatus = -1;
const previousAccount = accountClient.fetchAccount();
accountClient.invalidateAccountRead();
accountReadStatus = 200;
const currentAccount = accountClient.fetchAccount();
resumeAccountRead(Response.json({ user: { id: "old-account" } }));
await assert.rejects(previousAccount, error => error.name === "AbortError");
assert.equal((await (await currentAccount).json()).user, null);
console.log("Guest, free, timed, Lifetime, expired, shared billing expiry, and explicit failed account read passed");

session = { id: user.id };
const listEntitlements = store.listEntitlements;
let dailyEntitlementReads = 0;
store.listEntitlements = async id => { dailyEntitlementReads++; return listEntitlements(id); };
const dailyStudy = load("app/api/daily-study/route.ts");
const dailyUrl = "http://localhost/api/daily-study/?state=CA";
const daily = await dailyStudy.GET(new Request(dailyUrl));
assert.equal(daily.status, 200);
const plan = await daily.json();
assert.equal(plan.accountId, user.id);
assert.equal(dailyEntitlementReads, 1, "Opening Daily Study must reuse authorization within the request");
const reportVisibility = (accountId) => dailyStudy.POST(new Request(dailyUrl, { method: "POST", body: JSON.stringify({ accountId, action: "visible", seconds: 7, attemptId: randomUUID() }) }));
assert.equal((await reportVisibility("other")).status, 409);
assert.deepEqual(await (await reportVisibility(user.id)).json(), { ok: true });
assert.equal(dailyEntitlementReads, 3, "Visibility must not reload the whole plan after recording time");
console.log("Daily Study uses one entitlement lookup, preserves authorization and returns compact visibility receipts");
