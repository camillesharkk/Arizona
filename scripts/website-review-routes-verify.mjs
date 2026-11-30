import assert from "node:assert/strict";
import { testLoader } from "./pack-test-utils.mjs";

const id = "bb5db084-2a67-4147-8bf6-c2ed3158db51";
const input = { id, nickname: "Study Buddy", rating: 1, text: "The explanations could be clearer.", consent: true, userId: "other-account" };
let session = null;
let limited = false;
let change = false;
let created = "created";
let lastActor = null;
const store = {
  create: async (actor, value) => {
    lastActor = actor;
    assert.equal(value.rating, 1);
    assert.equal(value.userId, undefined);
    return { status: created, id };
  },
  edit: async (actor) => { lastActor = actor; return change ? { hidden: false } : null; },
  delete: async (actor) => { lastActor = actor; return change; },
  moderate: async (actor) => { lastActor = actor; return true; },
};
const load = testLoader({
  "next/server": { NextResponse: Response },
  "next/cache": { revalidatePath: () => {} },
  "@/lib/session": { getSession: async () => session },
  "@/lib/durable-limit": {
    sameOrigin: (req) => req.headers.get("origin") === "https://review.invalid",
    durableLimit: async () => ({ ok: !limited, retryAfter: 60 }),
  },
  "@/lib/website-reviews-store": {
    websiteReviewsDatabaseConfigured: () => true, websiteReviewStore: () => store,
    getPublicWebsiteReviews: async () => ({
      reviews: [{
        source: "external_import", id, name: "Public Name", rating: 1, text: input.text, location: null, avatarUrl: null,
        createdAt: null, paraphrased: true, userId: "internal-only", email: "private@example.invalid",
      }],
      more: false, stats: { website: { count: 0, sum: 0, average: null } }, available: true,
    }),
  },
  "@/lib/operations/report-view": { operationsAccess: (email) => email === "admin@example.invalid" ? "ok" : "forbidden" },
}, { FormData });
const route = load("app/api/reviews/route.ts");
const listed = await route.GET(new Request("https://review.invalid/api/reviews/"));
assert.equal(listed.headers.get("cache-control"), "private, no-store");
const publicData = await listed.json();
assert.equal(publicData.reviews[0].sourceLabel, "Featured learner review");
assert.doesNotMatch(JSON.stringify(publicData), /external_import|internal-only|paraphrased|example\.invalid/);
function request(method, body = input, origin = "https://review.invalid") {
  return new Request("https://review.invalid/api/reviews/", { method, headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body) });
}
assert.equal((await route.POST(request("POST"))).status, 401);
session = { id: "actor", email: "student@example.invalid" };
assert.equal((await route.POST(request("POST", input, "https://bad-origin.invalid"))).status, 403);
assert.equal((await route.POST(request("POST", { ...input, consent: false }))).status, 400);
assert.equal((await route.POST(request("POST", { ...input, text: "x".repeat(20_000) }))).status, 413);
limited = true;
assert.equal((await route.POST(request("POST"))).status, 429);
limited = false;
assert.equal((await route.POST(request("POST"))).status, 201);
assert.equal(lastActor, "actor");
created = "replay";
assert.equal((await (await route.POST(request("POST"))).json()).newlyPublished, false);
created = "existing";
assert.equal((await route.POST(request("POST"))).status, 409);
assert.equal((await route.PATCH(request("PATCH"))).status, 404);
assert.equal((await route.DELETE(request("DELETE", { id }))).status, 404);
change = true;
assert.equal((await route.PATCH(request("PATCH"))).status, 200);
assert.equal((await route.DELETE(request("DELETE", { id }))).status, 200);

const { moderateWebsiteReview } = load("app/admin/reviews/actions.ts");
const form = new FormData();
for (const [name, value] of Object.entries({ id, action: "hide", category: "spam", reason: "Irrelevant sales promotion" })) form.set(name, value);
assert.equal((await moderateWebsiteReview(null, form)).ok, false);
session = { id: "admin", email: "admin@example.invalid" };
form.set("category", "low-rating");
assert.equal((await moderateWebsiteReview(null, form)).ok, false);
form.set("category", "spam");
assert.equal((await moderateWebsiteReview(null, form)).ok, true);
assert.equal(lastActor, "admin");

console.log("Website review request validation, auth, CSRF, rate limit, idempotency and admin authorization contracts passed.");
