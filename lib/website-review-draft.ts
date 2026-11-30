import type { ReviewDraftFields } from "@/lib/website-review-model";

export const reviewDraftKey = "notary:review-draft:v1";
export const reviewDraftLifetime = 24 * 60 * 60 * 1000;

type ReviewDraft = ReviewDraftFields & {
  owner: string | null;
  target: string | null;
  transfer: string | null;
  expires: number;
  requestId?: string;
};

export function parseReviewDraft(
  raw: string | null, owner: string | null, target: string | null, transfer: string | null, now = Date.now(),
): ReviewDraft | null {
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw) as ReviewDraft;
    if (typeof saved.expires !== "number" || saved.expires <= now) return null;
    const handoff = owner && saved.owner === null && saved.target === null && saved.transfer && saved.transfer === transfer;
    if ((saved.owner !== owner || saved.target !== target) && !handoff) return null;
    if (typeof saved.nickname !== "string" || typeof saved.text !== "string" || typeof saved.city !== "string" ||
        typeof saved.state !== "string" || typeof saved.rating !== "number") return null;
    return {
      owner, target, transfer: null, expires: saved.expires,
      requestId: typeof saved.requestId === "string" ? saved.requestId : undefined,
      nickname: saved.nickname, text: saved.text, city: saved.city, state: saved.state, rating: saved.rating,
      includeAvatar: false, consent: false,
    };
  } catch {
    return null;
  }
}

export function serializeReviewDraft(fields: ReviewDraftFields, data: Pick<ReviewDraft, "owner" | "target" | "transfer" | "requestId">) {
  const { nickname, text, city, state, rating } = fields;
  return JSON.stringify({ ...data, nickname, text, city, state, rating, expires: Date.now() + reviewDraftLifetime });
}
