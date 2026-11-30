import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { durableLimit, sameOrigin } from "@/lib/durable-limit";
import { getSession } from "@/lib/session";
import { reviewFilters, reviewRequestId, reviewSourceLabel, validateReview } from "@/lib/website-review-model";
import { getPublicWebsiteReviews, websiteReviewsDatabaseConfigured, websiteReviewStore } from "@/lib/website-reviews-store";

const headers = { "Cache-Control": "private, no-store" };
const maxBodyBytes = 16_384;
const json = (body: object, status = 200, extraHeaders: Record<string, string> = {}) =>
  NextResponse.json(body, { status, headers: { ...headers, ...extraHeaders } });

export async function GET(req: Request) {
  const url = new URL(req.url);
  const result = await getPublicWebsiteReviews(reviewFilters(Object.fromEntries(url.searchParams)));
  const reviews = result.reviews.map(({ source, id, name, rating, text, location, avatarUrl, createdAt }) => ({
    id, name, rating, text, location, avatarUrl, createdAt, sourceLabel: reviewSourceLabel(source),
  }));
  return json({ reviews, more: result.more, websiteRatingSummary: result.stats.website, available: result.available });
}

async function readReviewJson(req: Request) {
  if (!req.body) return { error: json({ error: "The review request was empty." }, 400) };
  if (Number(req.headers.get("content-length")) > maxBodyBytes) {
    return { error: json({ error: "The review request was too large." }, 413) };
  }
  const reader = req.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let raw = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBodyBytes) {
        await reader.cancel().catch(() => undefined);
        return { error: json({ error: "The review request was too large." }, 413) };
      }
      raw += decoder.decode(value, { stream: true });
    }
    return { data: JSON.parse(raw + decoder.decode()) as unknown };
  } catch {
    return { error: json({ error: "The review request could not be read." }, 400) };
  } finally {
    reader.releaseLock();
  }
}

async function write(req: Request, action: "create" | "edit" | "delete") {
  if (!sameOrigin(req)) return json({ error: "This review request was rejected." }, 403);
  const session = await getSession();
  if (!session) return json({ error: "Sign in to manage your review." }, 401);
  if (!websiteReviewsDatabaseConfigured()) return json({ error: "Review publishing is temporarily unavailable. Keep your draft and try again later." }, 503);
  const limit = await durableLimit(`website-review:${session.id}`, 12, 10 * 60_000);
  if (!limit.ok) return json({ error: "Too many review requests. Please wait before trying again." }, 429, { "Retry-After": String(limit.retryAfter) });
  const body = await readReviewJson(req);
  if (body.error) return body.error;
  const store = websiteReviewStore();
  try {
    if (action === "delete") {
      const id = (body.data as { id?: unknown } | null)?.id;
      if (typeof id !== "string" || !reviewRequestId.test(id)) return json({ error: "This review could not be identified." }, 400);
      if (!await store.delete(session.id, id)) return json({ error: "This review is no longer available." }, 404);
      refreshReviews();
      return json({ ok: true });
    }
    const input = validateReview(body.data);
    if (input.errors) return json({ error: "Check the marked fields and try again.", fields: input.errors }, 400);
    if (action === "edit") {
      const updated = await store.edit(session.id, input.value);
      if (!updated) return json({ error: "This review is no longer available." }, 404);
      refreshReviews();
      return json({ ok: true, hidden: updated.hidden });
    }
    const result = await store.create(session.id, input.value);
    if (result.status === "existing") return json({ error: "You already have a review. Open it to make changes.", code: "REVIEW_EXISTS" }, 409);
    if (result.status === "unavailable") return json({ error: "This request could not be saved. Reload before writing a new review." }, 409);
    if (result.status === "created") refreshReviews();
    return json({ ok: true, newlyPublished: result.status === "created", hidden: result.status === "replay" && result.hidden }, result.status === "created" ? 201 : 200);
  } catch {
    return json({ error: "The review service is temporarily unavailable. Your draft can be retried." }, 503);
  }
}

function refreshReviews() {
  revalidatePath("/reviews/");
  revalidatePath("/");
  revalidatePath("/admin/reviews/");
}

export const POST = (req: Request) => write(req, "create");
export const PATCH = (req: Request) => write(req, "edit");
export const DELETE = (req: Request) => write(req, "delete");
