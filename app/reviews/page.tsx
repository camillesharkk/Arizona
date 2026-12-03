import { createHash } from "node:crypto";
import Link from "next/link";
import { PublicAvatar } from "@/components/PublicAvatar";
import { pageMeta } from "@/lib/seo";
import { getSession } from "@/lib/session";
import { statesByName } from "@/lib/states";
import { reviewFilters, reviewRequestId, reviewSourceLabel, type PublicWebsiteReview, type ReviewFilters } from "@/lib/website-review-model";
import { getPublicWebsiteReviews, websiteReviewStore } from "@/lib/website-reviews-store";
import { ReviewComposer } from "./review-composer";
import styles from "./reviews.module.css";

export const dynamic = "force-dynamic";
export const metadata = pageMeta({
  title: "Learner reviews",
  description: "Read learner reviews of state-specific notary practice and explanations, or share your experience.",
  path: "/reviews/",
});

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
const availableStates = statesByName().map(({ code, name }) => ({ code, name }));

function listHref(filters: ReviewFilters, options: { page?: number; write?: boolean } = {}) {
  const query = new URLSearchParams();
  if (filters.stars) query.set("stars", String(filters.stars));
  if (filters.period) query.set("period", String(filters.period));
  if (filters.order !== "newest") query.set("order", filters.order);
  const page = options.page ?? filters.page;
  if (page > 1) query.set("page", String(page));
  if (options.write) query.set("write", "1");
  return `/reviews/${query.size ? `?${query}` : ""}${options.write ? "#write-review" : ""}`;
}

function ReviewCard({ review }: { review: PublicWebsiteReview }) {
  const reviewCharacters = Array.from(review.text);
  const lead = reviewCharacters.length > 280 ? reviewCharacters.slice(0, 180).join("").trimEnd() : null;
  return (
    <li id={`review-${review.id}`}>
      <article className={styles.glass}>
        <header className={styles.reviewHeader}>
          <PublicAvatar name={review.name} src={review.avatarUrl} size={44} />
          <div className={styles.identity}>
            <h3>{review.name}</h3>
            <div className={styles.meta}>
              {review.location && <span>{review.location}</span>}
              {review.createdAt && <time dateTime={review.createdAt}>{dateFormat.format(new Date(review.createdAt))}</time>}
            </div>
          </div>
          <div role="img" className={styles.stars} aria-label={`${review.rating} out of 5 stars`}>
            <span aria-hidden="true">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span>
          </div>
        </header>
        {lead ? (
          <details className={styles.reviewMore}>
            <summary>
              <span className={styles.reviewLead}>{lead}… </span>
              <span className={styles.moreLabel}>Read more</span>
              <span className={styles.lessLabel}>Show less</span>
            </summary>
            <p className={styles.reviewText}>{review.text}</p>
          </details>
        ) : <p className={styles.reviewText}>{review.text}</p>}
        <footer className={styles.reviewMeta}>
          <span>{reviewSourceLabel(review.source)}{review.paraphrased && <> · <strong>Paraphrased</strong></>}</span>
          <Link href={`/contact/?review=${encodeURIComponent(review.id)}#contact-form`}>Report<span className={styles.srOnly}> review by {review.name}</span></Link>
        </footer>
      </article>
    </li>
  );
}

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const filters = reviewFilters(query);
  const [session, data] = await Promise.all([getSession(), getPublicWebsiteReviews(filters)]);
  const { reviews, more, stats, available } = data;
  const showComposer = query.write === "1";
  const own = session && available ? await websiteReviewStore().own(session.id).catch(() => null) : null;
  const draftOwner = session && showComposer ? createHash("sha256").update(`website-review-draft-v1:${session.id}`).digest("hex") : null;
  const transfer = typeof query.resume === "string" && reviewRequestId.test(query.resume) ? query.resume : null;
  const returnTo = listHref(filters, { write: true });
  return (
    <main className={`clarity-mask ${styles.canvas}`}>
      <div className={`wrap ${styles.page}`}>
        <header className={styles.heading}>
          <div>
            <h1>Learner reviews</h1>
            <p>Feedback on state-specific practice and explanations.</p>
          </div>
          {!showComposer && (
            <Link className={`btn btn-primary ${styles.action}`} href={returnTo} prefetch={false}>
              {own ? "Edit your review" : "Write a review"}
            </Link>
          )}
        </header>
        {showComposer && (
          <section className={`${styles.glass} ${styles.composer}`} id="write-review" aria-labelledby="review-form-title">
            <h2 id="review-form-title">{own ? "Edit your review" : "Write a review"}</h2>
            <ReviewComposer own={own} owner={draftOwner} transfer={transfer} states={availableStates}
              available={available} returnTo={returnTo} closeTo={listHref(filters)} />
          </section>
        )}
        <section className={styles.listSection} aria-labelledby="public-reviews-title">
          <div className={styles.summary}>
            <h2 id="public-reviews-title">All learner reviews</h2>
            <p>
              {available
                ? stats.website.average === null
                  ? "No reviews submitted yet."
                  : `${stats.website.average.toFixed(2)} out of 5 · ${stats.website.count} ${stats.website.count === 1 ? "review" : "reviews"} submitted on this site`
                : "Site-submitted reviews are temporarily unavailable."}
            </p>
          </div>
          <form className={`${styles.glass} ${styles.filters}`} action="/reviews/" method="get">
            <label>Rating
              <select name="stars" defaultValue={filters.stars ?? ""}>
                <option value="">All ratings</option>
                {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} {rating === 1 ? "star" : "stars"}</option>)}
              </select>
            </label>
            <label>Date
              <select name="period" defaultValue={filters.period ?? ""}>
                <option value="">All time</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
                <option value="365">Last year</option>
              </select>
            </label>
            <label>Sort
              <select name="order" defaultValue={filters.order}>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </label>
            <button className={`btn btn-ghost ${styles.action}`}>Apply filters</button>
          </form>
          {reviews.length ? (
            <ul className={styles.reviews} role="list">
              {reviews.map((review) => <ReviewCard key={review.id} review={review} />)}
            </ul>
          ) : <p>{available ? "No reviews match these filters." : "No featured reviews match these filters right now."}</p>}
          {(filters.page > 1 || more) && (
            <nav className={styles.pagination} aria-label="Review pages">
              {filters.page > 1 && <Link href={listHref(filters, { page: filters.page - 1 })}>Previous</Link>}
              <span>Page {filters.page}</span>
              {more && <Link href={listHref(filters, { page: filters.page + 1 })}>Next</Link>}
            </nav>
          )}
        </section>
      </div>
    </main>
  );
}
