import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { operationsAccess } from "@/lib/operations/report-view";
import { paths } from "@/lib/paths";
import { getSession } from "@/lib/session";
import { websiteReviewsDatabaseConfigured, websiteReviewStore } from "@/lib/website-reviews-store";
import styles from "../operations/report.module.css";
import { ReviewModerationForm } from "./moderation-form";

const admin = "/admin/reviews/";
export const metadata: Metadata = { title: "Website review moderation", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
const stamp = (date: Date) => <time dateTime={date.toISOString()}>{dateFormat.format(date)} UTC</time>;

async function Content({ page }: { page: number }) {
  if (!websiteReviewsDatabaseConfigured()) return <p role="status">Review moderation is temporarily unavailable.</p>;
  const store = websiteReviewStore();
  const [reviews, stats, audit] = await Promise.all([store.adminList(page), store.stats(), store.audit()]);
  return (
    <>
      <section className={styles.card} aria-label="Public review counts by source">
        <h2>Public reviews by source</h2>
        <dl>
          <dt>Submitted on this site</dt>
          <dd>{stats.website.average === null ? "No reviews submitted yet." : `${stats.website.average.toFixed(2)} out of 5 · ${stats.website.count} reviews`}</dd>
          <dt>Featured learner reviews</dt>
          <dd>{stats.imported.average === null ? "No public featured reviews." : `${stats.imported.average.toFixed(2)} out of 5 · ${stats.imported.sum} stars across ${stats.imported.count} reviews`}</dd>
        </dl>
      </section>
      <section aria-labelledby="moderate-reviews">
        <h2 id="moderate-reviews">Moderate reviews</h2>
        <p>Moderate spam, harassment, private information and unrelated posts. Keep critical feedback and all valid ratings public.</p>
        {!reviews.length && <p>No reviews on this page.</p>}
        {reviews.slice(0, 20).map((review) => (
          <article className={styles.card} key={review.id}>
            <h3>{review.nickname}</h3>
            <p>{review.rating} out of 5 · {review.source === "website" ? "Submitted on this site" : "Featured learner review"} · {review.unavailable ? "Unavailable" : review.hidden ? "Hidden" : "Public"}</p>
            {review.submitted_at && <p>{stamp(review.submitted_at)}</p>}
            <p style={{ whiteSpace: "pre-wrap" }}>{review.body}</p>
            <p>Review ID <code>{review.id}</code></p>
            {!review.unavailable && <ReviewModerationForm id={review.id} hidden={review.hidden} />}
          </article>
        ))}
        {(page > 1 || reviews.length > 20) && (
          <nav className="row" aria-label="Moderation pages">
            {page > 1 && <Link href={`${admin}?page=${page - 1}`}>Previous</Link>}
            <span>Page {page}</span>
            {reviews.length > 20 && <Link href={`${admin}?page=${page + 1}`}>Next</Link>}
          </nav>
        )}
      </section>
      <section className={styles.card} aria-labelledby="review-audit">
        <h2 id="review-audit">Recent moderation history</h2>
        {!audit.length ? <p>No moderation changes recorded.</p> : (
          <ol>
            {audit.map((entry) => (
              <li key={entry.id}>
                {stamp(entry.created_at)} · {entry.action} · <code>{entry.review_id}</code> · actor <code>{entry.actor_id}</code>
                <p>{entry.reason}</p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

export default async function WebsiteReviewAdmin({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const session = await getSession();
  const access = operationsAccess(session?.email, process.env.OPERATIONS_ADMIN_EMAILS);
  if (access === "anonymous") redirect(`${paths.login}?next=${encodeURIComponent(admin)}`);
  if (access !== "ok") return <main className={styles.page}><h1>403</h1><p>You do not have review moderation access.</p></main>;
  const { page } = await searchParams;
  let content;
  try {
    content = await Content({ page: typeof page === "string" && /^[1-9]\d{0,4}$/.test(page) ? Number(page) : 1 });
  } catch {
    content = <p role="alert">Review moderation is temporarily unavailable.</p>;
  }
  return (
    <main className={`clarity-mask ${styles.page}`} style={{ overflowWrap: "anywhere" }}>
      <header><Link href="/admin/operations/">Back to operations</Link><h1>Website review moderation</h1></header>
      {content}
    </main>
  );
}
