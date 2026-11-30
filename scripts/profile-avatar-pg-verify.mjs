import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import postgres from "postgres";
import sharp from "sharp";
import { testLoader } from "./pack-test-utils.mjs";

const url = process.env.PROFILE_AVATAR_TEST_DATABASE_URL;
assert.ok(url, "Set PROFILE_AVATAR_TEST_DATABASE_URL to a local disposable PostgreSQL-compatible instance.");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname), "Run this test against a local database only.");
const sql = postgres(url, { max: 1, ssl: false, onnotice() {} });
const scope = `profile_avatar_test_${crypto.randomUUID().replaceAll("-", "")}`;
const objects = new Map();
const after = [];
const invalidated = [];
let session = null;
let offline = false;

process.env.DATABASE_URL = url;
delete process.env.AVATAR_BLOB_READ_WRITE_TOKEN;
const { NextResponse } = await import("next/server.js");
const load = testLoader({
  "@/lib/store/pg-store": { getPgSql: () => sql },
  "@/lib/session": { getSession: async () => session },
  "next/server": { NextResponse, after: (task) => after.push(task) },
  "next/cache": { revalidatePath: (path) => invalidated.push(path) },
  "@vercel/blob": {
    async put(path, bytes, options) {
      assert.equal(options.access, "private");
      assert.equal(options.contentType, "image/webp");
      if (offline) throw new Error("Simulated lost connection");
      objects.set(path, bytes);
    },
    async get(path) {
      return objects.has(path) ? { statusCode: 200, stream: new Blob([objects.get(path)]).stream() } : null;
    },
    async del(paths) { paths.forEach((path) => objects.delete(path)); },
  },
}, { Buffer });
const { GET, POST, DELETE } = load("app/api/account/avatar/route.ts");
const { GET: publicImage } = load("app/api/profile-avatars/[id]/route.ts");
const { cleanupProfileAvatars } = load("lib/profile-avatars.ts");
const migration = await readFile(new URL("../db/migrations/025_profile_avatars.sql", import.meta.url), "utf8");
const png = await sharp({ create: { width: 32, height: 48, channels: 3, background: "#28675c" } }).png().toBuffer();

function request(method, body, origin = "https://example.test") {
  return new Request("https://example.test/api/account/avatar/", {
    method, body, headers: { host: "example.test", origin, "Content-Type": "image/png", "x-user-id": "another-user" },
  });
}

function view(path) {
  const id = path.split("/").at(-2);
  return publicImage(new Request(`https://example.test${path}`), { params: Promise.resolve({ id }) });
}

async function drainCleanup() {
  for (const task of after.splice(0)) await task();
}

try {
  await sql`create schema ${sql(scope)}`;
  await sql`set search_path to ${sql(scope)}`;
  await sql`create table users (id text primary key, deleted_at timestamptz)`;
  await sql`create table community_profiles (user_id text primary key, nickname text)`;
  await sql`create table rate_buckets (bucket_key text primary key, hits integer, reset_at timestamptz)`;
  await sql`insert into users (id) values ('owner'), ('another-user')`;
  await sql`insert into community_profiles values ('owner', 'Public learner')`;
  assert.equal((await GET()).status, 401);
  assert.equal((await POST(request("POST", png))).status, 401);
  assert.equal((await DELETE(request("DELETE"))).status, 401);

  session = { id: "owner" };
  assert.deepEqual(await (await GET()).json(), { avatarUrl: null, nickname: "Public learner", enabled: false });
  await sql.begin((tx) => tx.unsafe(migration));
  assert.equal((await POST(request("POST", png))).status, 503);
  assert.equal((await POST(request("POST", png, "https://elsewhere.test"))).status, 403);
  process.env.AVATAR_BLOB_READ_WRITE_TOKEN = "test-only";
  assert.equal((await (await GET()).json()).enabled, true);
  assert.equal((await POST(request("POST", "<svg/>"))).status, 415);

  const created = await POST(request("POST", png));
  assert.equal(created.status, 200);
  const first = (await created.json()).avatarUrl;
  const viewed = await view(first);
  assert.equal(viewed.status, 200);
  assert.equal(viewed.headers.get("cache-control"), "private, no-store");
  assert.equal((await sql`select avatar_url from users where id = 'another-user'`)[0].avatar_url, null);

  offline = true;
  assert.equal((await POST(request("POST", png))).status, 503);
  assert.equal((await (await GET()).json()).avatarUrl, first);
  offline = false;
  const replacements = await Promise.all([POST(request("POST", png)), POST(request("POST", png))]);
  assert.ok(replacements.every((response) => response.status === 200));
  const [second, third] = await Promise.all(replacements.map(async (response) => (await response.json()).avatarUrl));
  const current = (await (await GET()).json()).avatarUrl;
  assert.ok([second, third].includes(current));
  assert.equal((await view(first)).status, 404);
  assert.equal((await view(second === current ? third : second)).status, 404);
  await drainCleanup();
  assert.equal(objects.size, 1);
  assert.equal((await view(current)).status, 200);

  session = { id: "another-user" };
  assert.equal((await DELETE(request("DELETE"))).status, 200);
  assert.equal((await view(current)).status, 200);
  session = { id: "owner" };
  assert.equal((await DELETE(request("DELETE"))).status, 200);
  assert.equal((await view(current)).status, 404);
  await drainCleanup();
  assert.equal(objects.size, 0);
  assert.ok(invalidated.includes("/reviews/"));

  const next = (await (await POST(request("POST", png))).json()).avatarUrl;
  assert.ok(next);
  assert.equal((await POST(request("POST", png))).status, 429);
  await sql`update users set deleted_at = now() where id = 'owner'`;
  assert.equal((await view(next)).status, 404);
  assert.equal((await sql`select avatar_url from users where id = 'owner'`)[0].avatar_url, null);
  await cleanupProfileAvatars();
  assert.equal(objects.size, 0);
} finally {
  try {
    await sql`set search_path to public`;
    await sql`drop schema if exists ${sql(scope)} cascade`;
  } finally {
    await sql.end();
  }
}

console.log("Profile avatar route and PostgreSQL migration covered auth, origin, ownership, limits, failed writes, concurrent replacement, deletion and cleanup.");
