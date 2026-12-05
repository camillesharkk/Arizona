"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { trackAnalyticsEvent } from "@/lib/analytics";
import type { PracticeDiagnosis } from "@/lib/practice-result";
import { quickResultRecommendation } from "@/lib/practice-result";
import styles from "./QuickResultActions.module.css";

export const quickResultActionsId = "quick-next-steps";

function ActionCard({ question, solution, children }: {
  question: string;
  solution: string;
  children: ReactNode;
}) {
  return <li className={styles.card}>
    <h3>{question}</h3>
    <p>{solution}</p>
    {children}
  </li>;
}

type Props = {
  diagnosis: PracticeDiagnosis;
  ready?: boolean;
  questionCount?: number;
  stateName: string;
  guide: string;
  cards: string | null;
  notebook: string;
  daily: string | null;
  full: { href: string; locked: boolean; resume: boolean } | null;
  topicPractice: string | null;
  application: string;
  community: string;
  retryHref: string;
  onRetry?: () => void;
  restarting?: boolean;
  retryError?: string;
  signedIn: boolean;
  analytics: Record<string, string | number | boolean>;
};

export function QuickResultActions({ diagnosis, ready = false, questionCount = 0, stateName, guide, cards, notebook,
  daily, full, topicPractice, application, community, retryHref, onRetry, restarting, retryError, signedIn, analytics }: Props) {
  const heading = useId();
  const more = useId();
  const [expanded, setExpanded] = useState(false);
  const next = quickResultRecommendation(diagnosis, questionCount, ready);
  const highlight = diagnosis.topics.find(topic => topic.missed > 0);
  const primary = `btn btn-primary ${styles.action}`;
  const secondary = `btn btn-ghost ${styles.action}`;

  function trackRecommendation() {
    trackAnalyticsEvent("result_next_click", {
      ...analytics,
      next_step: next === "missed" ? "missed_explanations" : next,
      ...(highlight && { topic: highlight.id }),
    });
  }

  function retry(className: string, track?: () => void) {
    const action = onRetry
      ? <button type="button" className={className} onClick={() => { track?.(); onRetry(); }} disabled={restarting}>{restarting ? "Starting…" : "Try another Quick 10"}</button>
      : <a className={className} href={retryHref} onClick={track}>Try another Quick 10</a>;
    return <>{action}{retryError && <p className="form-error" role="alert">{retryError}</p>}</>;
  }

  const recommendation = {
    missed: {
      question: "Not sure why you missed a question?",
      solution: "Review the explanations for the questions you missed in this quiz.",
    },
    retry: {
      question: "Got all 10 right. Ready for another set?",
      solution: "Try another quick quiz to keep practicing.",
    },
    guide: {
      question: "Want to review the rules before your next quiz?",
      solution: "Use the study guide to review key rules and examples for your state.",
    },
  }[next];

  return <section className={styles.section} aria-labelledby={heading}>
    <div className={styles.intro} id={quickResultActionsId} tabIndex={-1}>
      <h2 id={heading}>What would help you most?</h2>
      <p>Choose your next step based on what you want to work on.</p>
    </div>
    <div className={styles.recommended}>
      <div>
        <p className={styles.label}>Recommended next step</p>
        <h3>{recommendation.question}</h3>
        <p>{recommendation.solution}</p>
        {next === "retry" ? retry(primary, trackRecommendation) :
          <a className={primary} href={next === "missed" ? `#review-${diagnosis.firstMissedId}` : guide}
            onClick={trackRecommendation}>{next === "missed" ? "Review missed explanations" : "Open the free study guide"}</a>}
      </div>
      <img className={styles.art} src="/images/editorial/quick-result-glass-cards.webp" alt="" width={128} height={128} loading="lazy" decoding="async" />
    </div>
    <ul className={styles.cards} role="list">
      {cards && <ActionCard question="Want to understand a topic better?" solution="Use study cards to review key rules by topic.">
        <Link className={secondary} href={cards} prefetch={false}>Explore study cards</Link>
      </ActionCard>}
      <ActionCard question="Want to revisit questions you’ve missed?"
        solution={signedIn ? "Use your Wrong Answers notebook to review saved mistakes as they accumulate." : "Sign in to review saved mistakes in your Wrong Answers notebook."}>
        <Link className={secondary} href={notebook} prefetch={false}>Open Wrong Answers</Link>
      </ActionCard>
      {daily && <ActionCard question="Not sure what to study each day?"
        solution={signedIn ? "Use Daily Study to follow a daily study routine." : "Sign in to follow a daily study routine with Daily Study."}>
        <Link className={secondary} href={daily} prefetch={false}>Start Daily Study</Link>
      </ActionCard>}
      {full && <ActionCard question="Ready for a longer practice session?"
        solution={full.locked ? "Additional comprehensive practice sessions require Pro after your included session." :
          "Try a comprehensive practice session covering multiple topics."}>
        <a className={secondary} href={full.href}>
          {full.locked ? "View comprehensive practice access" :
            full.resume ? "Resume comprehensive practice" : "Start comprehensive practice"}
        </a>
      </ActionCard>}
    </ul>
    <button type="button" className={styles.disclosure} aria-expanded={expanded} aria-controls={more}
      onClick={() => setExpanded(open => !open)}>More ways to prepare</button>
    <div id={more} hidden={!expanded}>
      <ul className={styles.cards} role="list">
        {next !== "retry" && <ActionCard question="Want another short practice session?" solution="Continue with another 10-question quiz.">
          {retry(secondary)}
        </ActionCard>}
        <ActionCard question="Not sure how to apply for your commission?"
          solution={`Read our ${stateName} application guide for the official steps.`}>
          <Link className={secondary} href={application} prefetch={false}>View official application steps</Link>
        </ActionCard>
        <ActionCard question="Want to see what other candidates are discussing?"
          solution="Explore study questions and experiences in Community Insights.">
          <Link className={secondary} href={community} prefetch={false}>Explore Community Insights</Link>
        </ActionCard>
        {topicPractice && <ActionCard question="Want to practice one topic at a time?"
          solution="Choose a topic and work through focused practice questions.">
          <a className={secondary} href={topicPractice}>Practice by topic</a>
        </ActionCard>}
      </ul>
    </div>
  </section>;
}
