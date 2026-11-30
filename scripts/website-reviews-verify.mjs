import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { testLoader } from "./pack-test-utils.mjs";

const load = testLoader();
const { validateReview, reviewFilters, featuredReviewSnapshot } = load("lib/website-review-model.ts");
const { parseReviewDraft, reviewDraftLifetime } = load("lib/website-review-draft.ts");
const id = "bb5db084-2a67-4147-8bf6-c2ed3158db51";
const input = {
  id, nickname: "Study Buddy", rating: 1, text: "The wording could be clearer. <b>My input stays text.</b>",
  state: "AZ", city: "Phoenix", includeAvatar: true, consent: true,
};
assert.equal(validateReview(input).value.rating, 1);
assert.equal(validateReview(input).value.text, input.text);
assert.equal(validateReview({ ...input, rating: 0 }).errors.rating, "Choose a rating from 1 to 5 stars.");
assert.ok(validateReview({ ...input, consent: false }).errors.consent);
assert.ok(validateReview({ ...input, nickname: "me@example.invalid" }).errors.nickname);
assert.ok(validateReview({ ...input, text: "Short" }).errors.text);
assert.ok(validateReview({ ...input, state: "XX" }).errors.state);
assert.equal(validateReview({ ...input, city: "", state: "" }).value.city, null);

const featured = featuredReviewSnapshot();
assert.deepEqual(Array.from(featured, (review) => review.rating), [5, 4, 3, 4, 5, 4, 5, 4]);
assert.equal(featured.reduce((sum, review) => sum + review.rating, 0) / featured.length, 4.25);
assert.ok(featured.every((review) => review.createdAt === null && review.source === "external_import"));
const sql = readFileSync(new URL("../db/migrations/024_website_reviews.sql", import.meta.url), "utf8");
for (const review of featured) {
  assert.ok(sql.includes(review.avatarUrl));
  assert.ok(sql.includes(review.text.replaceAll("'", "''")));
}
assert.equal(reviewFilters({ stars: "1", period: "30", order: "oldest", page: "2" }).page, 2);
assert.equal(reviewFilters({ stars: "9", period: "-5", order: "wrong", page: "1e8" }).stars, null);
assert.equal(reviewFilters({ stars: "9", period: "-5", order: "wrong", page: "1e8" }).page, 1);

const now = Date.now();
const guest = JSON.stringify({ ...input, owner: null, target: null, transfer: id, expires: now + 1000 });
assert.equal(parseReviewDraft(guest, "account-a", null, id, now).rating, 1);
assert.equal(parseReviewDraft(guest, "account-a", null, "another-token", now), null);
assert.equal(parseReviewDraft(guest, "account-a", null, null, now), null);
const own = JSON.stringify({ ...input, owner: "account-a", target: id, transfer: null, expires: now + reviewDraftLifetime });
assert.equal(parseReviewDraft(own, "account-a", id, null, now).consent, false);
assert.equal(parseReviewDraft(own, "account-b", id, null, now), null);
assert.equal(parseReviewDraft(own, "account-a", null, null, now), null);
assert.equal(parseReviewDraft(own, "account-a", id, null, now + reviewDraftLifetime + 1), null);

console.log("Website review validation, import manifest, filters and browser draft scoping passed.");
