import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import postgres from "postgres";
import { testLoader } from "./pack-test-utils.mjs";

const url = process.env.WEBSITE_REVIEWS_TEST_DATABASE_URL;
assert.ok(url, "Set WEBSITE_REVIEWS_TEST_DATABASE_URL to a local disposable Postgres-compatible instance.");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname), "Run this test against a local database only.");
const sql = postgres(url, { max: 1, ssl: false, onnotice() {} });
const scope = `website_reviews_test_${randomUUID().replaceAll("-", "")}`;
const { websiteReviewStore } = testLoader({ "@/lib/store/pg-store": { getPgSql: () => sql } })("lib/website-reviews-store.ts");
const store = websiteReviewStore(sql);
const migration = await readFile(new URL("../db/migrations/024_website_reviews.sql", import.meta.url), "utf8");
const input = {
  id: randomUUID(), nickname: "Test Learner", rating: 1, text: "I would like clearer answer explanations.",
  state: "AZ", city: "Phoenix", includeAvatar: true,
};

try {
  await sql`create schema ${sql(scope)}`;
  await sql`set search_path to ${sql(scope)}`;
  await sql`create table users (id text primary key, deleted_at timestamptz)`;
  await sql`insert into users (id) values ('account-1'), ('account-2')`;
  await sql.begin((tx) => tx.unsafe(migration));
  await sql.begin((tx) => tx.unsafe(migration));

  const initial = await store.stats();
  assert.equal(initial.website.average, null);
  assert.equal(initial.imported.count, 8);
  assert.equal(initial.imported.sum, 34);
  assert.equal(initial.imported.average, 4.25);
  const home = await store.home();
  assert.deepEqual(Array.from(home.featured, (review) => review.rating), [5, 4, 3, 4, 5, 4, 5, 4]);
  assert.ok(home.featured.every((review) => review.createdAt === null));

  const results = await Promise.all([store.create("account-1", input), store.create("account-1", input)]);
  assert.deepEqual(results.map((result) => result.status).sort(), ["created", "replay"]);
  assert.equal((await store.create("account-1", { ...input, id: randomUUID() })).status, "existing");
  assert.equal((await store.create("account-1", { ...input, rating: 2 })).status, "existing");
  const listFilters = { stars: null, period: null, order: "newest", page: 1 };
  const publicSiteReview = async () => (await store.list(listFilters)).reviews.find((review) => review.id === input.id);
  assert.equal((await publicSiteReview()).rating, 1);
  assert.ok(!(await store.home()).featured.some((review) => review.id === input.id));
  assert.equal((await store.list(listFilters)).more, true);
  assert.equal((await store.list({ ...listFilters, page: 2 })).reviews.length, 1);
  assert.equal((await store.list({ ...listFilters, stars: 1, period: 30 })).reviews.length, 1);
  assert.equal((await store.list({ ...listFilters, stars: 5, period: 30 })).reviews.length, 0);
  assert.equal((await publicSiteReview()).avatarUrl, null, "Public reviews work before the avatar migration");
  await sql`alter table users add column avatar_url text`;
  await sql`update users set avatar_url = '/api/profile-avatars/public-test/' where id = 'account-1'`;
  assert.equal((await publicSiteReview()).avatarUrl, "/api/profile-avatars/public-test/");
  assert.equal(await store.edit("account-2", { ...input, rating: 3 }), null);
  assert.equal(await store.delete("account-2", input.id), false);
  assert.equal((await store.edit("account-1", { ...input, rating: 3, includeAvatar: false })).hidden, false);
  assert.equal((await store.stats()).website.average, 3);
  assert.equal((await publicSiteReview()).avatarUrl, null);
  assert.equal(await store.moderate("moderator", input.id, "hide", "Internal spam note"), true);
  assert.equal((await store.stats()).website.count, 0);
  assert.equal((await store.edit("account-1", { ...input, rating: 4 })).hidden, true);
  assert.equal((await store.stats()).website.count, 0);
  assert.equal(await store.moderate("moderator", input.id, "restore", "Restored after review"), true);
  assert.equal((await store.stats()).website.average, 4);
  assert.doesNotMatch(JSON.stringify(await store.home()), /Internal spam note|moderator|account-1/);
  assert.equal(await store.delete("account-1", input.id), true);
  assert.equal(await store.delete("account-1", input.id), true, "A repeated delete succeeds without writing new audit history");
  assert.equal((await store.stats()).website.count, 0);
  assert.equal((await store.create("account-1", input)).status, "unavailable", "A delayed replay does not republish a deleted review");
  const replacement = { ...input, id: randomUUID() };
  assert.equal((await store.create("account-1", replacement)).status, "created");
  await sql`update users set deleted_at = now() where id = 'account-1'`;
  assert.equal((await store.stats()).website.count, 0);
  assert.equal(await store.moderate("moderator", "lila-rose", "hide", "Imported reviewer request"), true);
  assert.equal((await store.stats()).imported.count, 7);
  assert.equal((await store.home()).featured.length, 7);
  assert.equal(await store.moderate("moderator", "lila-rose", "restore", "Reviewer renewed permission"), true);
  assert.equal((await store.stats()).imported.count, 8);
  assert.deepEqual(Array.from(await store.audit(), ({ action }) => action), ["restore", "hide", "delete", "restore", "hide"]);
  await assert.rejects(sql`delete from website_review_audit`, /append-only/);
} finally {
  try {
    await sql`set search_path to public`;
    await sql`drop schema if exists ${sql(scope)} cascade`;
  } finally {
    await sql.end();
  }
}

console.log("Website review SQL covered replay, filters, consented avatars, moderation audit, ownership, visibility and independent aggregates.");
