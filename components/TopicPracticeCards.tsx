import Link from "next/link";
import type { topicPracticeSummary } from "@/lib/practice-draw";
import styles from "./TopicPracticeCards.module.css";

function illustrationFor(id: string) {
  if (/ident|witness|appearance/.test(id)) return "identity";
  if (/journal|record|retention/.test(id)) return "journal";
  if (/seal|stamp|fee/.test(id)) return "seal";
  if (/remote|electronic|(^|-)ron($|-)/.test(id)) return "remote";
  if (/commission|application|qualif|training|exam|term|renewal/.test(id)) return "commission";
  return "document";
}

function questions(count: number) {
  return `${count} ${count === 1 ? "question" : "questions"}`;
}

export function TopicPracticeCards({ sectionId, summary, practiceHref, questionsHref, isPro }: {
  sectionId: string;
  summary: ReturnType<typeof topicPracticeSummary>;
  practiceHref: string;
  questionsHref: string;
  isPro: boolean;
}) {
  if (!summary.topics.length) return null;
  const hasBank = questionsHref !== practiceHref;
  const hardAvailable = isPro ? summary.hard.total : summary.hard.free;
  return (
    <section className={styles.section} id={sectionId} aria-labelledby={`${sectionId}-heading`}>
      <h2 id={`${sectionId}-heading`} tabIndex={-1}>Topic Practice</h2>
      <p>Practice up to 10 questions per set. {summary.total > summary.free
        ? "The free counts show what anyone can practice. Pro and Lifetime open the other questions."
        : "Every question in this state bank is free to practice."}</p>
      <ul className={styles.grid} role="list">
        {summary.topics.map(topic => {
          const available = isPro ? topic.total : topic.free;
          const content = (
            <>
              <span className={styles.art} aria-hidden="true">
                <img src={`/images/topic-practice/${illustrationFor(topic.id)}.webp`}
                  alt="" width={60} height={60} loading="lazy" decoding="async"
                  ref={image => {
                    if (image?.complete && !image.naturalWidth) image.hidden = true;
                  }}
                  onError={event => { event.currentTarget.hidden = true; }} />
              </span>
              <h3>{topic.label}</h3>
              <span className={styles.count}>{questions(topic.total)} · {topic.free} free</span>
              <span className={styles.action}>{available ? <>Practice topic <span aria-hidden="true">→</span></> : "Pro and Lifetime"}</span>
            </>
          );
          return <li key={topic.id}>
            {available ? <Link prefetch={false} className={styles.card} href={`${practiceHref}?mode=practice&area=${encodeURIComponent(topic.id)}`}>{content}</Link>
              : <div className={styles.card}>{content}</div>}
          </li>;
        })}
      </ul>
      {hasBank && <div className={styles.bank}>
        <Link prefetch={false} href={questionsHref} className="btn btn-ghost">
          Full question bank · {questions(summary.total)} · {summary.free} free
        </Link>
        {hardAvailable > 0 && <Link prefetch={false} href={`${questionsHref}?difficulty=hard`} className="btn btn-ghost">
          Hard questions · {hardAvailable}{!isPro && " free"}
        </Link>}
      </div>}
    </section>
  );
}
