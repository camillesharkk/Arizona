import "server-only";
import { getPgSql } from "@/lib/store/pg-store";
import {
  featuredReviewSnapshot, ratingStats, websiteReviewPageSize,
  type PublicWebsiteReview, type ReviewFilters, type ReviewStats, type WebsiteReviewInput,
} from "@/lib/website-review-model";

export type { PublicWebsiteReview } from "@/lib/website-review-model";

type ReviewRow = {
  id: string; source: PublicWebsiteReview["source"]; nickname: string; rating: number; body: string;
  state: string | null; city: string | null; avatar_url: string | null; submitted_at: Date | null; paraphrased: boolean;
};

export type OwnWebsiteReview = Omit<WebsiteReviewInput, "id"> & { id: string; hidden: boolean };
export const websiteReviewsDatabaseConfigured = () => /^postgres(?:ql)?:\/\//.test(process.env.DATABASE_URL || "");
const approvedSnapshot = featuredReviewSnapshot();
const zeroStats = { website: ratingStats(0, 0), imported: ratingStats(0, 0) };

function publicReview(row: ReviewRow): PublicWebsiteReview {
  return {
    id: row.id, source: row.source, name: row.nickname, rating: row.rating, text: row.body,
    location: [row.city, row.state].filter(Boolean).join(", ") || null,
    avatarUrl: row.avatar_url, createdAt: row.submitted_at?.toISOString() ?? null,
    ...(row.paraphrased ? { paraphrased: true } : {}),
  };
}

function missingRelation(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "42P01";
}

