import "server-only";
import { randomUUID } from "node:crypto";
import { del, get, put } from "@vercel/blob";
import { avatarObjectKey, profileAvatarUrl } from "@/lib/avatar-format";
import { getPgSql } from "@/lib/store/pg-store";

function storageToken() {
  return process.env.AVATAR_BLOB_READ_WRITE_TOKEN?.trim() || null;
}

function postgresConfigured() {
  return Boolean(process.env.DATABASE_URL?.startsWith("postgres"));
}

export async function getProfileAvatar(userId: string) {
  const disabled = { avatarUrl: null, nickname: null, enabled: false };
  if (!postgresConfigured()) return disabled;

  const sql = getPgSql();
  const [row] = await sql<{ avatar_url: string | null; nickname: string | null; ready: boolean }[]>`
    select to_jsonb(u)->>'avatar_url' as avatar_url, profile.nickname,
      to_regclass('profile_avatar_cleanup') is not null as ready
    from users u left join community_profiles profile on profile.user_id = u.id
    where u.id = ${userId} and u.deleted_at is null
  `;
  if (!row) return disabled;
  return { avatarUrl: row.avatar_url, nickname: row.nickname, enabled: row.ready && Boolean(storageToken()) };
}

export async function saveProfileAvatar(userId: string, image: Buffer) {
  const token = storageToken();
  if (!token) throw new Error("Avatar storage unavailable");
  const url = profileAvatarUrl(randomUUID());
  const key = avatarObjectKey(url)!;
  const sql = getPgSql();
  try {
    await put(key, image, { token, access: "private", contentType: "image/webp", abortSignal: AbortSignal.timeout(8000) });
    const [updated] = await sql<{ avatar_url: string }[]>`
      update users set avatar_url = ${url}
      where id = ${userId} and deleted_at is null returning avatar_url
    `;
    if (!updated) throw new Error("Avatar account unavailable");
    return updated.avatar_url;
  } catch (error) {
    // A database connection can fail after committing. Queue the object only if it is unreferenced.
    await sql`insert into profile_avatar_cleanup (avatar_url)
      select ${url}::text where not exists (select 1 from users where avatar_url = ${url})
      on conflict do nothing`.catch(() => undefined);
    throw error;
  }
}

export async function removeProfileAvatar(userId: string) {
  const sql = getPgSql();
  await sql`update users set avatar_url = null where id = ${userId} and deleted_at is null`;
}

export async function openProfileAvatar(id: string) {
  const token = storageToken();
  const url = profileAvatarUrl(id);
  const key = avatarObjectKey(url);
  if (!key || !token || !postgresConfigured()) return null;
  const sql = getPgSql();
  const [active] = await sql`select 1 from users where avatar_url = ${url} and deleted_at is null`;
  if (!active) return null;
  const blob = await get(key, { token, access: "private", abortSignal: AbortSignal.timeout(8000) });
  return blob?.statusCode === 200 ? blob.stream : null;
}

export async function cleanupProfileAvatars(limit = 5) {
  const token = storageToken();
  if (!token || !postgresConfigured()) return;
  try {
    const sql = getPgSql();
    const rows = await sql<{ avatar_url: string }[]>`
      select queued.avatar_url from profile_avatar_cleanup queued
      where not exists (select 1 from users where avatar_url = queued.avatar_url)
      order by queued.queued_at limit ${limit}
    `;
    const keys = rows.flatMap(({ avatar_url }) => avatarObjectKey(avatar_url) ?? []);
    if (!keys.length) return;
    await del(keys, { token, abortSignal: AbortSignal.timeout(8000) });
    await sql`delete from profile_avatar_cleanup where avatar_url in ${sql(rows.map((row) => row.avatar_url))}`;
  } catch {
    console.warn("[profile-avatar] Cleanup will be retried.");
  }
}
