import Link from "next/link";
import type { topicPracticeSummary } from "@/lib/practice-draw";
import styles from "./TopicPracticeCards.module.css";

function iconForTopic(id: string) {
  if (/oath|affirm/.test(id)) return "oath";
  if (/self-notar|signature|signatory/.test(id)) return "signature";
  if (/unexpired|\bid\b|proof-of-identity/.test(id)) return "identity";
  if (/remote|electronic|(^|-)ron($|-)/.test(id)) return "remote";
  if (/relative|conflict|impartial|disqualif/.test(id)) return "relatives";
  if (/ident|witness|appearance/.test(id)) return "identity";
  if (/journal|record|retention/.test(id)) return "journal";
  if (/seal|stamp/.test(id)) return "seal";
  if (/fee/.test(id)) return "fees";
  if (/venue|jurisdiction|location/.test(id)) return "venue";
  if (/renew|expir/.test(id)) return "renewal";
  if (/exam|assessment|test|course|education|training/.test(id)) return "exam";
  if (/eligib|qualif/.test(id)) return "eligibility";
  if (/certificat|acknowledg|jurat|oath|affirmation|commission/.test(id)) return "certificate";
  return "document";
}

function questions(count: number) {
  return `${count} ${count === 1 ? "question" : "questions"}`;
}

export function TopicPracticeCards({ sectionId, summary, practiceHref, isPro, accessPending = false }: {
  sectionId: string;
  summary: ReturnType<typeof topicPracticeSummary>;
  practiceHref: string;
  isPro: boolean;
  accessPending?: boolean;
}) {
  if (!summary.topics.length) return null;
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
          const icon = `/images/topic-practice/tabler/${iconForTopic((topic.id + " " + topic.label).toLowerCase())}`;
          const content = (
            <>
              <span className={styles.art} aria-hidden="true">
                <img src={`${icon}.svg`}
                  alt="" width={40} height={40} loading="lazy" decoding="async"
                  ref={image => {
                    if (image?.complete && !image.naturalWidth) image.hidden = true;
                  }}
                  onError={event => { event.currentTarget.hidden = true; }} />
              </span>
              <h3>{topic.label}</h3>
              <span className={styles.count}>{questions(topic.total)} · {topic.free} free</span>
              <span className={styles.action}>{available || accessPending ? "Practice topic" : "View topic access"} <span aria-hidden="true">→</span></span>
            </>
          );
          const href = practiceHref + "?mode=practice&area=" + encodeURIComponent(topic.id);
          return <li key={topic.id}>
            {available ? <Link prefetch={false} className={styles.card} href={href}>{content}</Link>
              : <a className={styles.card} href={href}>{content}</a>}
          </li>;
        })}
      </ul>
      <div className={styles.bank}>
        <a href="#question-bank" className="btn btn-ghost">
          Browse practice questions · {questions(summary.total)} · {summary.free} free
        </a>
        {hardAvailable > 0 && <Link prefetch={false} href={`${practiceHref}?difficulty=hard#question-bank`} className="btn btn-ghost">
          Hard questions · {hardAvailable}{!isPro && " free"}
        </Link>}
      </div>
    </section>
  );
}