export function websiteReviewStore(sql = getPgSql()) {
  const joinAuthor = sql`left join users u on u.id = r.user_id`;
  const visible = sql`r.deleted_at is null and r.hidden_at is null and r.consent_at is not null
    and (r.source = 'external_import' or (u.id is not null and u.deleted_at is null))`;
  const columns = sql`r.id, r.source, r.nickname, r.rating, r.body, r.state, r.city, r.submitted_at, r.paraphrased,
    case when r.source = 'external_import' then r.imported_avatar_path
         when r.show_avatar then to_jsonb(u)->>'avatar_url' end as avatar_url`;

  return {
    async home() {
      const rows = await sql<ReviewRow[]>`
        (select ${columns} from website_reviews r ${joinAuthor}
          where r.source = 'external_import' and ${visible} order by r.featured_order limit 8)
        union all
        (select ${columns} from website_reviews r ${joinAuthor}
          where r.source = 'website' and ${visible} order by r.submitted_at desc, r.id desc limit 3)
      `;
      const featured = approvedSnapshot.flatMap((expected) => {
        const row = rows.find((row) => row.source === "external_import" && row.id === expected.id);
        return row ? [publicReview(row)] : [];
      });
      const latest = rows.filter((row) => row.source === "website").map(publicReview);
      return { featured, latest };
    },
    async list(filters: ReviewFilters) {
      const { order, period, stars, page } = filters;
      const rows = await sql<ReviewRow[]>`
        select ${columns} from website_reviews r ${joinAuthor}
        where ${visible}
          and (${stars}::int is null or r.rating = ${stars}::int)
          and (${period}::int is null or r.submitted_at >= now() - ${period}::int * interval '1 day')
        order by case when ${order} = 'oldest' then r.submitted_at end asc nulls last,
          case when ${order} = 'newest' then r.submitted_at end desc nulls last,
          r.featured_order asc nulls last, r.id desc
        limit ${websiteReviewPageSize + 1} offset ${(page - 1) * websiteReviewPageSize}
      `;
      return { reviews: rows.slice(0, websiteReviewPageSize).map(publicReview), more: rows.length > websiteReviewPageSize };
    },
    async stats(): Promise<ReviewStats> {
      const rows = await sql<{ source: ReviewRow["source"]; count: number; points: number }[]>`
        select r.source, count(*)::int as count, sum(r.rating)::int as points
        from website_reviews r ${joinAuthor}
        where ${visible}
        group by r.source
      `;
      const stats = (source: ReviewRow["source"]) => {
        const row = rows.find((row) => row.source === source);
        return ratingStats(row?.count ?? 0, row?.points ?? 0);
      };
      return { website: stats("website"), imported: stats("external_import") };
    },
    async own(userId: string) {
      const [row] = await sql<OwnWebsiteReview[]>`
        select r.id, r.nickname, r.body as text, r.rating, r.state, r.city, r.show_avatar as "includeAvatar",
          r.hidden_at is not null as hidden
        from website_reviews r join users u on u.id = r.user_id and u.deleted_at is null
        where r.user_id = ${userId} and r.source = 'website' and r.deleted_at is null
      `;
      return row ?? null;
    },
    async create(userId: string, input: WebsiteReviewInput) {
      const [inserted] = await sql<{ id: string }[]>`
        insert into website_reviews (id, source, user_id, nickname, rating, body, state, city, show_avatar, consent_at, submitted_at)
        select ${input.id}, 'website', u.id, ${input.nickname}, ${input.rating}, ${input.text},
          ${input.state}, ${input.city}, ${input.includeAvatar}, now(), now()
        from users u where u.id = ${userId} and u.deleted_at is null
        on conflict do nothing returning id
      `;
      if (inserted) return { status: "created", id: inserted.id } as const;
      const [existing] = await sql<{
        id: string; deleted_at: Date | null; hidden_at: Date | null; nickname: string; rating: number;
        body: string; state: string | null; city: string | null; show_avatar: boolean;
      }[]>`
        select r.id, r.deleted_at, r.hidden_at, r.nickname, r.rating, r.body, r.state, r.city, r.show_avatar
        from website_reviews r join users u on u.id = r.user_id and u.deleted_at is null
        where r.user_id = ${userId} and r.source = 'website' and (r.id = ${input.id} or r.deleted_at is null)
        order by (r.deleted_at is null) desc limit 1
      `;
      if (!existing || existing.deleted_at) return { status: "unavailable" } as const;
      const replay = existing.id === input.id && existing.nickname === input.nickname && existing.rating === input.rating &&
        existing.body === input.text && existing.state === input.state && existing.city === input.city && existing.show_avatar === input.includeAvatar;
      return { status: replay ? "replay" : "existing", id: existing.id, hidden: Boolean(existing.hidden_at) } as const;
    },
    async edit(userId: string, input: WebsiteReviewInput) {
      const [row] = await sql<{ hidden: boolean }[]>`
        update website_reviews r
        set nickname = ${input.nickname}, rating = ${input.rating}, body = ${input.text}, state = ${input.state},
          city = ${input.city}, show_avatar = ${input.includeAvatar}, consent_at = now(), updated_at = now()
        from users u
        where r.id = ${input.id} and r.user_id = ${userId} and r.source = 'website'
          and r.deleted_at is null and u.id = r.user_id and u.deleted_at is null
        returning r.hidden_at is not null as hidden
      `;
      return row ?? null;
    },
    async delete(userId: string, id: string) {
      const [row] = await sql`
        with updated as (
          update website_reviews set deleted_at = now(), updated_at = now()
          where id = ${id} and user_id = ${userId} and source = 'website' and deleted_at is null
          returning id
        )
        insert into website_review_audit (review_id, actor_id, action, reason)
        select id, ${userId}, 'delete', 'Deleted by review author' from updated returning review_id
      `;
      if (row) return true;
      const [deleted] = await sql`
        select 1 from website_reviews where id = ${id} and user_id = ${userId}
          and source = 'website' and deleted_at is not null
      `;
      return Boolean(deleted);
    },
    async moderate(actorId: string, id: string, action: "hide" | "restore", reason: string) {
      const [row] = await sql`
        with updated as (
          update website_reviews r set hidden_at = case when ${action} = 'hide' then now() end, updated_at = now()
          where id = ${id} and deleted_at is null and consent_at is not null
            and (r.source = 'external_import' or exists (select 1 from users u where r.user_id = u.id and u.deleted_at is null))
            and (hidden_at is null) = (${action} = 'hide')
          returning id
        )
        insert into website_review_audit (review_id, actor_id, action, reason)
        select id, ${actorId}, ${action}, ${reason} from updated returning review_id
      `;
      return Boolean(row);
    },
    async adminList(page: number) {
      return sql<{
        id: string; nickname: string; body: string; rating: number; source: ReviewRow["source"];
        submitted_at: Date | null; hidden: boolean; unavailable: boolean;
      }[]>`
        select r.id, r.nickname, r.body, r.rating, r.source, r.submitted_at, r.hidden_at is not null as hidden,
          (r.deleted_at is not null or r.consent_at is null or (r.source = 'website' and u.deleted_at is not null)) as unavailable
        from website_reviews r ${joinAuthor}
        order by r.created_at desc, r.id desc limit 21 offset ${(page - 1) * 20}
      `;
    },
    async audit() {
      return sql<{ id: string; review_id: string; actor_id: string; action: string; reason: string; created_at: Date }[]>`
        select id, review_id, actor_id, action, reason, created_at from website_review_audit order by id desc limit 30
      `;
    },
  };
}

export async function getHomeWebsiteReviews() {
  try {
    if (websiteReviewsDatabaseConfigured()) return { ...await websiteReviewStore().home(), unavailable: false };
  } catch (error) {
    if (!missingRelation(error)) return { featured: [], latest: [], unavailable: true };
  }
  return { featured: approvedSnapshot, latest: [], unavailable: true };
}

export async function getPublicWebsiteReviews(filters: ReviewFilters) {
  const fallback = (reviews: PublicWebsiteReview[]) => ({
    reviews: filters.period || filters.page > 1 ? [] : reviews.filter((review) => !filters.stars || review.rating === filters.stars),
    more: false, available: false,
    stats: { ...zeroStats, imported: ratingStats(reviews.length, reviews.reduce((sum, review) => sum + review.rating, 0)) },
  });
  try {
    if (websiteReviewsDatabaseConfigured()) {
      const store = websiteReviewStore();
      const [list, stats] = await Promise.all([store.list(filters), store.stats()]);
      return { ...list, stats, available: true };
    }
  } catch (error) {
    if (!missingRelation(error)) return fallback([]);
  }
  return fallback(approvedSnapshot);
}
