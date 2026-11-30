import { learnerReviews } from "@/data/home-learner-reviews";
import { nicknameValue, unreadableCommunityText } from "@/lib/community-policy";
import { stateByCode } from "@/lib/states";

export const websiteReviewPageSize = 8;
export const reviewRequestId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export type PublicWebsiteReview = {
  id: string;
  name: string;
  rating: number;
  text: string;
  location: string | null;
  avatarUrl: string | null;
  source: "external_import" | "website";
  createdAt: string | null;
  paraphrased?: boolean;
};

export type ReviewDraftFields = {
  nickname: string;
  rating: number;
  text: string;
  state: string;
  city: string;
  includeAvatar: boolean;
  consent: boolean;
};

export type WebsiteReviewInput = Omit<ReviewDraftFields, "consent" | "state" | "city"> & {
  id: string;
  state: string | null;
  city: string | null;
};

export type ReviewErrors = Partial<Record<keyof ReviewDraftFields | "id", string>>;
export type ReviewStats = { website: RatingStats; imported: RatingStats };
type RatingStats = { count: number; sum: number; average: number | null };

export function reviewSourceLabel(source: PublicWebsiteReview["source"]) {
  return source === "external_import" ? "Featured learner review" : "Submitted on this site";
}

export function ratingStats(count: number, sum: number): RatingStats {
  return { count, sum, average: count ? sum / count : null };
}

function string(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function validateReview(raw: unknown): { value: WebsiteReviewInput; errors?: never } | { value?: never; errors: ReviewErrors } {
  const input = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  const id = string(input.id).toLowerCase();
  const nickname = nicknameValue(string(input.nickname));
  const text = string(input.text);
  const city = string(input.city);
  const state = string(input.state);
  const rating = input.rating;
  const errors: ReviewErrors = {};
  if (!reviewRequestId.test(id)) errors.id = "This review request was invalid. Please reload and try again.";
  if (!nickname) errors.nickname = "Enter a public nickname of 2–32 characters using letters, numbers, spaces, periods, hyphens, or underscores.";
  if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.rating = "Choose a rating from 1 to 5 stars.";
  }
  const length = Array.from(text).length;
  if (length < 20 || length > 1500 || unreadableCommunityText.test(text)) {
    errors.text = "Enter a review of 20–1,500 readable characters.";
  }
  if (state && !stateByCode(state)) errors.state = "Choose a state from the list.";
  if (Array.from(city).length > 80 || /[\r\n]/.test(city) || unreadableCommunityText.test(city)) errors.city = "Enter a city of up to 80 characters.";
  if (input.consent !== true) errors.consent = "Confirm what you agree to share publicly.";
  if (Object.keys(errors).length) return { errors };
  return { value: { id, nickname: nickname!, text, city: city || null, state: state || null, rating: rating as number, includeAvatar: input.includeAvatar === true } };
}

export type ReviewFilters = { stars: number | null; period: number | null; order: "oldest" | "newest"; page: number };

export function reviewFilters(query: Record<string, unknown>): ReviewFilters {
  return {
    stars: typeof query.stars === "string" && /^[1-5]$/.test(query.stars) ? Number(query.stars) : null,
    period: query.period === "30" || query.period === "90" || query.period === "365" ? Number(query.period) : null,
    order: query.order === "oldest" ? "oldest" : "newest",
    page: typeof query.page === "string" && /^[1-9]\d{0,4}$/.test(query.page) ? Number(query.page) : 1,
  };
}

export function featuredReviewSnapshot(): PublicWebsiteReview[] {
  return learnerReviews.map((review) => ({
    ...review, avatarUrl: `/images/learner-reviews/${review.id}.webp`, source: "external_import", createdAt: null,
  }));
}
