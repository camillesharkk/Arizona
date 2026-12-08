import { brandedTitle } from "@/lib/brand";
import { AccessLoading } from "@/components/AccessLoading";
import { PracticeQuestionContent } from "@/components/PracticeQuestionContent";
import { MemberCopy } from "@/components/MemberCopy";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PracticeOverview } from "@/components/PracticeAfterword";
import { StatePracticeLaunch } from "@/components/StatePracticeLaunch";
import { publishedHiQuestions, hiQuestionCounts } from "@/data/hi-questions";
import { HI_EXAM, hiPaths } from "@/lib/hi-site";
import { hiStudyLabel, hiStudyTopics } from "@/lib/hi-topics";
import { canonicalUrl } from "@/lib/site";

const counts = hiQuestionCounts();

export const metadata: Metadata = {
  title: { absolute: brandedTitle("Hawaii Notary Practice Test | Sample Questions & Answers") },
  description: `Free Hawaii notary Quick 10, plus a ${HI_EXAM.practiceQuestionCount}-question Comprehensive Practice with no time limit. Read free worked answers and official sources.`,
  alternates: { canonical: canonicalUrl("/hawaii/practice/") },
};

export default function Page() {
  const free = publishedHiQuestions().filter((q) => q.is_free);
  const samples = hiStudyTopics.slice(0, 6).flatMap((topic) => {
    const q = free.find((item) => item.study_topic === topic.id);
    if (!q) return [];
    return [{
      source_id: q.source_id,
      source_reference: q.source_reference,
      last_verified_at: q.last_verified_at,
      question_id: q.question_id,
      state: q.state,
      version: q.version,
      question_text: q.question_text,
      options: { A: q.option_a, B: q.option_b, C: q.option_c, D: q.option_d },
      correct: q.correct_option,
      explanation: q.explanation,
      moreHref: `${hiPaths.practice}?mode=practice&area=${encodeURIComponent(topic.id)}`,
    }];
  });
  return (
    <main className="wrap hero" data-public-practice>
      <p className="kicker">Practice Test</p>
      <h1><MemberCopy member={<>Hawaii Notary Practice Test — Quick 10 & Comprehensive Practice</>}>Hawaii Notary Practice Test — Free Quick 10 & Comprehensive Practice</MemberCopy></h1>
      <p>
        <strong>
          The practice bank has {counts.published} questions. {counts.free}<MemberCopy member={<> are available to all learners. Comprehensive Practice draws </>}> are free. Comprehensive Practice draws </MemberCopy>{HI_EXAM.practiceQuestionCount} distinct questions and has no time limit.
        </strong>{" "}<MemberCopy member={<>
        Quick 10 is available and shows each explanation immediately. The official exam is closed book, and Hawaii has not published its question count.
      </>}>
        Quick 10 is free and shows each explanation immediately. The official exam is closed book, and Hawaii has not published its question count.
      </MemberCopy></p>
      <PracticeOverview>Comprehensive Practice uses an 80% review target and shows explanations after you submit. Hawaii has not published its official exam time limit.</PracticeOverview>
      <Suspense fallback={<div data-practice-loading="launcher"><AccessLoading detail="Checking access before opening practice." /></div>}>
        <StatePracticeLaunch stateCode="HI" />
      </Suspense>
      <PracticeQuestionContent code="HI"
        samples={samples}
        links={[
          { href: hiPaths.study, label: "Study Guide" },
          { href: hiPaths.pricing, label: "Pro" },
        ]}
      >
        <details className="card">
          <summary>Hawaii published questions by topic</summary>
          <p>The closed-book state exam requires 80%.</p>
          <ul>{Object.entries(counts.topics).map(([id, count]) => <li key={id}>{hiStudyLabel(id)}: {count} published</li>)}</ul>
        </details>
      </PracticeQuestionContent>
    </main>
  );
}
